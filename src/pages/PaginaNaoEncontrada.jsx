import { Link } from 'react-router-dom'

// Exibida para qualquer endereço que não exista no sistema.
export default function PaginaNaoEncontrada() {
  return (
    <main className="pagina-nao-encontrada">
      <section className="cartao pagina-nao-encontrada-cartao">
        <span className="pagina-nao-encontrada-codigo">404</span>
        <h1>Página não encontrada</h1>
        <p>O endereço que você acessou não existe neste sistema.</p>
        <Link to="/dashboard" className="botao botao-primario">
          Ir para a Visão geral
        </Link>
      </section>
    </main>
  )
}
