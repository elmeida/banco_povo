-- ================================================================
--  MIGRAÇÃO 3 — Taxa Bancária, Parcelas, Anexos, Correção de Dados
-- ================================================================
SET search_path TO banco_povo;

-- ── 1. TAXA BANCÁRIA CONFIGURÁVEL ────────────────────────────────
CREATE TABLE IF NOT EXISTS banco_povo.taxas_bancarias (
    id               SERIAL PRIMARY KEY,
    taxa_percentual  NUMERIC(8,4) NOT NULL,
    observacao       VARCHAR(200),
    ativa            BOOLEAN      NOT NULL DEFAULT TRUE,
    data_inclusao    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- Semente inicial
INSERT INTO banco_povo.taxas_bancarias (taxa_percentual, observacao, ativa)
VALUES (2.00, 'Taxa bancária padrão — 2% sobre a parcela', TRUE)
ON CONFLICT DO NOTHING;

-- ── 2. CAMPOS ADICIONAIS EM CONTRATOS ────────────────────────────
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='banco_povo' AND table_name='contratos' AND column_name='taxa_bancaria_id') THEN
        ALTER TABLE banco_povo.contratos ADD COLUMN taxa_bancaria_id INTEGER REFERENCES banco_povo.taxas_bancarias(id);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='banco_povo' AND table_name='contratos' AND column_name='aplicar_taxa_bancaria') THEN
        ALTER TABLE banco_povo.contratos ADD COLUMN aplicar_taxa_bancaria BOOLEAN NOT NULL DEFAULT FALSE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='banco_povo' AND table_name='contratos' AND column_name='parcela_base') THEN
        ALTER TABLE banco_povo.contratos ADD COLUMN parcela_base NUMERIC(15,2);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='banco_povo' AND table_name='contratos' AND column_name='encargo_bancario') THEN
        ALTER TABLE banco_povo.contratos ADD COLUMN encargo_bancario NUMERIC(15,2);
    END IF;
END $$;

-- ── 3. CAMPOS ADICIONAIS EM PARCELAS ────────────────────────────
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='banco_povo' AND table_name='parcelas' AND column_name='valor_pago') THEN
        ALTER TABLE banco_povo.parcelas ADD COLUMN valor_pago NUMERIC(15,2);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='banco_povo' AND table_name='parcelas' AND column_name='data_pagamento_real') THEN
        ALTER TABLE banco_povo.parcelas ADD COLUMN data_pagamento_real DATE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='banco_povo' AND table_name='parcelas' AND column_name='observacao_pagamento') THEN
        ALTER TABLE banco_povo.parcelas ADD COLUMN observacao_pagamento VARCHAR(500);
    END IF;
END $$;

-- ── 4. ANEXOS DE CONTRATOS ────────────────────────────────────────
CREATE TABLE IF NOT EXISTS banco_povo.contratos_anexos (
    id           SERIAL PRIMARY KEY,
    contrato_id  INTEGER      NOT NULL REFERENCES banco_povo.contratos(id) ON DELETE CASCADE,
    nome_arquivo VARCHAR(255) NOT NULL,
    nome_original VARCHAR(255) NOT NULL,
    caminho      VARCHAR(500) NOT NULL,
    tipo         VARCHAR(50)  NOT NULL DEFAULT 'contrato_assinado',
    tamanho      INTEGER,
    criado_por   INTEGER      REFERENCES banco_povo.usuarios(id),
    criado_em    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ── 5. CORREÇÃO DE DADOS CORROMPIDOS ─────────────────────────────
-- Contratos onde o valor da parcela é claramente errado
-- (valor_parcela > valor_credito → impossível numa amortização normal)
DO $$
DECLARE
    v_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO v_count
    FROM banco_povo.contratos
    WHERE valor_parcela > valor_credito AND numero_parcelas > 0;

    IF v_count > 0 THEN
        RAISE NOTICE 'Corrigindo % contratos com valores incorretos...', v_count;

        -- Corrigir parcelas primeiro
        UPDATE banco_povo.parcelas p
        SET valor = ROUND(valor / 100, 2)
        WHERE EXISTS (
            SELECT 1 FROM banco_povo.contratos c
            WHERE c.id = p.contrato_id
            AND c.valor_parcela > c.valor_credito
        );

        -- Corrigir contratos
        UPDATE banco_povo.contratos
        SET
            valor_parcela  = ROUND(valor_parcela  / 100, 2),
            valor_total    = ROUND(valor_total    / 100, 2),
            parcela_base   = ROUND(valor_parcela  / 100, 2)  -- retroativo
        WHERE valor_parcela > valor_credito;

        RAISE NOTICE 'Correção concluída.';
    ELSE
        RAISE NOTICE 'Nenhum contrato com valores incorretos encontrado.';
    END IF;
END $$;

-- ── 6. ÍNDICES ────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_taxas_bancarias_ativa ON banco_povo.taxas_bancarias(ativa);
CREATE INDEX IF NOT EXISTS idx_contratos_anexos_contrato ON banco_povo.contratos_anexos(contrato_id);

-- Verificação final
SELECT
    (SELECT COUNT(*) FROM banco_povo.taxas_bancarias) AS taxas_bancarias,
    (SELECT COUNT(*) FROM banco_povo.contratos_anexos) AS anexos,
    (SELECT COUNT(*) FROM banco_povo.contratos WHERE valor_parcela > valor_credito) AS contratos_ainda_errados;
