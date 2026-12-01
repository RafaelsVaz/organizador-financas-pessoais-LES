import { TIPO_RECEITA } from '../utils/constants.js'
import { formatarData, formatarValorMovimentacao } from '../utils/formatters.js'

// Tabela compacta com as movimentações mais recentes do período.
export default function UltimasMovimentacoes({ movimentacoes, aoCadastrar }) {
  if (movimentacoes.length === 0) {
    return (
      <div className="estado-vazio estado-vazio-pequeno">
        <p>Nenhuma movimentação no período.</p>
        <button type="button" className="botao botao-primario" onClick={aoCadastrar}>
          Cadastrar movimentação
        </button>
      </div>
    )
  }

  return (
    <div className="tabela-rolagem">
      <table className="tabela tabela-compacta">
        <thead>
          <tr>
            <th>Data</th>
            <th>Descrição</th>
            <th>Categoria</th>
            <th className="alinhar-direita">Valor</th>
          </tr>
        </thead>
        <tbody>
          {movimentacoes.map((item) => {
            const receita = item.type === TIPO_RECEITA
            return (
              <tr key={item.id}>
                <td className="celula-data">{formatarData(item.transaction_date)}</td>
                <td className="celula-descricao">{item.description}</td>
                <td>{item.categoria?.name ?? 'Sem categoria'}</td>
                <td className={`alinhar-direita valor ${receita ? 'valor-receita' : 'valor-despesa'}`}>
                  {formatarValorMovimentacao(item)}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
