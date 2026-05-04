const { PrismaClient } = require('@prisma/client');
const multer = require('multer');
const path   = require('path');
const fs     = require('fs');

const prisma     = new PrismaClient();
const UPLOAD_DIR = path.join(__dirname, '..', '..', 'uploads');

if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = path.join(UPLOAD_DIR, String(req.params.contratoId));
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const ext  = path.extname(file.originalname);
    const base = `contrato_assinado_${Date.now()}${ext}`;
    cb(null, base);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 20 * 1024 * 1024 }, // 20 MB
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf') cb(null, true);
    else cb(new Error('Apenas arquivos PDF são aceitos.'));
  },
});

const uploadMiddleware = upload.single('arquivo');

async function listar(req, res) {
  try {
    const anexos = await prisma.contratoAnexo.findMany({
      where: { contratoId: Number(req.params.contratoId) },
      orderBy: { criadoEm: 'desc' },
      include: { usuario: { select: { nome: true } } },
    });
    return res.json(anexos);
  } catch (err) {
    return res.status(500).json({ error: 'Erro ao listar anexos.' });
  }
}

async function fazer_upload(req, res) {
  uploadMiddleware(req, res, async (err) => {
    if (err) return res.status(400).json({ error: err.message });
    if (!req.file) return res.status(400).json({ error: 'Nenhum arquivo enviado.' });
    try {
      const anexo = await prisma.contratoAnexo.create({
        data: {
          contratoId:   Number(req.params.contratoId),
          nomeArquivo:  req.file.filename,
          nomeOriginal: req.file.originalname,
          caminho:      req.file.path,
          tipo:         req.body.tipo || 'contrato_assinado',
          tamanho:      req.file.size,
          criadoPor:    req.usuario.id,
        },
      });
      return res.status(201).json(anexo);
    } catch (e) {
      fs.unlinkSync(req.file.path);
      return res.status(500).json({ error: 'Erro ao salvar anexo.' });
    }
  });
}

async function download(req, res) {
  try {
    const anexo = await prisma.contratoAnexo.findUnique({ where: { id: Number(req.params.id) } });
    if (!anexo) return res.status(404).json({ error: 'Anexo não encontrado.' });
    if (!fs.existsSync(anexo.caminho)) return res.status(404).json({ error: 'Arquivo não encontrado no servidor.' });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${anexo.nomeOriginal}"`);
    return res.sendFile(path.resolve(anexo.caminho));
  } catch (err) {
    return res.status(500).json({ error: 'Erro ao baixar anexo.' });
  }
}

async function remover(req, res) {
  try {
    const anexo = await prisma.contratoAnexo.findUnique({ where: { id: Number(req.params.id) } });
    if (!anexo) return res.status(404).json({ error: 'Anexo não encontrado.' });
    if (fs.existsSync(anexo.caminho)) fs.unlinkSync(anexo.caminho);
    await prisma.contratoAnexo.delete({ where: { id: Number(req.params.id) } });
    return res.json({ message: 'Anexo removido.' });
  } catch (err) {
    return res.status(500).json({ error: 'Erro ao remover anexo.' });
  }
}

module.exports = { listar, fazer_upload, download, remover };
