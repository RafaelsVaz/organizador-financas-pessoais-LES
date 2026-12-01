import { Navigate, Route, Routes } from 'react-router-dom'
import ConfigSupabaseAviso from './components/ConfigSupabaseAviso.jsx'
import RotaProtegida from './components/RotaProtegida.jsx'
import RotaPublica from './components/RotaPublica.jsx'
import { AuthProvider } from './contexts/AuthContext.jsx'
import CategoriasPage from './pages/CategoriasPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import MovimentacoesPage from './pages/MovimentacoesPage.jsx'
import PaginaNaoEncontrada from './pages/PaginaNaoEncontrada.jsx'
import VisaoGeralPage from './pages/VisaoGeralPage.jsx'
import { supabaseConfigurado } from './services/supabaseClient.js'

export default function App() {
  // Sem credenciais no .env: explica o que fazer (não simula conexão)
  if (!supabaseConfigurado) return <ConfigSupabaseAviso />

  return (
    <AuthProvider>
      <Routes>
        {/* Tela pública */}
        <Route
          path="/login"
          element={
            <RotaPublica>
              <LoginPage />
            </RotaPublica>
          }
        />

        {/* Telas protegidas: sem login, redireciona para /login */}
        <Route element={<RotaProtegida />}>
          <Route path="/dashboard" element={<VisaoGeralPage />} />
          <Route path="/movimentacoes" element={<MovimentacoesPage />} />
          <Route path="/categorias" element={<CategoriasPage />} />
        </Route>

        {/* "/" leva ao dashboard (e, sem login, dali ao /login) */}
        <Route path="/" element={<Navigate to="/dashboard" replace />} />

        {/* Qualquer outro endereço */}
        <Route path="*" element={<PaginaNaoEncontrada />} />
      </Routes>
    </AuthProvider>
  )
}
