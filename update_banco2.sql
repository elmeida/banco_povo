-- ================================================================
--  ATUALIZAÇÃO 2 — Taxas de Juros configuráveis
--  Executar no banco Observatorio_Local
-- ================================================================

SET search_path TO banco_povo;

-- Tabela de taxas de juros cadastradas
CREATE TABLE IF NOT EXISTS banco_povo.taxas_juros (
    id        SERIAL PRIMARY KEY,
    nome      VARCHAR(100) NOT NULL,
    valor     NUMERIC(8,4) NOT NULL,       -- percentual ao mês (ex: 0.5 = 0,5%)
    tipo      VARCHAR(20)  NOT NULL        -- FIXA | VARIAVEL | MISTA
                           CHECK (tipo IN ('FIXA','VARIAVEL','MISTA')),
    descricao VARCHAR(200),                -- ex: "SELIC + 2% ao ano"
    ativa     BOOLEAN NOT NULL DEFAULT TRUE,
    criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Referência da taxa no contrato
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'banco_povo'
          AND table_name   = 'contratos'
          AND column_name  = 'taxa_juros_id'
    ) THEN
        ALTER TABLE banco_povo.contratos
        ADD COLUMN taxa_juros_id INTEGER REFERENCES banco_povo.taxas_juros(id);
    END IF;
END $$;

-- Adicionar coluna tipo_conta se não existir
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'banco_povo'
          AND table_name   = 'contratos'
          AND column_name  = 'tipo_conta'
    ) THEN
        ALTER TABLE banco_povo.contratos
        ADD COLUMN tipo_conta VARCHAR(30);
    END IF;
END $$;

-- Tabela de configurações gerais do sistema
CREATE TABLE IF NOT EXISTS banco_povo.configuracoes (
    id        SERIAL PRIMARY KEY,
    chave     VARCHAR(60)  NOT NULL UNIQUE,
    valor     VARCHAR(200) NOT NULL,
    descricao VARCHAR(200)
);

-- Taxas iniciais de exemplo
INSERT INTO banco_povo.taxas_juros (nome, valor, tipo, descricao, ativa) VALUES
    ('Taxa Pessoa Física',   0.31, 'FIXA',     'Taxa fixa de 0,31% ao mês',         TRUE),
    ('Taxa Pessoa Jurídica', 0.31, 'FIXA',     'Taxa fixa de 0,31% ao mês',         TRUE),
    ('Taxa SELIC',           0.83, 'VARIAVEL', 'Atrelada à taxa SELIC mensal',       TRUE),
    ('Taxa Mista IPCA',      0.50, 'MISTA',    'IPCA + 0,50% ao mês',               FALSE)
ON CONFLICT DO NOTHING;

-- Verificar resultado
SELECT id, nome, valor, tipo, ativa FROM banco_povo.taxas_juros ORDER BY id;
