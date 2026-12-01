import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { DIAS_DA_SEMANA, NOMES_MESES, deslocarMes, lerDataISO, listarAnos, montarSemanas } from '../utils/calendario.js'
import { dataHojeISO, formatarData } from '../utils/formatters.js'

const LARGURA_CALENDARIO = 296
const ALTURA_ESTIMADA = 360

// Calendário visual em português: navegação por mês (setas) e por mês/ano (listas).
function Calendario({ valor, limpavel, aoEscolher, aoLimpar }) {
  const hoje = dataHojeISO()
  const base = lerDataISO(valor) || lerDataISO(hoje)
  const [visivel, setVisivel] = useState({ ano: base.ano, mes: base.mes })

  const semanas = montarSemanas(visivel.ano, visivel.mes)
  const anos = listarAnos(visivel.ano)

  return (
    <div className="calendario">
      <div className="calendario-topo">
        <button
          type="button"
          className="calendario-seta"
          aria-label="Mês anterior"
          onClick={() => setVisivel((v) => deslocarMes(v, -1))}
        >
          ‹
        </button>
        <select
          aria-label="Mês"
          value={visivel.mes}
          onChange={(e) => setVisivel((v) => ({ ...v, mes: Number(e.target.value) }))}
        >
          {NOMES_MESES.map((nome, indice) => (
            <option key={nome} value={indice}>
              {nome}
            </option>
          ))}
        </select>
        <select
          aria-label="Ano"
          value={visivel.ano}
          onChange={(e) => setVisivel((v) => ({ ...v, ano: Number(e.target.value) }))}
        >
          {anos.map((ano) => (
            <option key={ano} value={ano}>
              {ano}
            </option>
          ))}
        </select>
        <button
          type="button"
          className="calendario-seta"
          aria-label="Próximo mês"
          onClick={() => setVisivel((v) => deslocarMes(v, 1))}
        >
          ›
        </button>
      </div>

      <table className="calendario-grade">
        <thead>
          <tr>
            {DIAS_DA_SEMANA.map((dia) => (
              <th key={dia} scope="col">
                {dia}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {semanas.map((semana) => (
            <tr key={semana[0].iso}>
              {semana.map((dia) => {
                const data = lerDataISO(dia.iso)
                const classes = [
                  'calendario-dia',
                  dia.doMes ? '' : 'calendario-dia-fora',
                  dia.iso === hoje ? 'calendario-dia-hoje' : '',
                  dia.iso === valor ? 'calendario-dia-selecionado' : ''
                ]
                return (
                  <td key={dia.iso}>
                    <button
                      type="button"
                      className={classes.filter(Boolean).join(' ')}
                      aria-label={`${data.dia} de ${NOMES_MESES[data.mes]} de ${data.ano}`}
                      aria-pressed={dia.iso === valor}
                      onClick={() => aoEscolher(dia.iso)}
                    >
                      {dia.dia}
                    </button>
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>

      <div className="calendario-rodape">
        <button type="button" className="botao-link" onClick={() => aoEscolher(hoje)}>
          Hoje
        </button>
        {limpavel && valor && (
          <button type="button" className="botao-link botao-link-neutro" onClick={aoLimpar}>
            Limpar data
          </button>
        )}
      </div>
    </div>
  )
}

// Campo de data com calendário. "valor" e "aoMudar" usam o formato AAAA-MM-DD;
// na tela a data aparece como dd/mm/aaaa.
export default function SeletorData({ id, valor, aoMudar, limpavel = false, placeholder = 'Selecionar data' }) {
  const [posicao, setPosicao] = useState(null) // null = calendário fechado
  const botaoRef = useRef(null)
  const painelRef = useRef(null)
  const aberto = posicao !== null

  function abrir() {
    const caixa = botaoRef.current.getBoundingClientRect()
    const esquerda = Math.max(8, Math.min(caixa.left, window.innerWidth - LARGURA_CALENDARIO - 8))
    const cabeEmbaixo = caixa.bottom + ALTURA_ESTIMADA + 8 <= window.innerHeight
    const topo = cabeEmbaixo ? caixa.bottom + 6 : Math.max(8, caixa.top - ALTURA_ESTIMADA - 6)
    setPosicao({ topo, esquerda })
  }

  function escolher(iso) {
    aoMudar(iso)
    setPosicao(null)
    botaoRef.current?.focus()
  }

  function limpar() {
    aoMudar('')
    setPosicao(null)
    botaoRef.current?.focus()
  }

  // Fecha ao clicar fora, ao pressionar Esc, ao rolar a página ou ao redimensionar a janela.
  useEffect(() => {
    if (!aberto) return undefined

    function aoClicarFora(evento) {
      const dentro = painelRef.current?.contains(evento.target) || botaoRef.current?.contains(evento.target)
      if (!dentro) setPosicao(null)
    }
    function aoPressionarTecla(evento) {
      if (evento.key !== 'Escape') return
      evento.stopPropagation() // para não fechar também o painel/janela que contém o campo
      setPosicao(null)
      botaoRef.current?.focus()
    }
    function aoRolar(evento) {
      if (!painelRef.current?.contains(evento.target)) setPosicao(null)
    }
    function aoRedimensionar() {
      setPosicao(null)
    }

    document.addEventListener('mousedown', aoClicarFora)
    window.addEventListener('keydown', aoPressionarTecla, true)
    window.addEventListener('scroll', aoRolar, true)
    window.addEventListener('resize', aoRedimensionar)
    return () => {
      document.removeEventListener('mousedown', aoClicarFora)
      window.removeEventListener('keydown', aoPressionarTecla, true)
      window.removeEventListener('scroll', aoRolar, true)
      window.removeEventListener('resize', aoRedimensionar)
    }
  }, [aberto])

  return (
    <>
      <button
        ref={botaoRef}
        id={id}
        type="button"
        className="seletor-data"
        aria-haspopup="dialog"
        aria-expanded={aberto}
        onClick={() => (aberto ? setPosicao(null) : abrir())}
      >
        <span className={valor ? '' : 'seletor-data-vazio'}>{valor ? formatarData(valor) : placeholder}</span>
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <rect x="3" y="5" width="18" height="16" rx="2" />
          <path d="M3 10h18M8 3v4M16 3v4" />
        </svg>
      </button>

      {aberto &&
        createPortal(
          <div
            ref={painelRef}
            className="calendario-popover"
            role="dialog"
            aria-label="Escolher data"
            style={{ top: posicao.topo, left: posicao.esquerda, width: LARGURA_CALENDARIO }}
          >
            <Calendario valor={valor} limpavel={limpavel} aoEscolher={escolher} aoLimpar={limpar} />
          </div>,
          document.body
        )}
    </>
  )
}
