const express = require('express');
const router  = express.Router();
const a = require('../controllers/anexosController');
const { authMiddleware, requirePerfil } = require('../middleware/auth');

router.use(authMiddleware);
router.get('/contratos/:contratoId/anexos',        a.listar);
router.post('/contratos/:contratoId/anexos',       a.fazer_upload);
router.get('/anexos/:id/download',                 a.download);
router.delete('/anexos/:id', requirePerfil('admin','operador'), a.remover);

module.exports = router;
