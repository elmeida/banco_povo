import { createContext, useContext, useState, useEffect } from 'react'
import api from '../utils/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [token, setToken]     = useState(() => localStorage.getItem('bp_token'))
  const [usuario, setUsuario] = useState(() => {
    try { return JSON.parse(localStorage.getItem('bp_usuario')) } catch { return null }
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (token) {
      api.get('/auth/me')
        .then(r => {
          const u = { ...r.data, perfil: r.data.perfil?.codigo, perfilNome: r.data.perfil?.nome }
          setUsuario(u)
          localStorage.setItem('bp_usuario', JSON.stringify(u))
        })
        .catch(() => logout())
        .finally(() => setLoading(false))
    } else {
      setLoading(false)
    }
  }, [])

  function login(tkn, usr) {
    setToken(tkn)
    setUsuario(usr)
    localStorage.setItem('bp_token', tkn)
    localStorage.setItem('bp_usuario', JSON.stringify(usr))
  }

  function logout() {
    setToken(null)
    setUsuario(null)
    localStorage.removeItem('bp_token')
    localStorage.removeItem('bp_usuario')
  }

  return (
    <AuthContext.Provider value={{ token, usuario, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() { return useContext(AuthContext) }
