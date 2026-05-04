const { PrismaClient } = require('@prisma/client');
const puppeteer = require('puppeteer');
const fs   = require('fs');
const path = require('path');
const os   = require('os');

const prisma = new PrismaClient();
const TEMPLATES_DIR = path.join(__dirname, '..', 'templates');
const IMG_DIR = path.join(TEMPLATES_DIR, 'img');

// ── Gerador de número de contrato ────────────────────────────────
function gerarNumeroContrato() {
  const ano = new Date().getFullYear();
  const seq = Math.floor(Math.random() * 90000) + 10000;
  return `BP-${ano}-${seq}`;
}

// ── Parsers seguros ──────────────────────────────────────────────
/**
 * Converte valor monetário (JS number OU string BR) para float.
 * NÃO remove pontos de números JS como "365.06".
 */
function toMoeda(val) {
  if (val === null || val === undefined || val === '') return 0;
  if (typeof val === 'number') return isNaN(val) ? 0 : val;
  const s = String(val).trim();
  if (s.includes(',')) {
    const n = parseFloat(s.replace(/\./g, '').replace(',', '.'));
    return isNaN(n) ? 0 : n;
  }
  const n = parseFloat(s);
  return isNaN(n) ? 0 : n;
}

function toTaxa(val) {
  if (val === null || val === undefined || val === '') return 0;
  if (typeof val === 'number') return isNaN(val) ? 0 : val;
  const n = parseFloat(String(val).trim().replace(',', '.'));
  return isNaN(n) ? 0 : n;
}

// ── Fórmula Price (centralizada) ─────────────────────────────────
function calcPMT(pv, taxaPct, n) {
  if (pv <= 0 || n <= 0) return 0;
  const r = taxaPct / 100;
  if (r === 0) return pv / n;
  const fator = Math.pow(1 + r, n);
  return (pv * r * fator) / (fator - 1);
}

// ── Status de parcela ────────────────────────────────────────────
function statusParcela(p) {
  if (p.pago) return 'PAGO';
  const hoje = new Date(); hoje.setHours(0,0,0,0);
  const venc = new Date(p.dataVenc); venc.setHours(0,0,0,0);
  return venc < hoje ? 'ATRASADO' : 'PENDENTE';
}

// ─────────────────────────────────────────────────────────────────
// LISTAR
// ─────────────────────────────────────────────────────────────────
async function listar(req, res) {
  try {
    const { tipo, status, busca, pagina = 1, limite = 20 } = req.query;
    const where = {};
    if (tipo)   where.tipoPessoa = { codigo: tipo };
    if (status) where.status     = { codigo: status };
    if (busca)  where.OR = [
      { nomeCompleto: { contains: busca, mode: 'insensitive' } },
      { razaoSocial:  { contains: busca, mode: 'insensitive' } },
      { numero:       { contains: busca, mode: 'insensitive' } },
      { cpf:  { contains: busca } },
      { cnpj: { contains: busca } },
    ];
    const skip = (Number(pagina) - 1) * Number(limite);
    const [contratos, total] = await Promise.all([
      prisma.contrato.findMany({
        where, skip, take: Number(limite), orderBy: { criadoEm: 'desc' },
        select: {
          id: true, numero: true, nomeCompleto: true, razaoSocial: true,
          cpf: true, cnpj: true, valorCredito: true, numeroParcelas: true,
          valorParcela: true, valorTotal: true, dataContrato: true, criadoEm: true,
          tipoPessoa: { select: { codigo: true, descricao: true } },
          status:     { select: { codigo: true, descricao: true } },
          taxaJuros:  { select: { nome: true, valor: true, tipo: true } },
        },
      }),
      prisma.contrato.count({ where }),
    ]);
    return res.json({ contratos, total, pagina: Number(pagina), limite: Number(limite) });
  } catch (err) {
    console.error('[listar contratos]', err.message);
    return res.status(500).json({ error: 'Erro ao listar contratos.' });
  }
}

