const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function listar(req, res) {
  try {
    const taxas = await prisma.taxaBancaria.findMany({
      orderBy: { dataInclusao: 'desc' },
    });
    return res.json(taxas);
  } catch (err) {
    return res.status(500).json({ error: 'Erro ao listar taxas bancárias.' });
  }
}

async function ativa(req, res) {
  try {
    const taxa = await prisma.taxaBancaria.findFirst({
      where: { ativa: true },
      orderBy: { dataInclusao: 'desc' },
    });
    return res.json(taxa || null);
  } catch (err) {
    return res.status(500).json({ error: 'Erro ao buscar taxa ativa.' });
  }
}

async function criar(req, res) {
  const { taxaPercentual, observacao } = req.body;
  if (taxaPercentual === undefined || taxaPercentual === null) {
    return res.status(400).json({ error: 'Percentual da taxa é obrigatório.' });
  }
  const valor = Number(String(taxaPercentual).replace(',', '.'));
  if (isNaN(valor) || valor < 0) {
    return res.status(400).json({ error: 'Percentual inválido.' });
  }
  try {
    // Inativar todas as anteriores
    await prisma.taxaBancaria.updateMany({ data: { ativa: false } });
    // Criar nova ativa
    const taxa = await prisma.taxaBancaria.create({
      data: { taxaPercentual: valor, observacao: observacao || null, ativa: true },
    });
    return res.status(201).json(taxa);
  } catch (err) {
    console.error('[criar taxa bancária]', err.message);
    return res.status(500).json({ error: 'Erro ao criar taxa bancária.' });
  }
}

async function toggleAtiva(req, res) {
  try {
    const taxa = await prisma.taxaBancaria.findUnique({ where: { id: Number(req.params.id) } });
    if (!taxa) return res.status(404).json({ error: 'Taxa não encontrada.' });
    // Se vai ativar, desativa as outras
    if (!taxa.ativa) {
      await prisma.taxaBancaria.updateMany({ data: { ativa: false } });
    }
    const updated = await prisma.taxaBancaria.update({
      where: { id: Number(req.params.id) },
      data: { ativa: !taxa.ativa },
    });
    return res.json(updated);
  } catch (err) {
    return res.status(500).json({ error: 'Erro ao alterar taxa bancária.' });
  }
}

module.exports = { listar, ativa, criar, toggleAtiva };
