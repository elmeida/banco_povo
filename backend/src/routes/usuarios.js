const express = require('express');
const router  = express.Router();
const u = require('../controllers/usuariosController');
const { authMiddleware, requirePerfil } = require('../middleware/auth');

router.use(authMiddleware);

router.get('/perfis',          u.listarPerfis);
router.get('/',                requirePerfil('admin'), u.listar);
router.get('/:id',             requirePerfil('admin'), u.buscar);
router.post('/',               requirePerfil('admin'), u.criar);
router.put('/:id/senha',       u.alterarSenha);           // qualquer usuário (próprio)
router.put('/:id',             requirePerfil('admin'), u.atualizar);
router.delete('/:id',          requirePerfil('admin'), u.remover);

module.exports = router;
