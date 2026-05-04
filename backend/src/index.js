require('dotenv').config();
const express = require('express');
const cors    = require('cors');
const path    = require('path');

const authRoutes          = require('./routes/auth');
const contratosRoutes     = require('./routes/contratos');
const usuariosRoutes      = require('./routes/usuarios');
const dashboardRoutes     = require('./routes/dashboard');
const bancosRoutes        = require('./routes/bancos');
const taxasRoutes         = require('./routes/taxas');
const taxasBancariasRoutes= require('./routes/taxasBancarias');
const parcelasRoutes      = require('./routes/parcelas');
const anexosRoutes        = require('./routes/anexos');

const app  = express();
const PORT = process.env.PORT || 3001;

app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true,
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

app.use('/api/auth',           authRoutes);
app.use('/api/contratos',      contratosRoutes);
app.use('/api/usuarios',       usuariosRoutes);
app.use('/api/dashboard',      dashboardRoutes);
app.use('/api/bancos',         bancosRoutes);
app.use('/api/taxas',          taxasRoutes);
app.use('/api/taxas-bancarias',taxasBancariasRoutes);
app.use('/api',                parcelasRoutes);   // /api/contratos/:id/parcelas
app.use('/api',                anexosRoutes);     // /api/contratos/:id/anexos

app.get('/api/health', (req, res) => res.json({ status: 'ok', timestamp: new Date().toISOString() }));

app.use((err, req, res, next) => {
  console.error('[ERROR]', err.message);
  res.status(err.status || 500).json({ error: err.message || 'Erro interno do servidor' });
});

app.listen(PORT, () => console.log(`Servidor rodando na porta ${PORT}`));
module.exports = app;
