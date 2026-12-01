import { createContext, useContext, useEffect, useState } from 'react'
import { obterSessao, observarSessao } from '../services/authService.js'

const AuthContext = createContext({ usuario: null, carregando: true })

// Mantém o usuário logado para TODO o sistema (as rotas protegidas, o login e o menu leem daqui).
// A sessão é restaurada ao atualizar a página (F5).
export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null)
  const [carregando, setCarregando] = useState(true)

  useEffect(() => {
    let ativo = true

    obterSessao()
      .then((sessao) => {
        if (ativo) setUsuario(sessao?.user ?? null)
      })
      .catch(() => {
        if (ativo) setUsuario(null)
      })
      .finally(() => {
        if (ativo) setCarregando(false)
      })

    const cancelar = observarSessao((sessao) => {
      if (ativo) setUsuario(sessao?.user ?? null)
    })

    return () => {
      ativo = false
      cancelar()
    }
  }, [])

  return <AuthContext.Provider value={{ usuario, carregando }}>{children}</AuthContext.Provider>
}

export function useAuth() {
  return useContext(AuthContext)
}
