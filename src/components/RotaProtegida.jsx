import { Navigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext.jsx'
import Layout from './Layout.jsx'

// Guarda das telas internas: sem login, vai para /login; com login, mostra o Layout
// (menu + conteúdo da rota). Enquanto a sessão é verificada (ex.: após F5), espera
// em vez de redirecionar, para não "expulsar" quem já está logado.
export default function RotaProtegida() {
  const { usuario, carregando } = useAuth()

  if (carregando) return <div className="tela-carregando">Carregando...</div>
  if (!usuario) return <Navigate to="/login" replace />

  return <Layout />
}
