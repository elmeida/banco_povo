const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function listar(req, res) {
  try {
    const bancos = await prisma.banco.findMany({
      where: { ativo: true },
      orderBy: { nome: 'asc' },
    });
    return res.json(bancos);
  } catch (err) {
    return res.status(500).json({ error: 'Erro ao listar bancos.' });
  }
}

module.exports = { listar };
