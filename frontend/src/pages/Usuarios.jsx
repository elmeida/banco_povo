import { useEffect, useState } from 'react'
import api from '../utils/api'
import { useToast } from '../components/Toast'
import { useAuth } from '../hooks/useAuth'
import PageHeader from '../components/PageHeader'
import { formatDate } from '../utils/masks'
import { PlusCircle, Edit, ToggleLeft, ToggleRight, X, Save } from 'lucide-react'

const FORM_INIT = { nome: '', email: '', senha: '', perfilId: '' }

export default function Usuarios() {
  const { toast }   = useToast()
  const { usuario } = useAuth()

  const [usuarios, setUsuarios] = useState([])
  const [perfis, setPerfis]     = useState([])
  const [loading, setLoading]   = useState(true)
  const [modal, setModal]       = useState(false)
  const [form, setForm]         = useState(FORM_INIT)
  const [editId, setEditId]     = useState(null)
  const [salvando, setSalvando] = useState(false)

  useEffect(() => {
    carregarTudo()
  }, [])

  function carregarTudo() {
    setLoading(true)
    Promise.all([api.get('/usuarios'), api.get('/usuarios/perfis')])
      .then(([u, p]) => { setUsuarios(u.data); setPerfis(p.data) })
      .catch(() => toast('Erro ao carregar usuarios.', 'error'))
      .finally(() => setLoading(false))
  }

  function abrirCriar() {
    setForm(FORM_INIT)
    setEditId(null)
    setModal(true)
  }

  function abrirEditar(u) {
    setForm({ nome: u.nome, email: u.email, senha: '', perfilId: u.perfil.id })
    setEditId(u.id)
    setModal(true)
  }

  async function salvar() {
    if (!form.nome.trim() || !form.email.trim() || !form.perfilId) {
      toast('Preencha nome, e-mail e perfil.', 'warning')
      return
    }
    if (!editId && !form.senha) {
      toast('Informe a senha do novo usuario.', 'warning')
      return
    }
    setSalvando(true)
    try {
      if (editId) {
        await api.put(`/usuarios/${editId}`, form)
        toast('Usuario atualizado.', 'success')
      } else {
        await api.post('/usuarios', form)
        toast('Usuario criado com sucesso.', 'success')
      }
      setModal(false)
      carregarTudo()
    } catch (err) {
      toast(err.response?.data?.error || 'Erro ao salvar usuario.', 'error')
    } finally {
      setSalvando(false)
    }
  }

  async function toggleAtivo(u) {
    try {
      await api.put(`/usuarios/${u.id}`, { ativo: !u.ativo })
      toast(`Usuario ${u.ativo ? 'desativado' : 'ativado'}.`, 'info')
      carregarTudo()
    } catch {
      toast('Erro ao alterar status do usuario.', 'error')
    }
  }

  const perfilBadge = (codigo) => {
    const map = { admin:'badge-red', operador:'badge-blue', analista:'badge-yellow', consulta:'badge-gray' }
    return map[codigo] || 'badge-gray'
  }

  return (
    <div>
      <PageHeader
        title="Usuarios"
        subtitle="Gerenciamento de acesso ao sistema"
        action={
          <button className="btn-primary" onClick={abrirCriar}>
            <PlusCircle size={16} /> Novo Usuario
          </button>
        }
      />

      <div className="card p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                {['Nome','Email','Perfil','Status','Criado em','Acoes'].map(h => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} className="text-center py-12 text-slate-400 text-sm">Carregando...</td></tr>
              ) : usuarios.length === 0 ? (
                <tr><td colSpan={6} className="text-center py-12 text-slate-400 text-sm">Nenhum usuario cadastrado.</td></tr>
              ) : usuarios.map(u => (
                <tr key={u.id} className={`border-b border-slate-100 hover:bg-slate-50 ${!u.ativo ? 'opacity-50' : ''}`}>
                  <td className="px-4 py-3 font-semibold text-slate-700">
                    {u.nome}
                    {u.id === usuario?.id && (
                      <span className="ml-1.5 text-xs text-slate-400">(voce)</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{u.email}</td>
                  <td className="px-4 py-3">
                    <span className={perfilBadge(u.perfil.codigo)}>{u.perfil.nome}</span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={u.ativo ? 'badge-green' : 'badge-gray'}>
                      {u.ativo ? 'Ativo' : 'Inativo'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-500">{formatDate(u.criadoEm)}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1">
                      <button onClick={() => abrirEditar(u)}
                        className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-primary-700 transition-colors"
                        title="Editar">
                        <Edit size={15} />
                      </button>
                      {u.id !== usuario?.id && (
                        <button onClick={() => toggleAtivo(u)}
                          className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 transition-colors"
                          title={u.ativo ? 'Desativar' : 'Ativar'}>
                          {u.ativo
                            ? <ToggleRight size={15} className="text-emerald-600" />
                            : <ToggleLeft size={15} className="text-slate-400" />
                          }
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {modal && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={e => { if (e.target === e.currentTarget) setModal(false) }}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <h3 className="font-bold text-slate-800 text-base">
                {editId ? 'Editar Usuario' : 'Novo Usuario'}
              </h3>
              <button onClick={() => setModal(false)} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100">
                <X size={18} />
              </button>
            </div>
            <div className="p-6 flex flex-col gap-4">
              <div>
                <label className="label">Nome completo<span className="text-red-500 ml-0.5">*</span></label>
                <input className="input" value={form.nome}
                  onChange={e => setForm(f => ({ ...f, nome: e.target.value }))} />
              </div>
              <div>
                <label className="label">E-mail<span className="text-red-500 ml-0.5">*</span></label>
                <input type="email" className="input" value={form.email}
                  onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
              </div>
              <div>
                <label className="label">Senha {editId && <span className="text-slate-400 normal-case font-normal">(deixe em branco para nao alterar)</span>}</label>
                <input type="password" className="input" value={form.senha}
                  onChange={e => setForm(f => ({ ...f, senha: e.target.value }))}
                  placeholder={editId ? 'Nova senha...' : 'Senha obrigatoria'} />
              </div>
              <div>
                <label className="label">Perfil de Acesso<span className="text-red-500 ml-0.5">*</span></label>
                <select className="input" value={form.perfilId}
                  onChange={e => setForm(f => ({ ...f, perfilId: Number(e.target.value) }))}>
                  <option value="">Selecionar...</option>
                  {perfis.map(p => <option key={p.id} value={p.id}>{p.nome}</option>)}
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 px-6 pb-5">
              <button onClick={() => setModal(false)} className="btn-secondary">Cancelar</button>
              <button onClick={salvar} disabled={salvando} className="btn-primary">
                <Save size={15} /> {salvando ? 'Salvando...' : 'Salvar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
