const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function listar(req, res) {
  try {
    const { ativa } = req.query;
    const where = {};
    if (ativa !== undefined) where.ativa = ativa === 'true';
    const taxas = await prisma.taxaJuros.findMany({
      where,
      orderBy: [{ ativa: 'desc' }, { nome: 'asc' }],
    });
    return res.json(taxas);
  } catch (err) {
    console.error('[listar taxas]', err.message);
    return res.status(500).json({ error: 'Erro ao listar taxas.' });
  }
}

async function buscar(req, res) {
  try {
    const taxa = await prisma.taxaJuros.findUnique({ where: { id: Number(req.params.id) } });
    if (!taxa) return res.status(404).json({ error: 'Taxa não encontrada.' });
    return res.json(taxa);
  } catch (err) {
    return res.status(500).json({ error: 'Erro ao buscar taxa.' });
  }
}

async function criar(req, res) {
  const { nome, valor, tipo, descricao, ativa } = req.body;
  if (!nome || valor === undefined || !tipo) {
    return res.status(400).json({ error: 'Nome, valor e tipo são obrigatórios.' });
  }
  const tiposValidos = ['FIXA', 'VARIAVEL', 'MISTA'];
  if (!tiposValidos.includes(tipo)) {
    return res.status(400).json({ error: 'Tipo inválido. Use FIXA, VARIAVEL ou MISTA.' });
  }
  try {
    const taxa = await prisma.taxaJuros.create({
      data: {
        nome: nome.trim(),
        valor: Number(String(valor).replace(',', '.')),
        tipo,
        descricao: descricao || null,
        ativa: ativa !== undefined ? Boolean(ativa) : true,
      },
    });
    return res.status(201).json(taxa);
  } catch (err) {
    console.error('[criar taxa]', err.message);
    return res.status(500).json({ error: 'Erro ao criar taxa.' });
  }
}

async function atualizar(req, res) {
  const { nome, valor, tipo, descricao, ativa } = req.body;
  try {
    const data = {};
    if (nome !== undefined)     data.nome = nome.trim();
    if (valor !== undefined)    data.valor = Number(String(valor).replace(',', '.'));
    if (tipo !== undefined)     data.tipo = tipo;
    if (descricao !== undefined) data.descricao = descricao || null;
    if (ativa !== undefined)    data.ativa = Boolean(ativa);

    const taxa = await prisma.taxaJuros.update({
      where: { id: Number(req.params.id) },
      data,
    });
    return res.json(taxa);
  } catch (err) {
    if (err.code === 'P2025') return res.status(404).json({ error: 'Taxa não encontrada.' });
    return res.status(500).json({ error: 'Erro ao atualizar taxa.' });
  }
}

async function remover(req, res) {
  try {
    // Verificar se está sendo usada em contratos
    const uso = await prisma.contrato.count({ where: { taxaJurosId: Number(req.params.id) } });
    if (uso > 0) {
      // Apenas desativar, não excluir
      await prisma.taxaJuros.update({
        where: { id: Number(req.params.id) },
        data: { ativa: false },
      });
      return res.json({ message: 'Taxa desativada pois está vinculada a contratos.' });
    }
    await prisma.taxaJuros.delete({ where: { id: Number(req.params.id) } });
    return res.json({ message: 'Taxa excluída com sucesso.' });
  } catch (err) {
    if (err.code === 'P2025') return res.status(404).json({ error: 'Taxa não encontrada.' });
    return res.status(500).json({ error: 'Erro ao remover taxa.' });
  }
}

module.exports = { listar, buscar, criar, atualizar, remover };
