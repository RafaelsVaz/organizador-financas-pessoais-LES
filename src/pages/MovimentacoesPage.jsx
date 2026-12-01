import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import Alerta from '../components/Alerta.jsx'
import DialogoConfirmacao from '../components/DialogoConfirmacao.jsx'
import FiltrosMovimentacoes from '../components/FiltrosMovimentacoes.jsx'
import FormularioMovimentacao from '../components/FormularioMovimentacao.jsx'
import TabelaMovimentacoes from '../components/TabelaMovimentacoes.jsx'
import { useCategorias } from '../hooks/useCategorias.js'
import { useMovimentacoes } from '../hooks/useMovimentacoes.js'
import { excluirMovimentacao } from '../services/transactionService.js'
import { TIPO_DESPESA, TIPO_RECEITA } from '../utils/constants.js'
import { formatarData, formatarValorMovimentacao } from '../utils/formatters.js'

const FILTROS_INICIAIS = { type: 'all', category: 'all', startDate: '', endDate: '' }
const REGEX_DATA = /^\d{4}-\d{2}-\d{2}$/
const REGEX_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// Os filtros ficam na URL (?tipo=...&categoria=...&de=...&ate=...). Assim eles sobrevivem ao F5,
// funcionam com voltar/avançar e a tela Categorias pode linkar direto para uma categoria.
function lerFiltros(parametros) {
  const tipo = parametros.get('tipo')
  const categoria = parametros.get('categoria')
  const de = parametros.get('de')
  const ate = parametros.get('ate')
  return {
    type: tipo === TIPO_RECEITA || tipo === TIPO_DESPESA ? tipo : 'all',
    category: categoria && REGEX_ID.test(categoria) ? categoria : 'all',
    startDate: de && REGEX_DATA.test(de) ? de : '',
    endDate: ate && REGEX_DATA.test(ate) ? ate : ''
  }
}

function filtrosParaParametros(filtros) {
  const parametros = new URLSearchParams()
  if (filtros.type !== 'all') parametros.set('tipo', filtros.type)
  if (filtros.category !== 'all') parametros.set('categoria', filtros.category)
  if (filtros.startDate) parametros.set('de', filtros.startDate)
  if (filtros.endDate) parametros.set('ate', filtros.endDate)
  return parametros
}

