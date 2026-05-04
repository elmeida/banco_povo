-- =============================================================
--  BANCO DO POVO DE PARAUAPEBAS
--  Script de criacao de tabelas - Esquema: banco_povo
--  Banco: Observatorio_Local | Host: 192.168.238.154:5432
-- =============================================================

-- Criar esquema se nao existir
CREATE SCHEMA IF NOT EXISTS banco_povo;

SET search_path TO banco_povo;

-- =============================================================
-- PERFIS DE ACESSO
-- =============================================================
CREATE TABLE IF NOT EXISTS banco_povo.perfis (
    id          SERIAL PRIMARY KEY,
    nome        VARCHAR(50)  NOT NULL UNIQUE,
    codigo      VARCHAR(30)  NOT NULL UNIQUE,
    descricao   VARCHAR(200),
    ativo       BOOLEAN      NOT NULL DEFAULT TRUE,
    criado_em   TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- =============================================================
-- USUARIOS
-- =============================================================
CREATE TABLE IF NOT EXISTS banco_povo.usuarios (
    id              SERIAL PRIMARY KEY,
    nome            VARCHAR(150) NOT NULL,
    email           VARCHAR(200) NOT NULL UNIQUE,
    senha_hash      VARCHAR(255) NOT NULL,
    perfil_id       INTEGER      NOT NULL REFERENCES banco_povo.perfis(id),
    ativo           BOOLEAN      NOT NULL DEFAULT TRUE,
    consentimento   BOOLEAN      NOT NULL DEFAULT FALSE,
    criado_em       TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    atualizado_em   TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- =============================================================
-- TIPOS DE PESSOA
-- =============================================================
CREATE TABLE IF NOT EXISTS banco_povo.tipos_pessoa (
    id        SERIAL PRIMARY KEY,
    codigo    VARCHAR(10)  NOT NULL UNIQUE,
    descricao VARCHAR(50)  NOT NULL
);

-- =============================================================
-- STATUS DO CONTRATO
-- =============================================================
CREATE TABLE IF NOT EXISTS banco_povo.status_contrato (
    id        SERIAL PRIMARY KEY,
    codigo    VARCHAR(30) NOT NULL UNIQUE,
    descricao VARCHAR(80) NOT NULL
);

-- =============================================================
-- BANCOS
-- =============================================================
CREATE TABLE IF NOT EXISTS banco_povo.bancos (
    id      SERIAL PRIMARY KEY,
    codigo  VARCHAR(10)  NOT NULL UNIQUE,
    nome    VARCHAR(150) NOT NULL,
    ativo   BOOLEAN      NOT NULL DEFAULT TRUE
);

-- =============================================================
-- CONTRATOS
-- =============================================================
CREATE TABLE IF NOT EXISTS banco_povo.contratos (
    id                      SERIAL PRIMARY KEY,
    numero                  VARCHAR(30)     NOT NULL UNIQUE,
    tipo_pessoa_id          INTEGER         NOT NULL REFERENCES banco_povo.tipos_pessoa(id),
    status_id               INTEGER         NOT NULL REFERENCES banco_povo.status_contrato(id),
    operador_id             INTEGER         NOT NULL REFERENCES banco_povo.usuarios(id),
    nome_completo           VARCHAR(200),
    cpf                     VARCHAR(14),
    rg                      VARCHAR(30),
    rg_orgao                VARCHAR(30),
    razao_social            VARCHAR(250),
    cnpj                    VARCHAR(18),
    representante_nome      VARCHAR(200),
    representante_cpf       VARCHAR(14),
    representante_rg        VARCHAR(30),
    representante_rg_orgao  VARCHAR(30),
    endereco_rua            VARCHAR(250),
    endereco_numero         VARCHAR(20),
    endereco_bairro         VARCHAR(100),
    endereco_cidade         VARCHAR(100),
    endereco_uf             VARCHAR(2),
    endereco_cep            VARCHAR(9),
    telefone                VARCHAR(20),
    email                   VARCHAR(200),
    banco_id                INTEGER         REFERENCES banco_povo.bancos(id),
    agencia                 VARCHAR(10),
    conta                   VARCHAR(20),
    operacao                VARCHAR(10),
    valor_credito           NUMERIC(15,2)   NOT NULL,
    numero_parcelas         INTEGER         NOT NULL,
    taxa_mensal             NUMERIC(8,4)    NOT NULL,
    taxa_bancaria           NUMERIC(10,2)   NOT NULL DEFAULT 2.20,
    valor_parcela           NUMERIC(15,2)   NOT NULL,
    valor_total             NUMERIC(15,2)   NOT NULL,
    finalidade              VARCHAR(500),
    data_contrato           DATE            NOT NULL,
    criado_em               TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
    atualizado_em           TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

-- =============================================================
-- PARCELAS
-- =============================================================
CREATE TABLE IF NOT EXISTS banco_povo.parcelas (
    id              SERIAL PRIMARY KEY,
    contrato_id     INTEGER      NOT NULL REFERENCES banco_povo.contratos(id) ON DELETE CASCADE,
    numero          INTEGER      NOT NULL,
    data_vencimento DATE         NOT NULL,
    valor           NUMERIC(15,2) NOT NULL,
    pago            BOOLEAN      NOT NULL DEFAULT FALSE,
    data_pagamento  DATE
);

-- =============================================================
-- FIADORES
-- =============================================================
CREATE TABLE IF NOT EXISTS banco_povo.fiadores (
    id          SERIAL PRIMARY KEY,
    contrato_id INTEGER      NOT NULL REFERENCES banco_povo.contratos(id) ON DELETE CASCADE,
    nome        VARCHAR(200) NOT NULL,
    cpf         VARCHAR(14)  NOT NULL,
    rg          VARCHAR(30),
    rg_orgao    VARCHAR(30),
    telefone    VARCHAR(20),
    endereco    VARCHAR(400)
);

-- =============================================================
-- INDICES
-- =============================================================
CREATE INDEX IF NOT EXISTS idx_contratos_numero      ON banco_povo.contratos(numero);
CREATE INDEX IF NOT EXISTS idx_contratos_cpf         ON banco_povo.contratos(cpf);
CREATE INDEX IF NOT EXISTS idx_contratos_cnpj        ON banco_povo.contratos(cnpj);
CREATE INDEX IF NOT EXISTS idx_contratos_status_id   ON banco_povo.contratos(status_id);
CREATE INDEX IF NOT EXISTS idx_contratos_tipo_pessoa ON banco_povo.contratos(tipo_pessoa_id);
CREATE INDEX IF NOT EXISTS idx_contratos_criado_em   ON banco_povo.contratos(criado_em DESC);
CREATE INDEX IF NOT EXISTS idx_parcelas_contrato     ON banco_povo.parcelas(contrato_id);
CREATE INDEX IF NOT EXISTS idx_usuarios_email        ON banco_povo.usuarios(email);

-- =============================================================
-- TRIGGER: atualizado_em automatico
-- =============================================================
CREATE OR REPLACE FUNCTION banco_povo.set_atualizado_em()
RETURNS TRIGGER AS $$
BEGIN
    NEW.atualizado_em = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_usuarios_atualizado_em  ON banco_povo.usuarios;
DROP TRIGGER IF EXISTS trg_contratos_atualizado_em ON banco_povo.contratos;

CREATE TRIGGER trg_usuarios_atualizado_em
    BEFORE UPDATE ON banco_povo.usuarios
    FOR EACH ROW EXECUTE FUNCTION banco_povo.set_atualizado_em();

CREATE TRIGGER trg_contratos_atualizado_em
    BEFORE UPDATE ON banco_povo.contratos
    FOR EACH ROW EXECUTE FUNCTION banco_povo.set_atualizado_em();

-- =============================================================
-- DADOS INICIAIS (SEED)
-- =============================================================

INSERT INTO banco_povo.perfis (nome, codigo, descricao) VALUES
    ('Administrador', 'admin',    'Acesso total ao sistema'),
    ('Operador',      'operador', 'Cria e edita contratos'),
    ('Analista',      'analista', 'Valida e aprova contratos'),
    ('Consulta',      'consulta', 'Somente visualizacao')
ON CONFLICT (codigo) DO NOTHING;

INSERT INTO banco_povo.tipos_pessoa (codigo, descricao) VALUES
    ('PF', 'Pessoa Fisica'),
    ('PJ', 'Pessoa Juridica')
ON CONFLICT (codigo) DO NOTHING;

INSERT INTO banco_povo.status_contrato (codigo, descricao) VALUES
    ('PENDENTE',  'Pendente'),
    ('APROVADO',  'Aprovado'),
    ('ATIVO',     'Ativo'),
    ('QUITADO',   'Quitado'),
    ('CANCELADO', 'Cancelado')
ON CONFLICT (codigo) DO NOTHING;

INSERT INTO banco_povo.bancos (codigo, nome) VALUES
    ('001', 'Banco do Brasil'),
    ('003', 'Banco da Amazonia (BASA)'),
    ('033', 'Banco Santander'),
    ('041', 'Banrisul'),
    ('070', 'Banco de Brasilia (BRB)'),
    ('104', 'Caixa Economica Federal'),
    ('208', 'BTG Pactual'),
    ('212', 'Banco Original'),
    ('237', 'Bradesco'),
    ('260', 'Nu Pagamentos (Nubank)'),
    ('341', 'Itau Unibanco'),
    ('422', 'Banco Safra'),
    ('748', 'Sicredi'),
    ('756', 'Sicoob'),
    ('077', 'Banco Inter'),
    ('336', 'Banco C6'),
    ('380', 'PicPay')
ON CONFLICT (codigo) DO NOTHING;

-- Usuario administrador padrao
-- Senha: Admin@2026
INSERT INTO banco_povo.usuarios (nome, email, senha_hash, perfil_id, ativo)
SELECT
    'Administrador',
    'admin@bancodopovo.pa.gov.br',
    '$2b$12$9pE/IXlzO5js/FShWrp4LeMpoxVenIRkIl1XXie/Ho4UEFRhWtYqu',
    p.id,
    TRUE
FROM banco_povo.perfis p WHERE p.codigo = 'admin'
ON CONFLICT (email) DO NOTHING;

-- =============================================================
-- VERIFICACAO FINAL
-- =============================================================
SELECT
    schemaname,
    tablename,
    pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) AS tamanho
FROM pg_tables
WHERE schemaname = 'banco_povo'
ORDER BY tablename;
