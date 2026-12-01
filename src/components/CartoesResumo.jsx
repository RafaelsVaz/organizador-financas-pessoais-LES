import { formatarMoeda } from '../utils/formatters.js'

// Indicadores SECUNDÁRIOS: receitas e despesas do mesmo período do saldo.
// Devolve dois cartões; a grade que os organiza fica na página.
export default function CartoesResumo({ resumo, carregando }) {
  const valor = (numero) => (carregando ? '...' : formatarMoeda(numero))

  return (
    <>
      <article className="cartao indicador">
        <span className="indicador-titulo">
          <span className="ponto ponto-income" aria-hidden="true" />
          Receitas do período
        </span>
        <strong className="indicador-valor valor-receita">{valor(resumo.receitas)}</strong>
      </article>

      <article className="cartao indicador">
        <span className="indicador-titulo">
          <span className="ponto ponto-expense" aria-hidden="true" />
          Despesas do período
        </span>
        <strong className="indicador-valor valor-despesa">{valor(resumo.despesas)}</strong>
      </article>
    </>
  )
}