// Rota /movimentacoes: histórico com filtros, cadastro, edição e exclusão.
export default function MovimentacoesPage() {
  const [parametros, setParametros] = useSearchParams()
  const filtros = useMemo(() => lerFiltros(parametros), [parametros])

  const [formulario, setFormulario] = useState(null) // { movimentacao } (null = nova)
  const [paraExcluir, setParaExcluir] = useState(null)
  const [excluindo, setExcluindo] = useState(false)
  const [erroExclusao, setErroExclusao] = useState('')
  const [mensagem, setMensagem] = useState('')

  const temFiltros =
    filtros.type !== 'all' || filtros.category !== 'all' || Boolean(filtros.startDate) || Boolean(filtros.endDate)
  const intervaloInvalido = Boolean(filtros.startDate && filtros.endDate && filtros.startDate > filtros.endDate)

  const { movimentacoes, carregando, erro, recarregar } = useMovimentacoes(filtros, !intervaloInvalido)
  const { categorias, erro: erroCategorias } = useCategorias()

  function alterarFiltros(novos) {
    setParametros(filtrosParaParametros(novos), { replace: true })
  }

  function limparFiltros() {
    setParametros(new URLSearchParams(), { replace: true })
  }

  function aoSalvar(texto) {
    setFormulario(null)
    setMensagem(texto)
    recarregar()
  }

  function cancelarExclusao() {
    setParaExcluir(null)
    setErroExclusao('')
  }

  async function confirmarExclusao() {
    setExcluindo(true)
    setErroExclusao('')
    try {
      await excluirMovimentacao(paraExcluir.id)
      setParaExcluir(null)
      setMensagem('Movimentação excluída com sucesso.')
      recarregar()
    } catch (e) {
      setErroExclusao(e.message)
    } finally {
      setExcluindo(false)
    }
  }

  function renderizarLista() {
    if (intervaloInvalido) return null
    if (erro) return <Alerta tipo="erro">{erro}</Alerta>
    if (carregando) return <div className="estado-vazio">Carregando movimentações...</div>

    if (movimentacoes.length === 0) {
      return temFiltros ? (
        <div className="estado-vazio">
          <h3>Nenhum registro encontrado</h3>
          <p>Nenhuma movimentação corresponde aos filtros selecionados.</p>
          <button type="button" className="botao botao-secundario" onClick={limparFiltros}>
            Limpar filtros
          </button>
        </div>
      ) : (
        <div className="estado-vazio">
          <h3>Nenhuma movimentação cadastrada</h3>
          <p>Cadastre sua primeira receita ou despesa para começar a acompanhar suas finanças.</p>
          <button type="button" className="botao botao-primario" onClick={() => setFormulario({ movimentacao: null })}>
            + Nova movimentação
          </button>
        </div>
      )
    }

    return (
      <TabelaMovimentacoes
        movimentacoes={movimentacoes}
        aoEditar={(item) => setFormulario({ movimentacao: item })}
        aoExcluir={(item) => setParaExcluir(item)}
      />
    )
  }

  return (
    <>
      <div className="pagina-topo">
        <div>
          <h2 className="pagina-titulo">Histórico de movimentações</h2>
          <p className="pagina-subtitulo">Consulte, edite e exclua suas receitas e despesas.</p>
        </div>
        <div className="pagina-acoes">
          <button type="button" className="botao botao-primario" onClick={() => setFormulario({ movimentacao: null })}>
            + Nova movimentação
          </button>
        </div>
      </div>

      {mensagem && (
        <Alerta tipo="sucesso" onFechar={() => setMensagem('')} fecharEm={5000}>
          {mensagem}
        </Alerta>
      )}
      {erroCategorias && <Alerta tipo="erro">{erroCategorias}</Alerta>}

      <FiltrosMovimentacoes
        filtros={filtros}
        categorias={categorias}
        aoAlterar={alterarFiltros}
        aoLimpar={limparFiltros}
        temFiltros={temFiltros}
      />

      {intervaloInvalido && <Alerta tipo="aviso">A data inicial não pode ser posterior à data final.</Alerta>}

      <section className="cartao cartao-tabela">
        <div className="cartao-cabecalho">
          <h3 className="cartao-titulo">
            Movimentações
            {!carregando && !erro && !intervaloInvalido && (
              <span className="contador">
                {movimentacoes.length} {movimentacoes.length === 1 ? 'registro' : 'registros'}
              </span>
            )}
          </h3>
          {temFiltros && <span className="selo selo-filtro">Filtros ativos</span>}
        </div>
        {renderizarLista()}
      </section>

      {formulario && (
        <FormularioMovimentacao
          movimentacao={formulario.movimentacao}
          categorias={categorias}
          aoSalvar={aoSalvar}
          aoCancelar={() => setFormulario(null)}
        />
      )}

      {paraExcluir && (
        <DialogoConfirmacao
          titulo="Excluir movimentação"
          processando={excluindo}
          erro={erroExclusao}
          aoConfirmar={confirmarExclusao}
          aoCancelar={cancelarExclusao}
        >
          <p className="texto-confirmacao">
            Tem certeza de que deseja excluir esta movimentação? Esta ação não pode ser desfeita.
          </p>
          <div className="resumo-exclusao">
            <strong>{paraExcluir.description}</strong>
            <span>
              {formatarData(paraExcluir.transaction_date)} · {paraExcluir.categoria?.name ?? 'Sem categoria'} ·{' '}
              {formatarValorMovimentacao(paraExcluir)}
            </span>
          </div>
        </DialogoConfirmacao>
      )}
    </>
  )
}