// ─────────────────────────────────────────────────────────────────
// BUSCAR
// ─────────────────────────────────────────────────────────────────
async function buscar(req, res) {
  try {
    const contrato = await prisma.contrato.findUnique({
      where: { id: Number(req.params.id) },
      include: {
        tipoPessoa: true, status: true, banco: true,
        operador:        { select: { id: true, nome: true } },
        taxaJuros:       true,
        taxaBancariaRef: true,
        fiadores: true,
        parcelas: { orderBy: { numero: 'asc' } },
        anexos:   { orderBy: { criadoEm: 'desc' }, include: { usuario: { select: { nome: true } } } },
      },
    });
    if (!contrato) return res.status(404).json({ error: 'Contrato não encontrado.' });
    // Adicionar status calculado nas parcelas
    const parcelas = contrato.parcelas.map(p => ({ ...p, status: statusParcela(p) }));
    return res.json({ ...contrato, parcelas });
  } catch (err) {
    return res.status(500).json({ error: 'Erro ao buscar contrato.' });
  }
}

// ─────────────────────────────────────────────────────────────────
// CRIAR
// ─────────────────────────────────────────────────────────────────
async function criar(req, res) {
  const d = req.body;
  try {
    const tipoPessoa = await prisma.tipoPessoa.findUnique({ where: { codigo: d.tipoPessoa } });
    if (!tipoPessoa) return res.status(400).json({ error: 'Tipo de pessoa inválido.' });

    const statusInicial = await prisma.statusContrato.findUnique({ where: { codigo: 'PENDENTE' } });
    if (!statusInicial) return res.status(500).json({ error: 'Status inicial não configurado.' });

    let taxaJuros = null;
    if (d.taxaJurosId) {
      taxaJuros = await prisma.taxaJuros.findUnique({ where: { id: Number(d.taxaJurosId) } });
    }

    // Taxa bancária
    let taxaBancariaRef = null;
    let aplicarTaxaBancaria = Boolean(d.aplicarTaxaBancaria);
    if (aplicarTaxaBancaria) {
      taxaBancariaRef = await prisma.taxaBancaria.findFirst({
        where: { ativa: true }, orderBy: { dataInclusao: 'desc' },
      });
      if (!taxaBancariaRef) aplicarTaxaBancaria = false;
    }

    let numero = gerarNumeroContrato();
    for (let i = 0; i < 10; i++) {
      if (!await prisma.contrato.findUnique({ where: { numero } })) break;
      numero = gerarNumeroContrato();
    }

    // ── Cálculo financeiro transparente ──────────────────────────
    const pv              = toMoeda(d.valorCredito);
    const numeroParcelas  = Number(d.numeroParcelas) || 1;
    const taxaMensal      = taxaJuros ? Number(taxaJuros.valor) : toTaxa(d.taxaMensal);
    const taxaBancPct     = (aplicarTaxaBancaria && taxaBancariaRef)
                              ? Number(taxaBancariaRef.taxaPercentual)
                              : 0;

    const parcelaBase     = calcPMT(pv, taxaMensal, numeroParcelas);
    const encargoBancario = aplicarTaxaBancaria ? parcelaBase * (taxaBancPct / 100) : 0;
    const valorParcela    = parcelaBase + encargoBancario;
    const valorTotal      = valorParcela * numeroParcelas;

    console.log('[criar contrato] Cálculo:', {
      pv, taxaMensal, numeroParcelas, parcelaBase: parcelaBase.toFixed(4),
      taxaBancPct, encargoBancario: encargoBancario.toFixed(4),
      valorParcela: valorParcela.toFixed(4), valorTotal: valorTotal.toFixed(4),
    });

    const data = {
      numero,
      tipoPessoa:  { connect: { id: tipoPessoa.id } },
      status:      { connect: { id: statusInicial.id } },
      operador:    { connect: { id: req.usuario.id } },

      nomeCompleto:         d.nomeCompleto         || null,
      cpf:                  d.cpf                  || null,
      rg:                   d.rg                   || null,
      rgOrgao:              d.rgOrgao              || null,
      razaoSocial:          d.razaoSocial          || null,
      cnpj:                 d.cnpj                 || null,
      representanteNome:    d.representanteNome    || null,
      representanteCpf:     d.representanteCpf     || null,
      representanteRg:      d.representanteRg      || null,
      representanteRgOrgao: d.representanteRgOrgao || null,
      enderecRua:     d.enderecoRua    || null,
      enderecoNumero: d.enderecoNumero || null,
      enderecoBairro: d.enderecoBairro || null,
      enderecoCidade: d.enderecoCidade || 'Parauapebas',
      enderecoUf:     d.enderecoUf     || 'PA',
      enderecoCep:    d.enderecoCep    || null,
      telefone:  d.telefone         || null,
      email:     d.emailContratante || null,
      agencia:   d.agencia          || null,
      conta:     d.conta            || null,
      tipoConta: d.tipoConta        || null,
      operacao:  d.operacao         || null,

      valorCredito:        pv,
      numeroParcelas,
      taxaMensal,
      taxaBancaria:        taxaBancPct,
      parcelaBase:         Number(parcelaBase.toFixed(2)),
      encargoBancario:     Number(encargoBancario.toFixed(2)),
      valorParcela:        Number(valorParcela.toFixed(2)),
      valorTotal:          Number(valorTotal.toFixed(2)),
      aplicarTaxaBancaria,
      finalidade:          d.finalidade || null,
      dataContrato:        new Date(d.dataContrato),
      parcelas: { create: gerarParcelas(d.dataContrato, numeroParcelas, Number(valorParcela.toFixed(2))) },
    };

    if (d.bancoId)         data.banco            = { connect: { id: Number(d.bancoId) } };
    if (taxaJuros)         data.taxaJuros         = { connect: { id: taxaJuros.id } };
    if (taxaBancariaRef)   data.taxaBancariaRef    = { connect: { id: taxaBancariaRef.id } };

    if (d.fiador?.nome) {
      data.fiadores = { create: [{
        nome:     d.fiador.nome,
        cpf:      d.fiador.cpf      || '',
        rg:       d.fiador.rg       || null,
        rgOrgao:  d.fiador.rgOrgao  || null,
        telefone: d.fiador.telefone || null,
        endereco: d.fiador.endereco || null,
      }]};
    }

    const contrato = await prisma.contrato.create({
      data,
      include: { tipoPessoa: true, status: true, parcelas: true, fiadores: true, banco: true, taxaJuros: true, taxaBancariaRef: true },
    });
    return res.status(201).json(contrato);
  } catch (err) {
    console.error('[criar contrato]', err.message);
    return res.status(500).json({ error: 'Erro ao criar contrato: ' + err.message });
  }
}

