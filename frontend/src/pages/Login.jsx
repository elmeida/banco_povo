import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { useToast } from '../components/Toast'
import api from '../utils/api'
import { Eye, EyeOff } from 'lucide-react'

export default function Login() {
  const navigate  = useNavigate()
  const { login } = useAuth()
  const { toast } = useToast()

  const [form, setForm]       = useState({ email: '', senha: '' })
  const [show, setShow]       = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    if (!form.email || !form.senha) {
      toast('Preencha e-mail e senha.', 'warning')
      return
    }
    setLoading(true)
    try {
      const { data } = await api.post('/auth/login', form)
      login(data.token, data.usuario)
      navigate('/dashboard')
    } catch (err) {
      toast(err.response?.data?.error || 'Credenciais inválidas.', 'error')
    } finally {
      setLoading(false)
    }
  }

  return (
    /* Fundo branco/cinza claro */
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">

      {/* Card principal — duas colunas no desktop, coluna única no mobile */}
      <div className="w-full max-w-3xl bg-white rounded-3xl shadow-2xl overflow-hidden flex flex-col sm:flex-row">

        {/* ── Painel esquerdo — identidade visual ─────────────── */}
        <div
          className="sm:w-5/12 flex flex-col items-center justify-center px-8 py-12 relative overflow-hidden"
          style={{
            background: 'linear-gradient(160deg, #051f0d 0%, #0c4f1c 50%, #1e8b35 100%)',
          }}
        >
          {/* Círculos decorativos */}
          <div className="absolute -top-16 -right-16 w-48 h-48 rounded-full bg-white/5" />
          <div className="absolute -bottom-16 -left-16 w-64 h-64 rounded-full bg-black/10" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full bg-white/3" />

          <div className="relative z-10 flex flex-col items-center text-center gap-5">
            <img
              src="/logo_banco_do_povo.png"
              alt="Banco do Povo Parauapebas"
              className="w-52 object-contain drop-shadow-2xl"
            />
            <div>
              <p className="text-white/70 text-xs font-semibold uppercase tracking-widest">
                Prefeitura Municipal
              </p>
              <p className="text-white/90 text-sm font-bold mt-0.5">
                Parauapebas &mdash; Pará
              </p>
            </div>
            {/* Faixa dourada decorativa */}
            <div className="w-12 h-1 rounded-full bg-gold-400 opacity-80" />
            <p className="text-white/50 text-xs leading-relaxed max-w-[180px]">
              Sistema de Gestão de Contratos de Crédito
            </p>
          </div>
        </div>

        {/* ── Painel direito — formulário ──────────────────────── */}
        <div className="flex-1 flex flex-col justify-center px-8 py-12">
          {/* Faixa dourada topo mobile */}
          <div className="sm:hidden w-12 h-1 rounded-full bg-gold-400 mb-8 mx-auto" />

          <h2 className="text-xl font-bold text-slate-800 mb-1">Bem-vindo</h2>
          <p className="text-sm text-slate-400 mb-8">
            Acesse o sistema com suas credenciais
          </p>

          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            <div>
              <label className="label">E-mail</label>
              <input
                type="email"
                className="input"
                placeholder="seu@email.com"
                value={form.email}
                onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                autoComplete="email"
              />
            </div>

            <div>
              <label className="label">Senha</label>
              <div className="relative">
                <input
                  type={show ? 'text' : 'password'}
                  className="input pr-10"
                  placeholder="••••••••"
                  value={form.senha}
                  onChange={e => setForm(f => ({ ...f, senha: e.target.value }))}
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => setShow(s => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {show ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-1 w-full py-3 rounded-xl font-bold text-sm text-white transition-all
                         bg-primary-800 hover:bg-primary-700 disabled:opacity-50
                         shadow-md hover:shadow-lg focus:outline-none focus:ring-2
                         focus:ring-primary-500 focus:ring-offset-2"
            >
              {loading ? 'Entrando...' : 'Entrar'}
            </button>
          </form>

          <p className="text-xs text-slate-300 text-center mt-10">
            v1.0 &mdash; 2026
          </p>
        </div>
      </div>
    </div>
  )
}
