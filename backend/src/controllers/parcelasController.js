const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

// Status calculado dinamicamente
function calcularStatus(parcela) {
  if (parcela.pago) return 'PAGO';
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  const venc = new Date(parcela.dataVenc);
  venc.setHours(0, 0, 0, 0);
  return venc < hoje ? 'ATRASADO' : 'PENDENTE';
}

async function listarPorContrato(req, res) {
  try {
    const parcelas = await prisma.parcela.findMany({
      where: { contratoId: Number(req.params.contratoId) },
      orderBy: { numero: 'asc' },
    });
    const result = parcelas.map(p => ({ ...p, status: calcularStatus(p) }));
    return res.json(result);
  } catch (err) {
    return res.status(500).json({ error: 'Erro ao listar parcelas.' });
  }
}

async function darBaixa(req, res) {
  const { dataPagamento, valorPago, observacao } = req.body;
  if (!dataPagamento) {
    return res.status(400).json({ error: 'Data de pagamento é obrigatória.' });
  }
  try {
    const parcela = await prisma.parcela.findUnique({
      where: { id: Number(req.params.id) },
    });
    if (!parcela) return res.status(404).json({ error: 'Parcela não encontrada.' });
    if (parcela.pago) return res.status(400).json({ error: 'Parcela já está quitada.' });

    const updated = await prisma.parcela.update({
      where: { id: Number(req.params.id) },
      data: {
        pago: true,
        dataPag: new Date(dataPagamento),
        dataPagamentoReal: new Date(dataPagamento),
        valorPago: valorPago ? Number(String(valorPago).replace(',', '.')) : parcela.valor,
        observacaoPagamento: observacao || null,
      },
    });
    return res.json({ ...updated, status: 'PAGO' });
  } catch (err) {
    console.error('[darBaixa]', err.message);
    return res.status(500).json({ error: 'Erro ao dar baixa na parcela.' });
  }
}

async function estornarBaixa(req, res) {
  try {
    const parcela = await prisma.parcela.findUnique({ where: { id: Number(req.params.id) } });
    if (!parcela) return res.status(404).json({ error: 'Parcela não encontrada.' });
    if (!parcela.pago)  return res.status(400).json({ error: 'Parcela não está quitada.' });

    const updated = await prisma.parcela.update({
      where: { id: Number(req.params.id) },
      data: {
        pago: false,
        dataPag: null,
        dataPagamentoReal: null,
        valorPago: null,
        observacaoPagamento: null,
      },
    });
    const venc = new Date(updated.dataVenc);
    const hoje = new Date(); hoje.setHours(0,0,0,0); venc.setHours(0,0,0,0);
    return res.json({ ...updated, status: venc < hoje ? 'ATRASADO' : 'PENDENTE' });
  } catch (err) {
    return res.status(500).json({ error: 'Erro ao estornar baixa.' });
  }
}

module.exports = { listarPorContrato, darBaixa, estornarBaixa };
