import { formatarMoeda } from '../utils/formatters.js'

// Evolução das receitas e despesas ao longo do tempo (colunas por dia ou por mês),
// feita só com HTML e CSS, sem biblioteca de gráficos.
// "evolucao" vem de agruparEvolucao(): { granularidade, pontos: [{ rotulo, titulo, receitas, despesas }] }
export default function GraficoEvolucao({ evolucao }) {
  const { granularidade, pontos } = evolucao
  const temDados = pontos.some((p) => p.receitas > 0 || p.despesas > 0)

  if (!temDados) {
    return <p className="texto-vazio">Nenhuma movimentação no período para exibir.</p>
  }

  const maximo = Math.max(...pontos.flatMap((p) => [p.receitas, p.despesas]))
  const altura = (valor) => (valor > 0 ? `${Math.max((valor / maximo) * 100, 1.5)}%` : '0%')
  const passoRotulos = Math.ceil(pontos.length / 12) // mostra no máximo ~12 rótulos no eixo

  return (
    <div>
      <ul className="legenda">
        <li>
          <span className="ponto ponto-income" aria-hidden="true" /> Receitas
        </li>
        <li>
          <span className="ponto ponto-expense" aria-hidden="true" /> Despesas
        </li>
        <li className="legenda-agrupamento">Agrupado por {granularidade === 'dia' ? 'dia' : 'mês'}</li>
      </ul>

      <div className="evo" role="img" aria-label={`Gráfico de receitas e despesas por ${granularidade === 'dia' ? 'dia' : 'mês'}`}>
        <div className="evo-eixo" aria-hidden="true">
          <span>{formatarMoeda(maximo)}</span>
          <span>{formatarMoeda(maximo / 2)}</span>
          <span>{formatarMoeda(0)}</span>
        </div>

        <div className="evo-area">
          <div className="evo-linhas" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
          <div className="evo-colunas" style={{ gridTemplateColumns: `repeat(${pontos.length}, minmax(0, 1fr))` }}>
            {pontos.map((ponto, indice) => (
              <div
                key={ponto.chave}
                className="evo-coluna"
                title={`${ponto.titulo}\nReceitas: ${formatarMoeda(ponto.receitas)}\nDespesas: ${formatarMoeda(ponto.despesas)}`}
              >
                <div className="evo-barras">
                  <span className="evo-barra evo-barra-receita" style={{ height: altura(ponto.receitas) }} />
                  <span className="evo-barra evo-barra-despesa" style={{ height: altura(ponto.despesas) }} />
                </div>
                <span className="evo-rotulo">{indice % passoRotulos === 0 ? ponto.rotulo : ''}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
