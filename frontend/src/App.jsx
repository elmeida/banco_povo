import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './hooks/useAuth'
import { ToastProvider } from './components/Toast'
import Layout from './components/Layout'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import NovoContrato from './pages/NovoContrato'
import ListaContratos from './pages/ListaContratos'
import Usuarios from './pages/Usuarios'
import DetalheContrato from './pages/DetalheContrato'
import Configuracoes from './pages/Configuracoes'
import Perfil from './pages/Perfil'

function PrivateRoute({ children }) {
  const { token, loading } = useAuth()
  if (loading) return (
    <div className="flex h-screen items-center justify-center text-slate-400 text-sm">
      Carregando...
    </div>
  )
  return token ? children : <Navigate to="/login" replace />
}

function AdminRoute({ children }) {
  const { usuario } = useAuth()
  if (usuario?.perfil !== 'admin') return <Navigate to="/" replace />
  return children
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/" element={<PrivateRoute><Layout /></PrivateRoute>}>
              <Route index element={<Navigate to="/dashboard" replace />} />
              <Route path="dashboard"       element={<Dashboard />} />
              <Route path="contratos"       element={<ListaContratos />} />
              <Route path="contratos/novo"  element={<NovoContrato />} />
              <Route path="contratos/:id"   element={<DetalheContrato />} />
              <Route path="perfil"          element={<Perfil />} />
              <Route path="usuarios"        element={<AdminRoute><Usuarios /></AdminRoute>} />
              <Route path="configuracoes"   element={<AdminRoute><Configuracoes /></AdminRoute>} />
            </Route>
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  )
}
