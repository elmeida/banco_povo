const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function getDashboard(req, res) {
  try {
    const [
      totalContratos,
      contratosPF,
      contratosPJ,
      valorTotal,
      contratosRecentes,
      porStatus,
    ] = await Promise.all([
      prisma.contrato.count(),
      prisma.contrato.count({ where: { tipoPessoa: { codigo: 'PF' } } }),
      prisma.contrato.count({ where: { tipoPessoa: { codigo: 'PJ' } } }),
      prisma.contrato.aggregate({ _sum: { valorCredito: true } }),
      prisma.contrato.findMany({
        orderBy: { criadoEm: 'desc' },
        take: 5,
        select: {
          id: true,
          numero: true,
          nomeCompleto: true,
          razaoSocial: true,
          valorCredito: true,
          dataContrato: true,
          tipoPessoa: { select: { codigo: true } },
          status: { select: { codigo: true, descricao: true } },
        },
      }),
      prisma.statusContrato.findMany({
        include: { _count: { select: { contratos: true } } },
      }),
    ]);

    return res.json({
      totalContratos,
      contratosPF,
      contratosPJ,
      valorTotalFinanciado: valorTotal._sum.valorCredito || 0,
      contratosRecentes,
      porStatus: porStatus.map((s) => ({
        status: s.descricao,
        codigo: s.codigo,
        total: s._count.contratos,
      })),
    });
  } catch (err) {
    console.error('[dashboard]', err.message);
    return res.status(500).json({ error: 'Erro ao carregar dashboard.' });
  }
}

module.exports = { getDashboard };
