/**
 * TESTE UNITÁRIO OBRIGATÓRIO — Cálculo Tabela Price (Taxa Fixa)
 * Banco do Povo de Parauapebas
 *
 * Fórmula: PMT = PV * [i * (1+i)^n] / [(1+i)^n - 1]
 *   PV = valor do empréstimo
 *   i  = taxa mensal já em decimal (0.5% → 0.005)
 *   n  = número de parcelas
 *
 * Execute: node test_calculo.js
 */

// ─── Implementação idêntica à do frontend e backend ──────────────────────────
function calcPrice(PV, i, n) {
  if (!PV || PV <= 0 || !n || n <= 0) return { parcela: 0, total: 0, juros: 0 }
  if (i === 0) {
    const parcela = PV / n
    return { parcela, total: parcela * n, juros: 0 }
  }
  const fator  = Math.pow(1 + i, n)
  const parcela = (PV * i * fator) / (fator - 1)
  const total   = parcela * n
  return { parcela, total, juros: total - PV }
}

// ─── Formatação BR ────────────────────────────────────────────────────────────
const fmtBR = v => Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

// ─── DEBUG obrigatório ────────────────────────────────────────────────────────
function debugCalculo(PV, taxaPct, n, label = '') {
  const i = taxaPct / 100   // converter % → decimal  (0.5 → 0.005)
  const r = calcPrice(PV, i, n)

  console.log(`\n${'═'.repeat(55)}`)
  console.log(` ${label || 'CÁLCULO TABELA PRICE — TAXA FIXA'}`)
  console.log('═'.repeat(55))
  console.log(` Valor do empréstimo (PV) : R$ ${fmtBR(PV)}`)
  console.log(` Taxa mensal (%)          : ${taxaPct}%`)
  console.log(` Taxa mensal (decimal)    : ${i}`)
  console.log(` Número de parcelas (n)   : ${n}`)
  console.log(` (1+i)^n                  : ${Math.pow(1+i, n).toFixed(8)}`)
  console.log('─'.repeat(55))
  console.log(` Valor da parcela         : R$ ${fmtBR(r.parcela)}`)
  console.log(` Total a pagar            : R$ ${fmtBR(r.total)}`)
  console.log(` Total de juros           : R$ ${fmtBR(r.juros)}`)
  console.log('═'.repeat(55))

  // Verificação parcela a parcela (saldo final deve ser ~0)
  let saldo = PV, somaJuros = 0
  for (let k = 1; k <= n; k++) {
    const jk = saldo * i
    somaJuros += jk
    saldo -= (r.parcela - jk)
  }
  console.log(` Verificação saldo final  : R$ ${saldo.toFixed(6)} (esperado: ~0)`)
  console.log(` Total juros verificado   : R$ ${fmtBR(somaJuros)}`)
  console.log('═'.repeat(55))
  return r
}

// ─── TESTE PRINCIPAL ─────────────────────────────────────────────────────────
console.log('\n  BANCO DO POVO DE PARAUAPEBAS')
console.log('  Teste Unitário — Tabela Price (Taxa Fixa)\n')

// Cenário exato do teste solicitado
const resultado = debugCalculo(12000, 0.5, 36, 'CENÁRIO DO TESTE: PV=12000 | i=0,5% | n=36')

// Comparação com valores esperados pelo usuário
console.log('\n  COMPARAÇÃO COM VALORES ESPERADOS')
console.log('  ' + '─'.repeat(51))
console.log(`  Parcela esperada : R$ 394,65   | Calculado: R$ ${fmtBR(resultado.parcela)}`)
console.log(`  Total esperado   : R$ 14.207,52 | Calculado: R$ ${fmtBR(resultado.total)}`)
console.log(`  Juros esperados  : R$ 2.207,52  | Calculado: R$ ${fmtBR(resultado.juros)}`)

// Diagnóstico
console.log('\n  DIAGNÓSTICO')
console.log('  ' + '─'.repeat(51))

function taxaParaPMT(PV, PMT_alvo, n) {
  let lo = 0.0001, hi = 50, mid
  for (let k = 0; k < 500; k++) {
    mid = (lo + hi) / 2
    const i = mid / 100
    const fator = Math.pow(1+i, n)
    const pmt = (PV * i * fator) / (fator - 1)
    if (pmt < PMT_alvo) lo = mid; else hi = mid
  }
  return mid
}

const taxaReal = taxaParaPMT(12000, 394.65, 36)
console.log(`  Para PMT = R$ 394,65 com PV=12000, n=36:`)
console.log(`  Taxa necessária: ${taxaReal.toFixed(6)}% ao mês`)
console.log(`  (não 0,5% ao mês)`)

console.log('\n  OUTRAS TAXAS — COMPARATIVO')
console.log('  ' + '─'.repeat(55))
console.log('  Taxa %     Parcela        Total          Juros')
console.log('  ' + '─'.repeat(55))
for (const t of [0.31, 0.50, 0.83, taxaReal, 1.00]) {
  const r = calcPrice(12000, t/100, 36)
  const marca = Math.abs(t - 0.5) < 0.001 ? ' ← sistema (CORRETO para 0,5%)'
              : Math.abs(t - taxaReal) < 0.001 ? ' ← gera R$394,65'
              : ''
  console.log(`  ${t.toFixed(4)}%   R$ ${fmtBR(r.parcela).padEnd(12)}  R$ ${fmtBR(r.total).padEnd(12)}  R$ ${fmtBR(r.juros)}${marca}`)
}

// Verificação da PGTO Excel
console.log('\n  VERIFICAÇÃO: função PGTO do Excel')
console.log('  ' + '─'.repeat(51))
console.log(`  =PGTO(0,5%; 36; -12000) retorna: R$ ${fmtBR(calcPrice(12000, 0.005, 36).parcela)}`)
console.log('  Fonte: https://support.microsoft.com/pt-br/office/pgto')
console.log('\n  CONCLUSÃO')
console.log('  ' + '─'.repeat(51))
console.log('  A fórmula Tabela Price implementada está CORRETA.')
console.log('  PMT(PV=12.000, i=0,5%, n=36) = R$ 365,06')
console.log('  R$ 394,65 corresponde a i ≈ 0,94% ao mês.')
console.log('  A planilha Excel possivelmente usa uma taxa diferente')
console.log('  ou inclui encargos adicionais na parcela.')
console.log()
