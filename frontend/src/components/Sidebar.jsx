import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import {
  LayoutDashboard, FileText, PlusCircle, Users,
  LogOut, Menu, X, Settings, UserCircle
} from 'lucide-react'
import { useState } from 'react'

const nav = [
  { to: '/dashboard',      label: 'Dashboard',          icon: LayoutDashboard },
  { to: '/contratos/novo', label: 'Novo Contrato',       icon: PlusCircle },
  { to: '/contratos',      label: 'Lista de Contratos',  icon: FileText },
  { to: '/usuarios',       label: 'Usuários',            icon: Users,    adminOnly: true },
  { to: '/configuracoes',  label: 'Configurações',       icon: Settings, adminOnly: true },
]

export default function Sidebar() {
  const { usuario, logout } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)

  function handleLogout() { logout(); navigate('/login') }

  const links = nav.filter(n => !n.adminOnly || usuario?.perfil === 'admin')

  return (
    <>
      {/* Botão mobile */}
      <button
        className="fixed top-4 left-4 z-50 lg:hidden bg-white shadow-md rounded-lg p-2 text-slate-700"
        onClick={() => setOpen(o => !o)}>
        {open ? <X size={20} /> : <Menu size={20} />}
      </button>

      {/* Overlay mobile */}
      {open && (
        <div className="fixed inset-0 bg-black/40 z-40 lg:hidden" onClick={() => setOpen(false)} />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed top-0 left-0 h-full z-40 flex flex-col
        w-64 transition-transform duration-200
        bg-primary-900 text-white
        border-r border-primary-800/50
        ${open ? 'translate-x-0' : '-translate-x-full'}
        lg:translate-x-0 lg:static lg:flex
      `}>

        {/* Logo / Cabeçalho */}
        <div className="px-5 pt-6 pb-5 border-b border-primary-800/60">
          <div className="flex items-center gap-3">
            <img
              src="/icon_banco_do_povo.png"
              alt="Banco do Povo"
              className="w-10 h-10 object-contain shrink-0"
            />
            <div>
              <p className="font-bold text-sm leading-tight text-white">Banco do Povo</p>
              <p className="text-xs text-primary-300 leading-tight">Parauapebas &mdash; PA</p>
            </div>
          </div>
        </div>

        {/* Navegação */}
        <nav className="flex-1 px-3 py-4 flex flex-col gap-0.5 overflow-y-auto">
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/contratos'}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors
                 ${isActive
                   ? 'bg-primary-700/70 text-white shadow-sm'
                   : 'text-primary-200 hover:bg-primary-800/60 hover:text-white'}`
              }
            >
              <Icon size={17} className="shrink-0" />
              {label}
            </NavLink>
          ))}
        </nav>

        {/* Rodapé — usuário */}
        <div className="px-3 py-4 border-t border-primary-800/60">
          {/* Perfil */}
          <NavLink
            to="/perfil"
            onClick={() => setOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg mb-2 transition-colors
               ${isActive
                 ? 'bg-primary-700/70 text-white'
                 : 'text-primary-200 hover:bg-primary-800/60 hover:text-white'}`
            }
          >
            <div className="w-8 h-8 rounded-full bg-gold-500 flex items-center justify-center text-xs font-bold text-slate-900 shrink-0">
              {usuario?.nome?.charAt(0).toUpperCase()}
            </div>
            <div className="overflow-hidden">
              <p className="text-sm font-semibold truncate text-white leading-tight">
                {usuario?.nome}
              </p>
              <p className="text-xs text-primary-300 truncate">{usuario?.perfilNome}</p>
            </div>
          </NavLink>

          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2 text-xs text-primary-300 hover:text-white transition-colors px-3 py-1.5 rounded-lg hover:bg-primary-800/60"
          >
            <LogOut size={14} />
            Sair do sistema
          </button>
        </div>
      </aside>
    </>
  )
}
