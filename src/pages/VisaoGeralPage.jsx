import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Alerta from '../components/Alerta.jsx'
import BarrasCategorias from '../components/BarrasCategorias.jsx'
import CartoesResumo from '../components/CartoesResumo.jsx'
import FormularioMovimentacao from '../components/FormularioMovimentacao.jsx'
import GraficoEvolucao from '../components/GraficoEvolucao.jsx'
import SaldoDestaque from '../components/SaldoDestaque.jsx'
import SeletorPeriodo from '../components/SeletorPeriodo.jsx'
import UltimasMovimentacoes from '../components/UltimasMovimentacoes.jsx'
import { useCategorias } from '../hooks/useCategorias.js'
import { useMovimentacoes } from '../hooks/useMovimentacoes.js'
import { agruparDespesasPorCategoria, agruparEvolucao, calcularResumo } from '../utils/calculations.js'
import { descreverPeriodo, obterIntervalo } from '../utils/periodo.js'

const QUANTIDADE_RECENTES = 6

// Rota /dashboard: saldo do período em destaque, receitas e despesas, gráficos e últimas movimentações.
export default function VisaoGeralPage() {
  const [opcaoPeriodo, setOpcaoPeriodo] = useState('mes')
  const [personalizado, setPersonalizado] = useState({ startDate: '', endDate: '' })
  const [formularioAberto, setFormularioAberto] = useState(false)
  const [mensagem, setMensagem] = useState('')

  const intervalo = useMemo(() => obterIntervalo(opcaoPeriodo, personalizado), [opcaoPeriodo, personalizado])
  const intervaloInvalido = Boolean(intervalo.startDate && intervalo.endDate && intervalo.startDate > intervalo.endDate)

  const { movimentacoes, carregando, erro, recarregar } = useMovimentacoes(
    { type: 'all', category: 'all', startDate: intervalo.startDate, endDate: intervalo.endDate },
    !intervaloInvalido
  )
  const { categorias } = useCategorias()

  // Todos os números abaixo usam as MESMAS movimentações (as do período selecionado).
  const resumo = useMemo(() => calcularResumo(movimentacoes), [movimentacoes])
  const despesasPorCategoria = useMemo(() => agruparDespesasPorCategoria(movimentacoes), [movimentacoes])
  const evolucao = useMemo(
    () => agruparEvolucao(movimentacoes, intervalo.startDate, intervalo.endDate),
    [movimentacoes, intervalo]
  )
  const descricaoPeriodo = descreverPeriodo(opcaoPeriodo, intervalo)

  function aoSalvar(texto) {
    setFormularioAberto(false)
    setMensagem(texto)
    recarregar() // recalcula saldo, gráficos e lista com os dados atualizados
  }

  return (
    <>
      <div className="pagina-topo">
        <div>
          <h2 className="pagina-titulo">Resumo financeiro</h2>
          <p className="pagina-subtitulo">
            Período considerado: <strong>{descricaoPeriodo}</strong>
          </p>
        </div>
        <div className="pagina-acoes">
          <SeletorPeriodo
            opcao={opcaoPeriodo}
            aoMudarOpcao={setOpcaoPeriodo}
            personalizado={personalizado}
            aoMudarPersonalizado={setPersonalizado}
          />
          <button type="button" className="botao botao-primario" onClick={() => setFormularioAberto(true)}>
            + Nova movimentação
          </button>
        </div>
      </div>

      {mensagem && (
        <Alerta tipo="sucesso" onFechar={() => setMensagem('')} fecharEm={5000}>
          {mensagem}
        </Alerta>
      )}
      {intervaloInvalido && <Alerta tipo="aviso">A data inicial não pode ser posterior à data final.</Alerta>}
      {erro && <Alerta tipo="erro">{erro}</Alerta>}

      <div className="indicadores">
        <SaldoDestaque
          saldo={resumo.saldo}
          quantidade={movimentacoes.length}
          descricaoPeriodo={descricaoPeriodo}
          carregando={carregando}
        />
        <CartoesResumo resumo={resumo} carregando={carregando} />
      </div>

      <div className="grade-graficos">
        <section className="cartao">
          <h3 className="cartao-titulo">Evolução no período</h3>
          {carregando ? <p className="texto-vazio">Carregando...</p> : <GraficoEvolucao evolucao={evolucao} />}
        </section>

        <section className="cartao">
          <h3 className="cartao-titulo">Despesas por categoria</h3>
          {carregando ? (
            <p className="texto-vazio">Carregando...</p>
          ) : (
            <BarrasCategorias categorias={despesasPorCategoria} />
          )}
        </section>
      </div>

      <section className="cartao cartao-tabela">
        <div className="cartao-cabecalho">
          <h3 className="cartao-titulo">Últimas movimentações</h3>
          <Link to="/movimentacoes" className="botao-link">
            Ver todas as movimentações
          </Link>
        </div>
        {carregando ? (
          <p className="texto-vazio texto-vazio-interno">Carregando...</p>
        ) : (
          <UltimasMovimentacoes
            movimentacoes={movimentacoes.slice(0, QUANTIDADE_RECENTES)}
            aoCadastrar={() => setFormularioAberto(true)}
          />
        )}
      </section>

      {formularioAberto && (
        <FormularioMovimentacao
          movimentacao={null}
          categorias={categorias}
          aoSalvar={aoSalvar}
          aoCancelar={() => setFormularioAberto(false)}
        />
      )}
    </>
  )
}