function gerarParcelas(dataContrato, n, valorParcela) {
  const parcelas = [];
  const base = new Date(dataContrato);
  for (let i = 1; i <= n; i++) {
    const dataVenc = new Date(base);
    dataVenc.setMonth(dataVenc.getMonth() + i);
    parcelas.push({ numero: i, dataVenc, valor: valorParcela });
  }
  return parcelas;
}

// ─────────────────────────────────────────────────────────────────
// ATUALIZAR
// ─────────────────────────────────────────────────────────────────
async function atualizar(req, res) {
  const d = req.body;
  try {
    const data = {};
    ['nomeCompleto','cpf','rg','rgOrgao','razaoSocial','cnpj',
     'representanteNome','representanteCpf','representanteRg','representanteRgOrgao',
     'enderecoNumero','enderecoBairro','enderecoCidade','enderecoUf','enderecoCep',
     'telefone','finalidade','agencia','conta','operacao','tipoConta',
    ].forEach(c => { if (d[c] !== undefined) data[c] = d[c]; });
    if (d.enderecoRua      !== undefined) data.enderecRua  = d.enderecoRua;
    if (d.emailContratante !== undefined) data.email        = d.emailContratante;
    if (d.statusCodigo) {
      const st = await prisma.statusContrato.findUnique({ where: { codigo: d.statusCodigo } });
      if (st) data.statusId = st.id;
    }
    if (d.bancoId)     data.bancoId      = Number(d.bancoId);
    if (d.taxaJurosId) data.taxaJurosId  = Number(d.taxaJurosId);

    const contrato = await prisma.contrato.update({
      where: { id: Number(req.params.id) }, data,
      include: { tipoPessoa: true, status: true, taxaJuros: true },
    });
    return res.json(contrato);
  } catch (err) {
    if (err.code === 'P2025') return res.status(404).json({ error: 'Contrato não encontrado.' });
    return res.status(500).json({ error: 'Erro ao atualizar contrato.' });
  }
}

