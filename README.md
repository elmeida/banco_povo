# Banco do Povo Parauapebas — Sistema de Contratos

Sistema web para gestao e geracao de contratos de credito do Banco do Povo de Parauapebas.

---

## Estrutura do Projeto

```
Banco do Povo/
├── backend/          Node.js + Express + Prisma + PostgreSQL
├── frontend/         React + Vite + TailwindCSS
├── database.sql      Script SQL completo (tabelas + seed)
└── modelos_contratos/ Modelos originais (referencia)
```

---

## Requisitos

- Node.js 18+ (https://nodejs.org)
- PostgreSQL 14+ acessivel em 192.168.238.154:5432
- Chromium/Chrome instalado (usado pelo Puppeteer para gerar PDF)

---

## 1. Banco de Dados

Execute o script SQL no PostgreSQL para criar todas as tabelas e dados iniciais:

```bash
psql -h 192.168.238.154 -p 5432 -U ewerton -d Observatorio_Local -f database.sql
```

Ou abra o arquivo `database.sql` no pgAdmin e execute.

O script cria:
- Esquema `banco_povo`
- Tabelas: perfis, usuarios, tipos_pessoa, status_contrato, bancos, contratos, parcelas, fiadores
- Indices de performance
- Triggers de atualizacao automatica
- Dados iniciais: perfis, tipos, status, bancos principais e usuario admin

**Credenciais do admin inicial:**
- Email: `admin@bancodopovo.pa.gov.br`
- Senha: `Admin@2026`
- Troque a senha apos o primeiro login!

---

## 2. Backend

```bash
cd backend

# Instalar dependencias
npm install

# Gerar cliente Prisma
npx prisma generate

# Iniciar em modo desenvolvimento
npm run dev
```

O servidor sobe em: http://localhost:3001

**Variaveis de ambiente (arquivo .env — ja configurado):**
```
DATABASE_URL="postgresql://ewerton:Herton#103630!@192.168.238.154:5432/Observatorio_Local?schema=banco_povo"
JWT_SECRET="bancodopovo_parauapebas_2026_secret_key_xk9z"
PORT=3001
FRONTEND_URL=http://localhost:5173
```

---

## 3. Frontend

```bash
cd frontend

# Instalar dependencias
npm install

# Iniciar em modo desenvolvimento
npm run dev
```

O frontend sobe em: http://localhost:5173

---

## 4. Producao

### Backend
```bash
cd backend
npm start
```

### Frontend (gerar build)
```bash
cd frontend
npm run build
# Os arquivos estaticos ficam em frontend/dist/
# Sirva via Nginx, Apache ou qualquer servidor estatico
```

---

## Perfis de Acesso

| Perfil     | Permissoes |
|------------|------------|
| Admin      | Acesso total: usuarios, contratos, dashboard |
| Operador   | Criar e editar contratos |
| Analista   | Validar/alterar status de contratos |
| Consulta   | Somente visualizacao e download de PDF |

---

## Funcionalidades

- Login com JWT (sessao de 8 horas)
- Dashboard com metricas (total de contratos, valor financiado, PF/PJ, por status)
- Cadastro de contratos PF e PJ em formulario unificado (3 etapas)
- Calculo automatico de parcelas (tabela Price)
- Geracao de PDF com template HTML (cabecalho com brasao e logo SEDEN, 12 clausulas, cronograma de parcelas, assinaturas)
- Listagem com filtros (tipo, status, busca por nome/CPF/CNPJ)
- Paginacao
- Gerenciamento de usuarios (admin)
- Suporte a fiador
- Mascaras: CPF, CNPJ, telefone, CEP

---

## Rotas da API

| Metodo | Rota                        | Descricao                    |
|--------|-----------------------------|------------------------------|
| POST   | /api/auth/login             | Login                        |
| GET    | /api/auth/me                | Dados do usuario logado      |
| GET    | /api/dashboard              | Metricas do dashboard        |
| GET    | /api/contratos              | Listar contratos             |
| POST   | /api/contratos              | Criar contrato               |
| GET    | /api/contratos/:id          | Buscar contrato              |
| PUT    | /api/contratos/:id          | Atualizar contrato           |
| GET    | /api/contratos/:id/pdf      | Gerar e baixar PDF           |
| GET    | /api/contratos/status       | Listar status disponiveis    |
| GET    | /api/usuarios               | Listar usuarios (admin)      |
| POST   | /api/usuarios               | Criar usuario (admin)        |
| PUT    | /api/usuarios/:id           | Atualizar usuario (admin)    |
| DELETE | /api/usuarios/:id           | Desativar usuario (admin)    |
| GET    | /api/usuarios/perfis        | Listar perfis                |
| GET    | /api/bancos                 | Listar bancos                |

---

## Observacoes LGPD

- Senhas armazenadas com bcrypt (12 rounds)
- Dados sensiveis nao expostos em logs
- Controle de acesso por perfil em todas as rotas
- Campo `consentimento` nos usuarios (preparado para expansao)
- Nenhum dado e enviado para terceiros

---

## Problemas Comuns

**Erro ao gerar PDF (Puppeteer):**
- No Windows, o Puppeteer baixa o Chromium automaticamente na primeira instalacao
- Se houver erro de permissao, execute: `npx puppeteer browsers install chrome`

**Erro de conexao com banco:**
- Verifique se o PostgreSQL aceita conexoes externas no `pg_hba.conf`
- Confirme que o esquema `banco_povo` foi criado pelo script SQL

**Porta ja em uso:**
- Backend: altere `PORT` no `.env`
- Frontend: altere `port` no `vite.config.js`
