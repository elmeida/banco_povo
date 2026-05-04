const express = require('express');
const router = express.Router();
const t = require('../controllers/taxasController');
const { authMiddleware, requirePerfil } = require('../middleware/auth');

router.use(authMiddleware);

router.get('/',     t.listar);
router.get('/:id',  t.buscar);
router.post('/',    requirePerfil('admin'), t.criar);
router.put('/:id',  requirePerfil('admin'), t.atualizar);
router.delete('/:id', requirePerfil('admin'), t.remover);

module.exports = router;
