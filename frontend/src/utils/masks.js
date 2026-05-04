// ── Máscaras de entrada ───────────────────────────────────────────────────────
export function maskCPF(v = '') {
  return v.replace(/\D/g,'').slice(0,11)
    .replace(/(\d{3})(\d)/,'$1.$2')
    .replace(/(\d{3})(\d)/,'$1.$2')
    .replace(/(\d{3})(\d{1,2})$/,'$1-$2')
}

export function maskCNPJ(v = '') {
  return v.replace(/\D/g,'').slice(0,14)
    .replace(/(\d{2})(\d)/,'$1.$2')
    .replace(/(\d{3})(\d)/,'$1.$2')
    .replace(/(\d{3})(\d)/,'$1/$2')
    .replace(/(\d{4})(\d{1,2})$/,'$1-$2')
}

export function maskPhone(v = '') {
  const n = v.replace(/\D/g,'').slice(0,11)
  if (n.length <= 10)
    return n.replace(/(\d{2})(\d{4})(\d{0,4})/,'($1) $2-$3').trim().replace(/-$/,'')
  return n.replace(/(\d{2})(\d{5})(\d{0,4})/,'($1) $2-$3').trim().replace(/-$/,'')
}

export function maskCEP(v = '') {
  return v.replace(/\D/g,'').slice(0,8).replace(/(\d{5})(\d{1,3})/,'$1-$2')
}

// ── Formatadores de exibição ──────────────────────────────────────────────────

/**
 * Formata número para padrão brasileiro
 * Ex: 12000.50 → "12.000,50"
 */
export function formatBR(val, decimals = 2) {
  const n = typeof val === 'number' ? val : parseMoedaBR(String(val ?? ''))
  if (isNaN(n)) return '0,' + '0'.repeat(decimals)
  return n.toLocaleString('pt-BR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })
}

/** Alias semântico para valores monetários */
export function formatMoney(v) { return formatBR(v, 2) }

/** Formata data ISO para DD/MM/AAAA */
export function formatDate(v) {
  if (!v) return ''
  return new Date(v).toLocaleDateString('pt-BR', { timeZone: 'UTC' })
}

// ── Parsers de entrada ────────────────────────────────────────────────────────

/**
 * Parse de valor monetário no padrão brasileiro
 * Ex: "12.000,50" → 12000.50 | "1.234" → 1234 | "1234,5" → 1234.5
 * Remove TODOS os pontos (separadores de milhar) e troca vírgula por ponto
 */
export function parseMoedaBR(val) {
  if (val === null || val === undefined || val === '') return 0
  const s = String(val).trim().replace(/\./g, '').replace(',', '.')
  const n = parseFloat(s)
  return isNaN(n) ? 0 : n
}

/**
 * Parse de taxa/percentual — NÃO remove pontos (pois 0.5 é válido)
 * Apenas troca vírgula por ponto como decimal
 * Ex: "0,5" → 0.5 | "0.5" → 0.5 | "1,25" → 1.25
 */
export function parseTaxa(val) {
  if (val === null || val === undefined || val === '') return 0
  const s = String(val).trim().replace(',', '.')
  const n = parseFloat(s)
  return isNaN(n) ? 0 : n
}

// ── Status ────────────────────────────────────────────────────────────────────
export function statusBadgeClass(codigo) {
  const map = {
    PENDENTE:  'badge-yellow',
    APROVADO:  'badge-blue',
    ATIVO:     'badge-green',
    QUITADO:   'badge-gray',
    CANCELADO: 'badge-red',
  }
  return map[codigo] || 'badge-gray'
}

export function tipoBadgeClass(tipo) {
  const map = { FIXA: 'badge-green', VARIAVEL: 'badge-blue', MISTA: 'badge-yellow' }
  return map[tipo] || 'badge-gray'
}

export function tipoTaxaLabel(tipo) {
  const map = { FIXA: 'Fixa', VARIAVEL: 'Variável', MISTA: 'Mista' }
  return map[tipo] || tipo
}
