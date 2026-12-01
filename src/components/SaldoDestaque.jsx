import { formatarMoeda } from '../utils/formatters.js'

// Indicador PRINCIPAL da Visão geral: saldo do período (receitas - despesas).
export default function SaldoDestaque({ saldo, quantidade, descricaoPeriodo, carregando }) {
  let situacao = null
  if (!carregando && quantidade > 0) {
    if (saldo > 0) situacao = { classe: 'positivo', texto: 'Saldo positivo' }
    else if (saldo < 0) situacao = { classe: 'negativo', texto: 'Saldo negativo' }
    else situacao = { classe: 'neutro', texto: 'Saldo zerado' }
  }

  return (
    <article className="saldo-destaque" aria-label="Saldo do período">
      <div className="saldo-linha-topo">
        <span className="saldo-rotulo">Saldo do período</span>
        {situacao && <span className={`saldo-situacao saldo-situacao-${situacao.classe}`}>{situacao.texto}</span>}
      </div>
      <strong className="saldo-valor">{carregando ? '...' : formatarMoeda(saldo)}</strong>
      <p className="saldo-explicacao">Receitas menos despesas · {descricaoPeriodo}</p>
      <p className="saldo-nota">
        {carregando
          ? 'Carregando...'
          : `${quantidade} ${quantidade === 1 ? 'movimentação' : 'movimentações'} no período. Não é o saldo da sua conta bancária.`}
      </p>
    </article>
  )
}
