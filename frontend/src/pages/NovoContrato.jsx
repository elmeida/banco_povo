import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../utils/api'
import { useToast } from '../components/Toast'
import PageHeader from '../components/PageHeader'
import { maskCPF, maskCNPJ, maskPhone, maskCEP, parseMoedaBR, parseTaxa, formatBR, tipoBadgeClass, tipoTaxaLabel } from '../utils/masks'
import { ChevronLeft, ChevronRight, Save, Calculator } from 'lucide-react'

// Fórmula Price — centralizada no frontend também para preview
function calcPrice(pv, taxaPct, n) {
  if (!pv || pv <= 0 || !n || n <= 0) return 0
  const r = taxaPct / 100
  if (r === 0) return pv / n
  const fator = Math.pow(1 + r, n)
  return (pv * r * fator) / (fator - 1)
}

function Field({ label, required, children }) {
  return (
    <div>
      <label className="label">{label}{required && <span className="text-red-500 ml-0.5">*</span>}</label>
      {children}
    </div>
  )
}
function Divider({ title }) {
  return (
    <div className="col-span-full flex items-center gap-3 mt-2">
      <span className="text-xs font-bold text-slate-500 uppercase tracking-widest whitespace-nowrap">{title}</span>
      <div className="flex-1 h-px bg-slate-200" />
    </div>
  )
}

const TIPOS_CONTA = [
  {v:'corrente',l:'Conta Corrente'},{v:'poupanca',l:'Conta Poupança'},
  {v:'salario',l:'Conta Salário'},{v:'pagamento',l:'Conta Pagamento'},
]

const FORM_INIT = {
  tipoPessoa:'PF',
  nomeCompleto:'',cpf:'',rg:'',rgOrgao:'',
  razaoSocial:'',cnpj:'',representanteNome:'',representanteCpf:'',representanteRg:'',representanteRgOrgao:'',
  enderecoRua:'',enderecoNumero:'',enderecoBairro:'',enderecoCidade:'Parauapebas',enderecoUf:'PA',enderecoCep:'',
  telefone:'',emailContratante:'',
  bancoId:'',agencia:'',conta:'',tipoConta:'corrente',operacao:'',
  taxaJurosId:'',
  aplicarTaxaBancaria: false,
  numeroParcelas:'12',
  valorCredito:'',
  finalidade:'',
  dataContrato: new Date().toISOString().slice(0,10),
  temFiador:false,
  fiador:{nome:'',cpf:'',rg:'',rgOrgao:'',telefone:'',endereco:''},
}