// ─────────────────────────────────────────────────────────────────
// GERAR PDF
// ─────────────────────────────────────────────────────────────────
async function gerarPDF(req, res) {
  let tmpFile = null, browser = null;
  try {
    const contrato = await prisma.contrato.findUnique({
      where: { id: Number(req.params.id) },
      include: {
        tipoPessoa: true, status: true, banco: true,
        taxaJuros: true, taxaBancariaRef: true,
        parcelas: { orderBy: { numero: 'asc' } },
        fiadores: true,
        operador: { select: { nome: true } },
      },
    });
    if (!contrato) return res.status(404).json({ error: 'Contrato não encontrado.' });

    let html = fs.readFileSync(path.join(TEMPLATES_DIR, 'contrato.html'), 'utf-8');
    const b = path.join(IMG_DIR, 'brazao_prefeitura.png').replace(/\\/g, '/');
    const s = path.join(IMG_DIR, 'logo_seden.png').replace(/\\/g, '/');
    html = html.replace('{{IMG_BRAZAO}}', `file:///${b}`).replace('{{IMG_SEDEN}}', `file:///${s}`);
    html = preencherTemplate(html, contrato);

    tmpFile = path.join(os.tmpdir(), `c_${contrato.id}_${Date.now()}.html`);
    fs.writeFileSync(tmpFile, html, 'utf-8');

    browser = await puppeteer.launch({
      headless: 'new',
      args: ['--no-sandbox','--disable-setuid-sandbox','--allow-file-access-from-files'],
    });
    const page = await browser.newPage();
    await page.goto(`file:///${tmpFile.replace(/\\/g,'/')}`, { waitUntil: 'networkidle0' });
    const pdf = await page.pdf({
      format: 'A4',
      margin: { top:'20mm', bottom:'20mm', left:'20mm', right:'15mm' },
      printBackground: true,
    });
    await browser.close(); browser = null;
    fs.unlinkSync(tmpFile);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=contrato-${contrato.numero}.pdf`);
    return res.send(pdf);
  } catch (err) {
    if (browser) await browser.close().catch(() => {});
    if (tmpFile && fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
    console.error('[gerarPDF]', err.message);
    return res.status(500).json({ error: 'Erro ao gerar PDF: ' + err.message });
  }
}

// ── Helpers ──────────────────────────────────────────────────────
function fmtM(v) { return Number(v).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2}); }
function fmtD(v) { if(!v) return ''; return new Date(v).toLocaleDateString('pt-BR',{timeZone:'UTC'}); }
function extD(v) {
  const m=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
  const d=new Date(v); return `${d.getUTCDate()} de ${m[d.getUTCMonth()]} de ${d.getUTCFullYear()}`;
}
function numExt(n){
  const t=['','um','dois','três','quatro','cinco','seis','sete','oito','nove','dez','onze','doze','treze','catorze','quinze','dezesseis','dezessete','dezoito','dezenove','vinte','vinte e um','vinte e dois','vinte e três','vinte e quatro','vinte e cinco','vinte e seis','vinte e sete','vinte e oito','vinte e nove','trinta','trinta e um','trinta e dois','trinta e três','trinta e quatro','trinta e cinco','trinta e seis'];
  return t[n]||String(n);
}

function preencherTemplate(html, c) {
  const isPF = c.tipoPessoa.codigo === 'PF';
  const nome = isPF?(c.nomeCompleto||''):(c.razaoSocial||'');
  const doc  = isPF?`CPF: ${c.cpf||''}`:`CNPJ: ${c.cnpj||''}`;
  const rep  = isPF?'':`, representada neste ato pelo(a) Sr(a). ${c.representanteNome||''}, portador(a) do CPF: ${c.representanteCpf||''} e RG: ${c.representanteRg||''} &ndash; ${c.representanteRgOrgao||''}`;
  const end  = [c.enderecRua,c.enderecoNumero,c.enderecoBairro].filter(Boolean).join(', ');
  const tel  = c.telefone?`, telefone: ${c.telefone}`:'';
  const banco= c.banco?`Banco ${c.banco.nome} (${c.banco.codigo}), Agência: ${c.agencia||''}, Conta: ${c.conta||''}${c.tipoConta?' ('+c.tipoConta+')':''}${c.operacao?', Op.: '+c.operacao:''}` : 'banco a definir';

  const parcelaBase = c.parcelaBase || c.valorParcela;
  const encargo     = c.encargoBancario || 0;
  const taxaBancPct = c.taxaBancaria || 0;
  const taxaNome    = c.taxaJuros
    ? `${c.taxaJuros.nome} — ${Number(c.taxaJuros.valor).toFixed(4).replace('.',',')}% a.m.`
    : `${Number(c.taxaMensal).toFixed(4).replace('.',',')}% a.m.`;

  const linhas = c.parcelas.map(p=>
    `<tr><td>${p.numero}ª</td><td>${fmtD(p.dataVenc)}</td><td>R$ ${fmtM(p.valor)}</td><td>${p.pago?'Pago':'Em aberto'}</td></tr>`
  ).join('');

  const fiadorSec = c.fiadores?.length>0
    ? `<div class="fiador-section"><p><strong>FIADOR/AVALISTA:</strong> ${c.fiadores[0].nome}, CPF: ${c.fiadores[0].cpf}${c.fiadores[0].rg?', RG: '+c.fiadores[0].rg:''}${c.fiadores[0].endereco?', residente em '+c.fiadores[0].endereco:''}.</p></div>`
    : '';

  const taxaBancariaInfo = c.aplicarTaxaBancaria
    ? `<div class="resumo-row">
         <div class="resumo-cell"><label>Parcela Base</label><span>R$ ${fmtM(parcelaBase)}</span></div>
         <div class="resumo-cell"><label>Encargo Bancário (${fmtM(taxaBancPct)}%)</label><span>R$ ${fmtM(encargo)}</span></div>
         <div class="resumo-cell"><label>Parcela Final</label><span>R$ ${fmtM(c.valorParcela)}</span></div>
       </div>`
    : '';

  const vars = {
    '{{NUMERO_CONTRATO}}':         c.numero,
    '{{NOME_CONTRATANTE}}':        nome,
    '{{DOC_CONTRATANTE}}':         doc,
    '{{REPRESENTACAO}}':           rep,
    '{{ENDERECO}}':                end,
    '{{CIDADE}}':                  c.enderecoCidade||'Parauapebas',
    '{{TELEFONE_TRECHO}}':         tel,
    '{{DADOS_BANCARIOS}}':         banco,
    '{{VALOR_CREDITO}}':           fmtM(c.valorCredito),
    '{{NUMERO_PARCELAS}}':         String(c.numeroParcelas),
    '{{NUMERO_PARCELAS_EXTENSO}}': numExt(c.numeroParcelas),
    '{{PARCELA_BASE}}':            fmtM(parcelaBase),
    '{{ENCARGO_BANCARIO}}':        fmtM(encargo),
    '{{TAXA_BANCARIA_PCT}}':       fmtM(taxaBancPct),
    '{{VALOR_PARCELA}}':           fmtM(c.valorParcela),
    '{{VALOR_TOTAL}}':             fmtM(c.valorTotal),
    '{{TAXA_MENSAL}}':             Number(c.taxaMensal).toFixed(4).replace('.',','),
    '{{NOME_TAXA}}':               taxaNome,
    '{{FINALIDADE}}':              c.finalidade||'investimentos',
    '{{LINHAS_PARCELAS}}':         linhas,
    '{{FIADOR_SECTION}}':          fiadorSec,
    '{{TAXA_BANCARIA_INFO}}':      taxaBancariaInfo,
    '{{DATA_CONTRATO}}':           extD(c.dataContrato),
    '{{DATA_CONTRATO_BR}}':        fmtD(c.dataContrato),
    '{{OPERADOR}}':                c.operador?.nome||'',
  };
  let r = html;
  for (const [k,v] of Object.entries(vars)) r = r.split(k).join(String(v));
  return r;
}

async function listarStatus(req, res) {
  try { return res.json(await prisma.statusContrato.findMany({ orderBy: { id: 'asc' } })); }
  catch { return res.status(500).json({ error: 'Erro ao listar status.' }); }
}

module.exports = { listar, buscar, criar, atualizar, gerarPDF, listarStatus };
