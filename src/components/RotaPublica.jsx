import { Navigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext.jsx'

// Guarda da tela de login: quem já está logado é enviado para /dashboard.
export default function RotaPublica({ children }) {
  const { usuario, carregando } = useAuth()

  if (carregando) return <div className="tela-carregando">Carregando...</div>
  if (usuario) return <Navigate to="/dashboard" replace />

  return children
}