export default function NovoContrato() {
  const { toast }   = useToast()
  const navigate    = useNavigate()

  const [form, setForm]       = useState(FORM_INIT)
  const [bancos, setBancos]   = useState([])
  const [taxas, setTaxas]     = useState([])
  const [taxaBancAtiva, setTaxaBancAtiva] = useState(null)
  const [loading, setLoading] = useState(false)
  const [step, setStep]       = useState(1)
  const [taxaSel, setTaxaSel] = useState(null)

  // Simulação financeira
  const [sim, setSim] = useState({
    pv:0, taxaPct:0, n:0, parcelaBase:0, taxaBancPct:0, encargo:0, parcelaFinal:0, total:0, juros:0
  })

  const STEPS = 3

  useEffect(() => {
    api.get('/bancos').then(r=>setBancos(r.data)).catch(()=>{})
    api.get('/taxas?ativa=true').then(r=>{
      setTaxas(r.data)
      if(r.data.length>0){ setForm(f=>({...f,taxaJurosId:String(r.data[0].id)})); setTaxaSel(r.data[0]) }
    }).catch(()=>{})
    api.get('/taxas-bancarias/ativa').then(r=>setTaxaBancAtiva(r.data)).catch(()=>{})
  }, [])

  // Atualizar taxa selecionada
  useEffect(() => {
    const t = taxas.find(t=>String(t.id)===String(form.taxaJurosId))
    setTaxaSel(t||null)
  }, [form.taxaJurosId, taxas])

  // Recalcular simulação
  useEffect(() => {
    const pv     = parseMoedaBR(form.valorCredito)
    const n      = Number(form.numeroParcelas)||0
    const taxaPct= taxaSel ? Number(taxaSel.valor) : 0
    const taxaBancPct = (form.aplicarTaxaBancaria && taxaBancAtiva)
      ? Number(taxaBancAtiva.taxaPercentual) : 0

    if(pv>0 && n>0 && taxaPct>=0) {
      const parcelaBase  = calcPrice(pv, taxaPct, n)
      const encargo      = form.aplicarTaxaBancaria ? parcelaBase * (taxaBancPct/100) : 0
      const parcelaFinal = parcelaBase + encargo
      const total        = parcelaFinal * n
      setSim({ pv, taxaPct, n, parcelaBase, taxaBancPct, encargo, parcelaFinal, total, juros:total-pv })
    } else {
      setSim({pv:0,taxaPct:0,n:0,parcelaBase:0,taxaBancPct:0,encargo:0,parcelaFinal:0,total:0,juros:0})
    }
  }, [form.valorCredito, form.numeroParcelas, taxaSel, form.aplicarTaxaBancaria, taxaBancAtiva])

  function set(f,v){ setForm(x=>({...x,[f]:v})) }
  function setFiador(f,v){ setForm(x=>({...x,fiador:{...x.fiador,[f]:v}})) }

  function validar(s) {
    if(s===1){
      if(form.tipoPessoa==='PF'){
        if(!form.nomeCompleto.trim()){toast('Informe o nome completo.','warning');return false}
        if(!form.cpf.trim()){toast('Informe o CPF.','warning');return false}
      } else {
        if(!form.razaoSocial.trim()){toast('Informe a razão social.','warning');return false}
        if(!form.cnpj.trim()){toast('Informe o CNPJ.','warning');return false}
        if(!form.representanteNome.trim()){toast('Informe o representante.','warning');return false}
        if(!form.representanteCpf.trim()){toast('Informe o CPF do representante.','warning');return false}
      }
      if(!form.dataContrato){toast('Informe a data.','warning');return false}
    }
    if(s===2){
      if(!form.enderecoRua.trim()){toast('Informe o logradouro.','warning');return false}
      if(!form.enderecoBairro.trim()){toast('Informe o bairro.','warning');return false}
      if(!form.telefone.trim()){toast('Informe o telefone.','warning');return false}
    }
    if(s===3){
      if(!parseMoedaBR(form.valorCredito)){toast('Informe o valor do crédito.','warning');return false}
      if(!form.numeroParcelas){toast('Informe o número de parcelas.','warning');return false}
      if(!form.taxaJurosId){toast('Selecione a taxa de juros.','warning');return false}
      if(!form.finalidade.trim()){toast('Informe a finalidade.','warning');return false}
    }
    return true
  }

  async function salvar() {
    if(!validar(step)) return
    setLoading(true)
    try {
      const payload = {
        ...form,
        valorCredito:       parseMoedaBR(form.valorCredito),
        taxaMensal:         taxaSel ? Number(taxaSel.valor) : 0,
        // Os valores são recalculados no BACKEND com precisão
        // Enviamos os valores calculados no frontend como conferência
        valorParcela:       Number(sim.parcelaFinal.toFixed(2)),
        valorTotal:         Number(sim.total.toFixed(2)),
        parcelaBase:        Number(sim.parcelaBase.toFixed(2)),
        encargoBancario:    Number(sim.encargo.toFixed(2)),
        fiador: form.temFiador ? form.fiador : null,
      }
      const { data } = await api.post('/contratos', payload)
      toast('Contrato criado com sucesso!','success')
      navigate(`/contratos/${data.id}`)
    } catch(err) {
      toast(err.response?.data?.error||'Erro ao criar contrato.','error')
    } finally { setLoading(false) }
  }

  const isPF = form.tipoPessoa==='PF'

  return (
    <div>
      <PageHeader title="Novo Contrato" subtitle="Preencha os dados do contratante e do crédito" />

      {/* Steps */}
      <div className="flex items-center gap-2 mb-6">
        {['Identificação','Endereço e Contato','Dados Financeiros'].map((t,i)=>{
          const s=i+1,ativo=s===step,done=s<step
          return(
            <div key={s} className="flex items-center gap-2 flex-1 min-w-0">
              <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 transition-colors
                ${done?'bg-emerald-500 text-white':ativo?'bg-primary-800 text-white':'bg-slate-200 text-slate-500'}`}>
                {done?'✓':s}
              </div>
              <span className={`text-xs font-semibold truncate hidden sm:block ${ativo?'text-primary-800':'text-slate-400'}`}>{t}</span>
              {i<2&&<div className="flex-1 h-px bg-slate-200 hidden sm:block"/>}
            </div>
          )
        })}
      </div>

      <div className="card">

        {/* ETAPA 1 */}
        {step===1 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <Divider title="Tipo de Contratante"/>
            <div className="col-span-full flex gap-3">
              {[{v:'PF',l:'Pessoa Física'},{v:'PJ',l:'Pessoa Jurídica'}].map(opt=>(
                <label key={opt.v} className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border-2 cursor-pointer text-sm font-semibold transition-colors
                  ${form.tipoPessoa===opt.v?'border-primary-700 bg-primary-50 text-primary-800':'border-slate-200 text-slate-600 hover:border-slate-300'}`}>
                  <input type="radio" className="hidden" value={opt.v} checked={form.tipoPessoa===opt.v} onChange={()=>set('tipoPessoa',opt.v)}/>
                  {opt.l}
                </label>
              ))}
            </div>
            {isPF?(<>
              <Divider title="Dados Pessoais"/>
              <div className="col-span-full sm:col-span-2"><Field label="Nome Completo" required><input className="input" value={form.nomeCompleto} onChange={e=>set('nomeCompleto',e.target.value)}/></Field></div>
              <Field label="CPF" required><input className="input" value={form.cpf} maxLength={14} onChange={e=>set('cpf',maskCPF(e.target.value))}/></Field>
              <Field label="RG"><input className="input" value={form.rg} onChange={e=>set('rg',e.target.value)}/></Field>
              <Field label="Órgão / UF Emissor"><input className="input" value={form.rgOrgao} placeholder="SSP/PA" onChange={e=>set('rgOrgao',e.target.value)}/></Field>
            </>):(<>
              <Divider title="Dados da Empresa"/>
              <div className="col-span-full sm:col-span-2"><Field label="Razão Social" required><input className="input" value={form.razaoSocial} onChange={e=>set('razaoSocial',e.target.value)}/></Field></div>
              <Field label="CNPJ" required><input className="input" value={form.cnpj} maxLength={18} onChange={e=>set('cnpj',maskCNPJ(e.target.value))}/></Field>
              <Divider title="Representante Legal"/>
              <div className="col-span-full sm:col-span-2"><Field label="Nome do Representante" required><input className="input" value={form.representanteNome} onChange={e=>set('representanteNome',e.target.value)}/></Field></div>
              <Field label="CPF do Representante" required><input className="input" value={form.representanteCpf} maxLength={14} onChange={e=>set('representanteCpf',maskCPF(e.target.value))}/></Field>
              <Field label="RG"><input className="input" value={form.representanteRg} onChange={e=>set('representanteRg',e.target.value)}/></Field>
              <Field label="Órgão Emissor"><input className="input" value={form.representanteRgOrgao} placeholder="SSP/PA" onChange={e=>set('representanteRgOrgao',e.target.value)}/></Field>
            </>)}
            <Divider title="Data do Contrato"/>
            <Field label="Data do Contrato" required><input type="date" className="input" value={form.dataContrato} onChange={e=>set('dataContrato',e.target.value)}/></Field>
          </div>
        )}

        {/* ETAPA 2 */}
        {step===2 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <Divider title="Endereço"/>
            <div className="col-span-full sm:col-span-2"><Field label="Logradouro" required><input className="input" value={form.enderecoRua} placeholder="Rua, Av., Travessa..." onChange={e=>set('enderecoRua',e.target.value)}/></Field></div>
            <Field label="Número"><input className="input" value={form.enderecoNumero} onChange={e=>set('enderecoNumero',e.target.value)}/></Field>
            <Field label="Bairro" required><input className="input" value={form.enderecoBairro} onChange={e=>set('enderecoBairro',e.target.value)}/></Field>
            <Field label="Cidade"><input className="input" value={form.enderecoCidade} onChange={e=>set('enderecoCidade',e.target.value)}/></Field>
            <Field label="UF"><input className="input" value={form.enderecoUf} maxLength={2} onChange={e=>set('enderecoUf',e.target.value.toUpperCase())}/></Field>
            <Field label="CEP"><input className="input" value={form.enderecoCep} maxLength={9} onChange={e=>set('enderecoCep',maskCEP(e.target.value))}/></Field>
            <Divider title="Contato"/>
            <Field label="Telefone" required><input className="input" value={form.telefone} maxLength={15} onChange={e=>set('telefone',maskPhone(e.target.value))}/></Field>
            <Field label="E-mail"><input type="email" className="input" value={form.emailContratante} onChange={e=>set('emailContratante',e.target.value)}/></Field>
            <Divider title="Dados Bancários"/>
            <Field label="Banco">
              <select className="input" value={form.bancoId} onChange={e=>set('bancoId',e.target.value)}>
                <option value="">Selecionar...</option>
                {bancos.map(b=><option key={b.id} value={b.id}>{b.codigo} - {b.nome}</option>)}
              </select>
            </Field>
            <Field label="Tipo de Conta">
              <select className="input" value={form.tipoConta} onChange={e=>set('tipoConta',e.target.value)}>
                {TIPOS_CONTA.map(t=><option key={t.v} value={t.v}>{t.l}</option>)}
              </select>
            </Field>
            <Field label="Agência"><input className="input" value={form.agencia} onChange={e=>set('agencia',e.target.value)}/></Field>
            <Field label="Conta"><input className="input" value={form.conta} onChange={e=>set('conta',e.target.value)}/></Field>
            <Field label="Operação"><input className="input" value={form.operacao} placeholder="Opcional" onChange={e=>set('operacao',e.target.value)}/></Field>
          </div>
        )}

        {/* ETAPA 3 */}
        {step===3 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <Divider title="Dados do Crédito"/>
            <Field label="Valor do Crédito (R$)" required>
              <input className="input" value={form.valorCredito} placeholder="0,00"
                onChange={e=>set('valorCredito',e.target.value)}
                onBlur={e=>{ const n=parseMoedaBR(e.target.value); if(n>0) set('valorCredito',formatBR(n)) }}/>
            </Field>
            <Field label="Número de Parcelas" required>
              <select className="input" value={form.numeroParcelas} onChange={e=>set('numeroParcelas',e.target.value)}>
                {[3,6,9,12,18,24,30,36,42,48,60].map(n=><option key={n} value={n}>{n} parcelas</option>)}
              </select>
            </Field>

            {/* Taxa de juros */}
            <div className="col-span-full">
              <label className="label">Taxa de Juros <span className="text-red-500">*</span></label>
              {taxas.length===0?(
                <p className="text-sm text-red-500 mt-1">Nenhuma taxa ativa. Acesse Configurações para cadastrar.</p>
              ):(
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 mt-1">
                  {taxas.map(t=>(
                    <label key={t.id} className={`flex flex-col gap-1 p-3 rounded-xl border-2 cursor-pointer transition-colors
                      ${String(form.taxaJurosId)===String(t.id)?'border-primary-700 bg-primary-50':'border-slate-200 hover:border-slate-300'}`}>
                      <div className="flex items-center gap-2">
                        <input type="radio" className="hidden" value={t.id}
                          checked={String(form.taxaJurosId)===String(t.id)}
                          onChange={()=>set('taxaJurosId',String(t.id))}/>
                        <span className="text-sm font-semibold text-slate-800">{t.nome}</span>
                        <span className={`${tipoBadgeClass(t.tipo)} text-xs`}>{tipoTaxaLabel(t.tipo)}</span>
                      </div>
                      <span className="text-lg font-bold text-primary-800">{formatBR(Number(t.valor),4)}% <span className="text-xs font-normal text-slate-500">ao mês</span></span>
                      {t.descricao&&<span className="text-xs text-slate-400">{t.descricao}</span>}
                    </label>
                  ))}
                </div>
              )}
            </div>

            {/* Taxa bancária */}
            <div className="col-span-full">
              <Divider title="Encargo Bancário"/>
              <div className="mt-3">
                {taxaBancAtiva ? (
                  <label className={`flex items-start gap-3 p-4 rounded-xl border-2 cursor-pointer transition-colors w-fit
                    ${form.aplicarTaxaBancaria?'border-amber-500 bg-amber-50':'border-slate-200 hover:border-slate-300'}`}>
                    <input type="checkbox" className="mt-0.5 w-4 h-4 accent-amber-600"
                      checked={form.aplicarTaxaBancaria}
                      onChange={e=>set('aplicarTaxaBancaria',e.target.checked)}/>
                    <div>
                      <p className="text-sm font-semibold text-slate-800">
                        Aplicar encargo bancário de {formatBR(Number(taxaBancAtiva.taxaPercentual),4)}%
                      </p>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Calculado sobre a parcela base: parcela_final = parcela_base × (1 + taxa/100)
                      </p>
                      {taxaBancAtiva.observacao && (
                        <p className="text-xs text-amber-600 mt-0.5">{taxaBancAtiva.observacao}</p>
                      )}
                    </div>
                  </label>
                ):(
                  <p className="text-xs text-slate-400">Nenhuma taxa bancária ativa. Configure em Configurações → Taxa Bancária.</p>
                )}
              </div>
            </div>

            {/* Simulação completa */}
            {sim.parcelaBase > 0 && (
              <div className="col-span-full">
                <div className="bg-primary-50 border border-primary-200 rounded-xl p-4">
                  <div className="flex items-center gap-2 mb-4">
                    <Calculator size={16} className="text-primary-700"/>
                    <span className="text-xs font-bold text-primary-700 uppercase tracking-wide">Simulação — Tabela Price</span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-3">
                    {[
                      ['Valor do Crédito',   `R$ ${formatBR(sim.pv)}`],
                      ['Nº de Parcelas',     `${sim.n}x`],
                      ['Taxa Mensal',        `${formatBR(sim.taxaPct,4)}% a.m.`],
                      ['Taxa Bancária',      sim.taxaBancPct>0?`${formatBR(sim.taxaBancPct,4)}%`:'Não aplicada'],
                    ].map(([l,v])=>(
                      <div key={l}>
                        <p className="text-xs font-semibold text-primary-500 uppercase tracking-wide">{l}</p>
                        <p className="text-sm font-bold text-primary-900 mt-0.5">{v}</p>
                      </div>
                    ))}
                  </div>

                  <div className="h-px bg-primary-200 mb-3"/>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    {[
                      ['Parcela Base',     `R$ ${formatBR(sim.parcelaBase)}`],
                      ...(sim.encargo>0?[
                        ['Encargo Bancário', `R$ ${formatBR(sim.encargo)}`],
                        ['Parcela Final',    `R$ ${formatBR(sim.parcelaFinal)}`],
                      ]:[
                        ['Parcela Final',    `R$ ${formatBR(sim.parcelaFinal)}`],
                      ]),
                      ['Valor Total',      `R$ ${formatBR(sim.total)}`],
                      ['Total de Juros',   `R$ ${formatBR(sim.juros)}`],
                    ].map(([l,v])=>(
                      <div key={l}>
                        <p className="text-xs font-semibold text-primary-500 uppercase tracking-wide">{l}</p>
                        <p className="text-base font-bold text-primary-900 mt-0.5">{v}</p>
                      </div>
                    ))}
                  </div>

                  <p className="text-xs text-primary-400 mt-3">
                    PMT = PV × [r(1+r)^n / ((1+r)^n − 1)]
                    {sim.encargo>0?` + encargo bancário de ${formatBR(sim.taxaBancPct,4)}%`:''}
                  </p>
                </div>
              </div>
            )}

            <div className="col-span-full">
              <Field label="Finalidade / Atividade" required>
                <textarea className="input min-h-[72px] resize-none" value={form.finalidade}
                  placeholder="Ex: investimentos em capital de giro para comércio varejista..."
                  onChange={e=>set('finalidade',e.target.value)}/>
              </Field>
            </div>

            <Divider title="Fiador / Avalista"/>
            <div className="col-span-full">
              <p className="text-xs text-slate-500 mb-2">Fiador e avalista são equivalentes neste sistema.</p>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" className="w-4 h-4 accent-primary-700" checked={form.temFiador} onChange={e=>set('temFiador',e.target.checked)}/>
                <span className="text-sm font-semibold text-slate-700">Incluir fiador/avalista</span>
              </label>
            </div>
            {form.temFiador&&(<>
              <div className="col-span-full sm:col-span-2"><Field label="Nome" required><input className="input" value={form.fiador.nome} onChange={e=>setFiador('nome',e.target.value)}/></Field></div>
              <Field label="CPF" required><input className="input" value={form.fiador.cpf} maxLength={14} onChange={e=>setFiador('cpf',maskCPF(e.target.value))}/></Field>
              <Field label="RG"><input className="input" value={form.fiador.rg} onChange={e=>setFiador('rg',e.target.value)}/></Field>
              <Field label="Órgão Emissor"><input className="input" value={form.fiador.rgOrgao} placeholder="SSP/PA" onChange={e=>setFiador('rgOrgao',e.target.value)}/></Field>
              <Field label="Telefone"><input className="input" value={form.fiador.telefone} maxLength={15} onChange={e=>setFiador('telefone',maskPhone(e.target.value))}/></Field>
              <div className="col-span-full sm:col-span-2"><Field label="Endereço"><input className="input" value={form.fiador.endereco} onChange={e=>setFiador('endereco',e.target.value)}/></Field></div>
            </>)}
          </div>
        )}

        {/* Navegação */}
        <div className="flex items-center justify-between mt-6 pt-4 border-t border-slate-100">
          <button onClick={()=>setStep(s=>s-1)} disabled={step===1} className="btn-secondary"><ChevronLeft size={16}/> Anterior</button>
          <span className="text-xs text-slate-400 font-medium">Etapa {step} de 3</span>
          {step<3?(
            <button onClick={()=>{ if(validar(step)) setStep(s=>s+1) }} className="btn-primary">Próximo <ChevronRight size={16}/></button>
          ):(
            <button onClick={salvar} disabled={loading} className="btn-primary"><Save size={16}/> {loading?'Salvando...':'Salvar Contrato'}</button>
          )}
        </div>
      </div>
    </div>
  )
}
