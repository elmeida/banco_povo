const express = require('express');
const router = express.Router();
const c = require('../controllers/taxasBancariasController');
const { authMiddleware, requirePerfil } = require('../middleware/auth');

router.use(authMiddleware);
router.get('/',        c.listar);
router.get('/ativa',   c.ativa);
router.post('/',       requirePerfil('admin'), c.criar);
router.patch('/:id/toggle', requirePerfil('admin'), c.toggleAtiva);

module.exports = router;
