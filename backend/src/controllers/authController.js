const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const prisma = new PrismaClient();

async function login(req, res) {
  const { email, senha } = req.body;
  if (!email || !senha) {
    return res.status(400).json({ error: 'E-mail e senha são obrigatórios.' });
  }
  try {
    const usuario = await prisma.usuario.findUnique({
      where: { email: email.toLowerCase().trim() },
      include: { perfil: true },
    });

    if (!usuario) {
      return res.status(401).json({ error: 'Credenciais inválidas.' });
    }
    if (!usuario.ativo) {
      return res.status(401).json({ error: 'Usuário inativo. Entre em contato com o administrador.' });
    }

    const senhaOk = await bcrypt.compare(senha, usuario.senhaHash);
    if (!senhaOk) {
      return res.status(401).json({ error: 'Credenciais inválidas.' });
    }

    const payload = {
      id: usuario.id,
      nome: usuario.nome,
      email: usuario.email,
      perfil: usuario.perfil.codigo,
      perfilNome: usuario.perfil.nome,
    };

    const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '8h' });

    return res.json({ token, usuario: payload });
  } catch (err) {
    console.error('[login] ERRO:', err.message);
    console.error('[login] STACK:', err.stack);
    return res.status(500).json({ error: 'Erro ao processar login: ' + err.message });
  }
}

async function me(req, res) {
  try {
    const usuario = await prisma.usuario.findUnique({
      where: { id: req.usuario.id },
      select: {
        id: true,
        nome: true,
        email: true,
        ativo: true,
        perfil: { select: { codigo: true, nome: true } },
      },
    });
    if (!usuario) return res.status(404).json({ error: 'Usuário não encontrado.' });
    return res.json(usuario);
  } catch (err) {
    console.error('[me] ERRO:', err.message);
    return res.status(500).json({ error: 'Erro ao buscar usuário.' });
  }
}

module.exports = { login, me };
