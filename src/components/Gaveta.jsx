import { useEffect } from 'react'

// Painel lateral (drawer) que desliza pela direita. Usado no formulário de movimentação.
// Os filhos devem ocupar o resto do painel (ver classes gaveta-formulario / gaveta-corpo / gaveta-rodape).
export default function Gaveta({ titulo, subtitulo, aoFechar, bloqueado = false, children }) {
  useEffect(() => {
    function aoPressionarTecla(evento) {
      if (evento.key === 'Escape' && !bloqueado) aoFechar()
    }
    const overflowAnterior = document.body.style.overflow
    document.body.style.overflow = 'hidden' // trava a rolagem da página por trás
    document.addEventListener('keydown', aoPressionarTecla)
    return () => {
      document.body.style.overflow = overflowAnterior
      document.removeEventListener('keydown', aoPressionarTecla)
    }
  }, [aoFechar, bloqueado])

  function aoClicarNoFundo(evento) {
    if (evento.target === evento.currentTarget && !bloqueado) aoFechar()
  }

  return (
    <div className="gaveta-fundo" onMouseDown={aoClicarNoFundo}>
      <aside className="gaveta" role="dialog" aria-modal="true" aria-label={titulo}>
        <header className="gaveta-topo">
          <div>
            <h2>{titulo}</h2>
            {subtitulo && <p>{subtitulo}</p>}
          </div>
          <button type="button" className="botao-icone" onClick={aoFechar} disabled={bloqueado} aria-label="Fechar">
            ×
          </button>
        </header>
        {children}
      </aside>
    </div>
  )
}
