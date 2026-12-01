import Campo from './Campo.jsx'
import SeletorData from './SeletorData.jsx'
import { ROTULO_TIPO_PLURAL, TIPO_DESPESA, TIPO_RECEITA } from '../utils/constants.js'

// Filtros combináveis: tipo, categoria e período (data inicial e final).
export default function FiltrosMovimentacoes({ filtros, categorias, aoAlterar, aoLimpar, temFiltros }) {
  function alterar(nome, valor) {
    aoAlterar({ ...filtros, [nome]: valor })
  }

  function alterarTipo(tipo) {
    // Se a categoria filtrada é do outro tipo, ela deixa de valer.
    const categoriaAtual = categorias.find((c) => c.id === filtros.category)
    const manter = !categoriaAtual || tipo === 'all' || categoriaAtual.type === tipo
    aoAlterar({ ...filtros, type: tipo, category: manter ? filtros.category : 'all' })
  }

  const tiposVisiveis = filtros.type === 'all' ? [TIPO_RECEITA, TIPO_DESPESA] : [filtros.type]

  return (
    <section className="cartao filtros" aria-label="Filtros">
      <Campo id="filtro-tipo" rotulo="Tipo">
        <select id="filtro-tipo" value={filtros.type} onChange={(e) => alterarTipo(e.target.value)}>
          <option value="all">Todas</option>
          <option value={TIPO_RECEITA}>Receitas</option>
          <option value={TIPO_DESPESA}>Despesas</option>
        </select>
      </Campo>

      <Campo id="filtro-categoria" rotulo="Categoria">
        <select id="filtro-categoria" value={filtros.category} onChange={(e) => alterar('category', e.target.value)}>
          <option value="all">Todas as categorias</option>
          {tiposVisiveis.map((tipo) => {
            const doTipo = categorias.filter((c) => c.type === tipo)
            if (doTipo.length === 0) return null
            const opcoes = doTipo.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))
            // Com os dois tipos na lista, agrupa para diferenciar (ex.: "Outros" existe nos dois)
            return filtros.type === 'all' ? (
              <optgroup key={tipo} label={ROTULO_TIPO_PLURAL[tipo]}>
                {opcoes}
              </optgroup>
            ) : (
              opcoes
            )
          })}
        </select>
      </Campo>

      <Campo id="filtro-inicio" rotulo="Data inicial">
        <SeletorData
          id="filtro-inicio"
          valor={filtros.startDate}
          aoMudar={(iso) => alterar('startDate', iso)}
          limpavel
          placeholder="Qualquer data"
        />
      </Campo>

      <Campo id="filtro-fim" rotulo="Data final">
        <SeletorData
          id="filtro-fim"
          valor={filtros.endDate}
          aoMudar={(iso) => alterar('endDate', iso)}
          limpavel
          placeholder="Qualquer data"
        />
      </Campo>

      <div className="filtros-acao">
        <button type="button" className="botao botao-secundario" onClick={aoLimpar} disabled={!temFiltros}>
          Limpar filtros
        </button>
      </div>
    </section>
  )
}
