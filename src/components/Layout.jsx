import { useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext.jsx'
import { sair } from '../services/authService.js'

function Icone({ children }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  )
}

const ITENS_MENU = [
  {
    rota: '/dashboard',
    rotulo: 'Visão geral',
    icone: (
      <Icone>
        <rect x="3" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" />
        <rect x="14" y="14" width="7" height="7" rx="1.5" />
      </Icone>
    )
  },
  {
    rota: '/movimentacoes',
    rotulo: 'Movimentações',
    icone: (
      <Icone>
        <path d="M8 6h13M8 12h13M8 18h13" />
        <circle cx="3.5" cy="6" r="1" />
        <circle cx="3.5" cy="12" r="1" />
        <circle cx="3.5" cy="18" r="1" />
      </Icone>
    )
  },
  {
    rota: '/categorias',
    rotulo: 'Categorias',
    icone: (
      <Icone>
        <path d="M3 12.5V4a1 1 0 0 1 1-1h8.5a1 1 0 0 1 .7.3l7.5 7.5a1 1 0 0 1 0 1.4l-8.5 8.5a1 1 0 0 1-1.4 0l-7.5-7.5a1 1 0 0 1-.3-.7Z" />
        <circle cx="8" cy="8" r="1.4" />
      </Icone>
    )
  }
]

// Estrutura das telas internas: menu lateral + barra superior + conteúdo da rota atual (<Outlet />).
export default function Layout() {
  const { usuario } = useAuth()
  const navegar = useNavigate()
  const { pathname } = useLocation()
  const [saindo, setSaindo] = useState(false)
  const [erroSair, setErroSair] = useState('')

  async function aoSair() {
    setSaindo(true)
    setErroSair('')
    try {
      await sair()
      navegar('/login', { replace: true })
    } catch (e) {
      setErroSair(e.message)
      setSaindo(false)
    }
  }

  const titulo = ITENS_MENU.find((item) => pathname.startsWith(item.rota))?.rotulo

  return (
    <div className="app">
      <aside className="menu-lateral">
        <div className="marca">
          <span className="marca-icone" aria-hidden="true">R$</span>
          <span className="marca-nome">Organizador de Finanças Pessoais</span>
        </div>

        <nav aria-label="Menu principal">
          <ul className="menu-lista">
            {ITENS_MENU.map((item) => (
              <li key={item.rota}>
                <NavLink to={item.rota} className={({ isActive }) => `menu-item ${isActive ? 'ativo' : ''}`}>
                  {item.icone}
                  <span>{item.rotulo}</span>
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </aside>

      <div className="principal">
        <header className="cabecalho">
          <h1 className="cabecalho-titulo">{titulo}</h1>
          <div className="cabecalho-conta">
            {erroSair && <span className="cabecalho-erro">{erroSair}</span>}
            <span className="conta-email">{usuario.email}</span>
            <button type="button" className="botao botao-secundario botao-pequeno" onClick={aoSair} disabled={saindo}>
              {saindo ? 'Saindo...' : 'Sair'}
            </button>
          </div>
        </header>

        <main className="conteudo">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
