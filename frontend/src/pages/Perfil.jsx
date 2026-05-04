import { useState } from 'react'
import { useAuth } from '../hooks/useAuth'
import { useToast } from '../components/Toast'
import api from '../utils/api'
import PageHeader from '../components/PageHeader'
import { Eye, EyeOff, Lock, User, Mail, Shield, Save } from 'lucide-react'

export default function Perfil() {
  const { usuario, logout } = useAuth()
  const { toast } = useToast()

  const [formSenha, setFormSenha] = useState({
    senhaAtual:    '',
    novaSenha:     '',
    confirmarSenha:'',
  })
  const [show, setShow]         = useState({ atual: false, nova: false, conf: false })
  const [salvando, setSalvando] = useState(false)

  function toggleShow(campo) {
    setShow(s => ({ ...s, [campo]: !s[campo] }))
  }

  function validarSenha(s) {
    if (s.length < 8) return 'A senha deve ter no mínimo 8 caracteres.'
    if (!/[A-Z]/.test(s)) return 'A senha deve conter ao menos uma letra maiúscula.'
    if (!/[0-9]/.test(s)) return 'A senha deve conter ao menos um número.'
    return null
  }

  async function salvarSenha(e) {
    e.preventDefault()

    if (!formSenha.senhaAtual) { toast('Informe a senha atual.', 'warning'); return }
    if (!formSenha.novaSenha)  { toast('Informe a nova senha.', 'warning'); return }

    const erro = validarSenha(formSenha.novaSenha)
    if (erro) { toast(erro, 'warning'); return }

    if (formSenha.novaSenha !== formSenha.confirmarSenha) {
      toast('A nova senha e a confirmação não coincidem.', 'warning')
      return
    }

    setSalvando(true)
    try {
      await api.put(`/usuarios/${usuario.id}/senha`, {
        senhaAtual: formSenha.senhaAtual,
        novaSenha:  formSenha.novaSenha,
      })
      toast('Senha alterada com sucesso! Faça login novamente.', 'success')
      setFormSenha({ senhaAtual: '', novaSenha: '', confirmarSenha: '' })
      // Encerrar sessão após troca de senha por segurança
      setTimeout(() => logout(), 2000)
    } catch (err) {
      toast(err.response?.data?.error || 'Erro ao alterar senha.', 'error')
    } finally {
      setSalvando(false)
    }
  }

  const perfilBadge = (p) => {
    const map = { admin: 'Administrador', operador: 'Operador', analista: 'Analista', consulta: 'Consulta' }
    return map[p] || p
  }

  return (
    <div>
      <PageHeader title="Meu Perfil" subtitle="Informações da sua conta e segurança" />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 max-w-4xl">

        {/* Card de informações */}
        <div className="card flex flex-col items-center text-center p-8">
          <div className="w-20 h-20 rounded-full bg-gold-500 flex items-center justify-center text-3xl font-bold text-slate-900 shadow-lg mb-4">
            {usuario?.nome?.charAt(0).toUpperCase()}
          </div>
          <h3 className="font-bold text-slate-800 text-base">{usuario?.nome}</h3>
          <p className="text-sm text-slate-500 mt-0.5 mb-3">{usuario?.email}</p>
          <span className="badge-primary text-xs">{perfilBadge(usuario?.perfil)}</span>

          <div className="mt-6 w-full space-y-3 text-left">
            {[
              { icon: User,   label: 'Nome',   value: usuario?.nome  },
              { icon: Mail,   label: 'E-mail', value: usuario?.email },
              { icon: Shield, label: 'Perfil', value: perfilBadge(usuario?.perfil) },
            ].map(({ icon: Icon, label, value }) => (
              <div key={label} className="flex items-center gap-3 bg-slate-50 rounded-lg px-3 py-2">
                <Icon size={15} className="text-primary-600 shrink-0" />
                <div className="overflow-hidden">
                  <p className="text-xs text-slate-400 font-semibold uppercase tracking-wide leading-none mb-0.5">{label}</p>
                  <p className="text-sm font-medium text-slate-700 truncate">{value}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Card de alteração de senha */}
        <div className="xl:col-span-2 card">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-9 h-9 rounded-xl bg-primary-50 border border-primary-100 flex items-center justify-center">
              <Lock size={17} className="text-primary-700" />
            </div>
            <div>
              <h3 className="font-bold text-slate-800">Alterar Senha</h3>
              <p className="text-xs text-slate-400">Após alterar, você será redirecionado para o login</p>
            </div>
          </div>

          <form onSubmit={salvarSenha} className="flex flex-col gap-4">

            {/* Senha atual */}
            <div>
              <label className="label">
                Senha Atual <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  type={show.atual ? 'text' : 'password'}
                  className="input pr-10"
                  placeholder="Sua senha atual"
                  value={formSenha.senhaAtual}
                  onChange={e => setFormSenha(f => ({ ...f, senhaAtual: e.target.value }))}
                  autoComplete="current-password"
                />
                <button type="button" tabIndex={-1}
                  onClick={() => toggleShow('atual')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                  {show.atual ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            <div className="h-px bg-slate-100" />

            {/* Nova senha */}
            <div>
              <label className="label">
                Nova Senha <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  type={show.nova ? 'text' : 'password'}
                  className="input pr-10"
                  placeholder="Nova senha"
                  value={formSenha.novaSenha}
                  onChange={e => setFormSenha(f => ({ ...f, novaSenha: e.target.value }))}
                  autoComplete="new-password"
                />
                <button type="button" tabIndex={-1}
                  onClick={() => toggleShow('nova')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                  {show.nova ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>

              {/* Indicador de força */}
              {formSenha.novaSenha && (
                <div className="mt-2 flex gap-1.5 items-center">
                  {[
                    formSenha.novaSenha.length >= 8,
                    /[A-Z]/.test(formSenha.novaSenha),
                    /[0-9]/.test(formSenha.novaSenha),
                    /[^A-Za-z0-9]/.test(formSenha.novaSenha),
                  ].map((ok, i) => (
                    <div key={i} className={`h-1 flex-1 rounded-full transition-colors ${ok ? 'bg-primary-500' : 'bg-slate-200'}`} />
                  ))}
                  <span className="text-xs text-slate-400 ml-1 whitespace-nowrap">
                    {formSenha.novaSenha.length < 8 ? 'Fraca'
                     : [/[A-Z]/.test(formSenha.novaSenha), /[0-9]/.test(formSenha.novaSenha), /[^A-Za-z0-9]/.test(formSenha.novaSenha)].every(Boolean) ? 'Forte'
                     : 'Média'}
                  </span>
                </div>
              )}

              <ul className="mt-1.5 text-xs text-slate-400 space-y-0.5">
                {[
                  ['Mínimo de 8 caracteres', formSenha.novaSenha.length >= 8],
                  ['Ao menos uma letra maiúscula', /[A-Z]/.test(formSenha.novaSenha)],
                  ['Ao menos um número', /[0-9]/.test(formSenha.novaSenha)],
                ].map(([text, ok]) => (
                  <li key={text} className={`flex items-center gap-1.5 ${ok ? 'text-primary-600' : 'text-slate-400'}`}>
                    <span>{ok ? '✓' : '○'}</span> {text}
                  </li>
                ))}
              </ul>
            </div>

            {/* Confirmar senha */}
            <div>
              <label className="label">
                Confirmar Nova Senha <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  type={show.conf ? 'text' : 'password'}
                  className="input pr-10"
                  placeholder="Repita a nova senha"
                  value={formSenha.confirmarSenha}
                  onChange={e => setFormSenha(f => ({ ...f, confirmarSenha: e.target.value }))}
                  autoComplete="new-password"
                />
                <button type="button" tabIndex={-1}
                  onClick={() => toggleShow('conf')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                  {show.conf ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
              {formSenha.confirmarSenha && formSenha.novaSenha !== formSenha.confirmarSenha && (
                <p className="text-xs text-red-500 mt-1">As senhas não coincidem.</p>
              )}
            </div>

            <div className="flex justify-end pt-2">
              <button type="submit" disabled={salvando} className="btn-primary px-6">
                <Save size={15} />
                {salvando ? 'Salvando...' : 'Alterar Senha'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
