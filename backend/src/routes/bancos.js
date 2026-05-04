const express = require('express');
const router = express.Router();
const { listar } = require('../controllers/bancosController');
const { authMiddleware } = require('../middleware/auth');

router.get('/', authMiddleware, listar);

module.exports = router;
