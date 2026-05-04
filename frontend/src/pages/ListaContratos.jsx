import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import api from '../utils/api'
import { formatMoney, formatDate, statusBadgeClass } from '../utils/masks'
import PageHeader from '../components/PageHeader'
import { useToast } from '../components/Toast'
import { PlusCircle, Search, Eye, Download, ChevronLeft, ChevronRight } from 'lucide-react'

export default function ListaContratos() {
  const { toast }           = useToast()
  const navigate            = useNavigate()
  const [params, setParams] = useSearchParams()

  const [contratos, setContratos] = useState([])
  const [total, setTotal]         = useState(0)
  const [loading, setLoading]     = useState(true)
  const [baixando, setBaixando]   = useState(null)
  const [statusOpts, setStatusOpts] = useState([])

  const pagina = Number(params.get('pagina') || 1)
  const busca  = params.get('busca')  || ''
  const tipo   = params.get('tipo')   || ''
  const status = params.get('status') || ''
  const limite = 20

  useEffect(() => {
    api.get('/contratos/status').then(r => setStatusOpts(r.data)).catch(() => {})
  }, [])

  useEffect(() => {
    setLoading(true)
    api.get('/contratos', { params: { pagina, busca, tipo, status, limite } })
      .then(r => { setContratos(r.data.contratos); setTotal(r.data.total) })
      .catch(() => toast('Erro ao carregar contratos.', 'error'))
      .finally(() => setLoading(false))
  }, [pagina, busca, tipo, status])

  const totalPaginas = Math.ceil(total / limite)

  function setParam(key, value) {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value); else next.delete(key)
    next.delete('pagina')
    setParams(next)
  }
  function setPagina(p) {
    const next = new URLSearchParams(params)
    next.set('pagina', p)
    setParams(next)
  }

  async function baixarPDF(id, numero) {
    setBaixando(id)
    try {
      const resp = await api.get(`/contratos/${id}/pdf`, { responseType: 'blob' })
      const url  = window.URL.createObjectURL(new Blob([resp.data], { type: 'application/pdf' }))
      const a    = document.createElement('a')
      a.href     = url
      a.download = `contrato-${numero}.pdf`
      a.click()
      window.URL.revokeObjectURL(url)
    } catch {
      toast('Erro ao gerar PDF. Verifique o servidor.', 'error')
    } finally {
      setBaixando(null)
    }
  }

  return (
    <div>
      <PageHeader
        title="Lista de Contratos"
        subtitle={`${total} contrato${total !== 1 ? 's' : ''} encontrado${total !== 1 ? 's' : ''}`}
        action={
          <Link to="/contratos/novo" className="btn-primary">
            <PlusCircle size={16} /> Novo Contrato
          </Link>
        }
      />

      <div className="card mb-4 p-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input className="input pl-9" placeholder="Buscar por nome, CPF, CNPJ ou número..."
              defaultValue={busca} onChange={e => setParam('busca', e.target.value)} />
          </div>
          <select className="input w-full sm:w-40" value={tipo} onChange={e => setParam('tipo', e.target.value)}>
            <option value="">Tipo: Todos</option>
            <option value="PF">Pessoa Física</option>
            <option value="PJ">Pessoa Jurídica</option>
          </select>
          <select className="input w-full sm:w-44" value={status} onChange={e => setParam('status', e.target.value)}>
            <option value="">Status: Todos</option>
            {statusOpts.map(s => <option key={s.id} value={s.codigo}>{s.descricao}</option>)}
          </select>
        </div>
      </div>

      <div className="card p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                {['Número', 'Contratante', 'Tipo', 'Valor', 'Parcelas', 'Status', 'Data', 'Ações'].map(h => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={8} className="text-center py-12 text-slate-400 text-sm">Carregando...</td></tr>
              ) : contratos.length === 0 ? (
                <tr><td colSpan={8} className="text-center py-12 text-slate-400 text-sm">Nenhum contrato encontrado.</td></tr>
              ) : contratos.map(c => (
                <tr key={c.id} className="border-b border-slate-100 hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3 font-semibold text-primary-700">{c.numero}</td>
                  <td className="px-4 py-3 text-slate-700 max-w-[180px]">
                    <span className="block truncate">{c.nomeCompleto || c.razaoSocial}</span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={c.tipoPessoa.codigo === 'PF' ? 'badge-blue' : 'badge bg-purple-100 text-purple-800'}>
                      {c.tipoPessoa.codigo}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-medium text-slate-700 whitespace-nowrap">R$ {formatMoney(c.valorCredito)}</td>
                  <td className="px-4 py-3 text-slate-600 text-center">{c.numeroParcelas}x</td>
                  <td className="px-4 py-3"><span className={statusBadgeClass(c.status.codigo)}>{c.status.descricao}</span></td>
                  <td className="px-4 py-3 text-slate-500 whitespace-nowrap">{formatDate(c.dataContrato)}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1">
                      <button onClick={() => navigate(`/contratos/${c.id}`)}
                        className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-primary-700 transition-colors" title="Visualizar">
                        <Eye size={15} />
                      </button>
                      <button onClick={() => baixarPDF(c.id, c.numero)} disabled={baixando === c.id}
                        className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-emerald-700 transition-colors disabled:opacity-40" title="Baixar PDF">
                        {baixando === c.id ? <span className="text-xs">...</span> : <Download size={15} />}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {totalPaginas > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100">
            <span className="text-xs text-slate-500">Página {pagina} de {totalPaginas} — {total} registros</span>
            <div className="flex gap-1">
              <button onClick={() => setPagina(pagina - 1)} disabled={pagina <= 1}
                className="p-1.5 rounded text-slate-500 hover:bg-slate-100 disabled:opacity-30"><ChevronLeft size={16} /></button>
              <button onClick={() => setPagina(pagina + 1)} disabled={pagina >= totalPaginas}
                className="p-1.5 rounded text-slate-500 hover:bg-slate-100 disabled:opacity-30"><ChevronRight size={16} /></button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
