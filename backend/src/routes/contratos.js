const express = require('express');
const router = express.Router();
const c = require('../controllers/contratosController');
const { authMiddleware, requirePerfil } = require('../middleware/auth');

router.use(authMiddleware);

router.get('/status',  c.listarStatus);
router.get('/',        c.listar);
router.get('/:id',     c.buscar);
router.get('/:id/pdf', c.gerarPDF);
router.post('/',       requirePerfil('admin', 'operador'), c.criar);
router.put('/:id',     requirePerfil('admin', 'operador', 'analista'), c.atualizar);

module.exports = router;
