const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function listar(req, res) {
  try {
    const usuarios = await prisma.usuario.findMany({
      orderBy: { nome: 'asc' },
      select: {
        id: true, nome: true, email: true, ativo: true, criadoEm: true,
        perfil: { select: { id: true, codigo: true, nome: true } },
      },
    });
    return res.json(usuarios);
  } catch (err) {
    return res.status(500).json({ error: 'Erro ao listar usuários.' });
  }
}

async function buscar(req, res) {
  try {
    const usuario = await prisma.usuario.findUnique({
      where: { id: Number(req.params.id) },
      select: {
        id: true, nome: true, email: true, ativo: true, perfilId: true, criadoEm: true,
        perfil: { select: { id: true, codigo: true, nome: true } },
      },
    });
    if (!usuario) return res.status(404).json({ error: 'Usuário não encontrado.' });
    return res.json(usuario);
  } catch (err) {
    return res.status(500).json({ error: 'Erro ao buscar usuário.' });
  }
}

async function criar(req, res) {
  const { nome, email, senha, perfilId } = req.body;
  if (!nome || !email || !senha || !perfilId) {
    return res.status(400).json({ error: 'Todos os campos são obrigatórios.' });
  }
  try {
    const existe = await prisma.usuario.findUnique({ where: { email: email.toLowerCase().trim() } });
    if (existe) return res.status(409).json({ error: 'E-mail já cadastrado.' });
    const senhaHash = await bcrypt.hash(senha, 12);
    const usuario = await prisma.usuario.create({
      data: {
        nome: nome.trim(),
        email: email.toLowerCase().trim(),
        senhaHash,
        perfilId: Number(perfilId),
      },
      select: { id: true, nome: true, email: true, ativo: true, perfil: { select: { codigo: true, nome: true } } },
    });
    return res.status(201).json(usuario);
  } catch (err) {
    return res.status(500).json({ error: 'Erro ao criar usuário.' });
  }
}

async function atualizar(req, res) {
  const { nome, email, senha, perfilId, ativo } = req.body;
  try {
    const data = {};
    if (nome)             data.nome     = nome.trim();
    if (email)            data.email    = email.toLowerCase().trim();
    if (senha)            data.senhaHash = await bcrypt.hash(senha, 12);
    if (perfilId)         data.perfilId = Number(perfilId);
    if (ativo !== undefined) data.ativo = Boolean(ativo);

    const usuario = await prisma.usuario.update({
      where: { id: Number(req.params.id) },
      data,
      select: { id: true, nome: true, email: true, ativo: true, perfil: { select: { codigo: true, nome: true } } },
    });
    return res.json(usuario);
  } catch (err) {
    if (err.code === 'P2025') return res.status(404).json({ error: 'Usuário não encontrado.' });
    return res.status(500).json({ error: 'Erro ao atualizar usuário.' });
  }
}

async function alterarSenha(req, res) {
  const { senhaAtual, novaSenha } = req.body;
  const idAlvo = Number(req.params.id);

  // Segurança: só o próprio usuário pode alterar sua senha (ou o admin)
  if (req.usuario.id !== idAlvo && req.usuario.perfil !== 'admin') {
    return res.status(403).json({ error: 'Sem permissão para alterar esta senha.' });
  }

  if (!senhaAtual || !novaSenha) {
    return res.status(400).json({ error: 'Senha atual e nova senha são obrigatórias.' });
  }
  if (novaSenha.length < 8) {
    return res.status(400).json({ error: 'A nova senha deve ter no mínimo 8 caracteres.' });
  }

  try {
    const usuario = await prisma.usuario.findUnique({ where: { id: idAlvo } });
    if (!usuario) return res.status(404).json({ error: 'Usuário não encontrado.' });

    // Admin pode pular verificação da senha atual quando altera para outro usuário
    if (req.usuario.perfil !== 'admin' || req.usuario.id === idAlvo) {
      const senhaOk = await bcrypt.compare(senhaAtual, usuario.senhaHash);
      if (!senhaOk) {
        return res.status(401).json({ error: 'Senha atual incorreta.' });
      }
    }

    const senhaHash = await bcrypt.hash(novaSenha, 12);
    await prisma.usuario.update({
      where: { id: idAlvo },
      data: { senhaHash },
    });
    return res.json({ message: 'Senha alterada com sucesso.' });
  } catch (err) {
    console.error('[alterarSenha]', err.message);
    return res.status(500).json({ error: 'Erro ao alterar senha.' });
  }
}

async function remover(req, res) {
  try {
    await prisma.usuario.update({
      where: { id: Number(req.params.id) },
      data: { ativo: false },
    });
    return res.json({ message: 'Usuário desativado com sucesso.' });
  } catch (err) {
    if (err.code === 'P2025') return res.status(404).json({ error: 'Usuário não encontrado.' });
    return res.status(500).json({ error: 'Erro ao remover usuário.' });
  }
}

async function listarPerfis(req, res) {
  try {
    const perfis = await prisma.perfil.findMany({
      where: { ativo: true },
      orderBy: { nome: 'asc' },
    });
    return res.json(perfis);
  } catch (err) {
    return res.status(500).json({ error: 'Erro ao listar perfis.' });
  }
}

module.exports = { listar, buscar, criar, atualizar, alterarSenha, remover, listarPerfis };
