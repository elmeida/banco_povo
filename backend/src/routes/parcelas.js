const express = require('express');
const router = express.Router({ mergeParams: true });
const c = require('../controllers/parcelasController');
const { authMiddleware, requirePerfil } = require('../middleware/auth');

router.use(authMiddleware);
router.get('/contratos/:contratoId/parcelas', c.listarPorContrato);
router.patch('/parcelas/:id/baixa',   requirePerfil('admin','operador','analista'), c.darBaixa);
router.patch('/parcelas/:id/estorno', requirePerfil('admin'), c.estornarBaixa);

module.exports = router;
