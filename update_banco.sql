-- ================================================================
--  ATUALIZACOES DO BANCO - Executar apos a instalacao inicial
-- ================================================================

SET search_path TO banco_povo;

-- Tabela de configuracoes do sistema
CREATE TABLE IF NOT EXISTS banco_povo.configuracoes (
    id        SERIAL PRIMARY KEY,
    chave     VARCHAR(60)  NOT NULL UNIQUE,
    valor     VARCHAR(200) NOT NULL,
    descricao VARCHAR(200)
);

-- Dados iniciais de configuracao
INSERT INTO banco_povo.configuracoes (chave, valor, descricao) VALUES
    ('taxa_pf',       '0.31', 'Taxa mensal padrao para Pessoa Fisica (%)'),
    ('taxa_pj',       '0.31', 'Taxa mensal padrao para Pessoa Juridica (%)'),
    ('taxa_bancaria', '2.20', 'Taxa bancaria fixa por parcela (R$)')
ON CONFLICT (chave) DO NOTHING;

-- Adicionar coluna tipo_conta em contratos (se nao existir)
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

-- Verificar resultado
SELECT chave, valor, descricao FROM banco_povo.configuracoes ORDER BY chave;
