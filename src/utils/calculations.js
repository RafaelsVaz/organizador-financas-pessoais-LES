import { TIPO_RECEITA, TIPO_DESPESA } from './constants.js'

// Os cálculos são feitos em centavos (números inteiros) para evitar
// erros de arredondamento do JavaScript (ex.: 0.1 + 0.2).
function emCentavos(valor) {
  return Math.round(Number(valor) * 100)
}

// Saldo do PERÍODO = receitas do período - despesas do período.
// Atenção: não é o saldo bancário; só soma as movimentações registradas no sistema.
export function calcularResumo(movimentacoes) {
  let receitas = 0
  let despesas = 0

  for (const item of movimentacoes) {
    if (item.type === TIPO_RECEITA) receitas += emCentavos(item.amount)
    if (item.type === TIPO_DESPESA) despesas += emCentavos(item.amount)
  }

  return {
    receitas: receitas / 100,
    despesas: despesas / 100,
    saldo: (receitas - despesas) / 100
  }
}

// Soma das despesas por categoria, da maior para a menor.
// Cada item: { id, categoria (nome), total, percentual } (percentual sobre o total de despesas).
export function agruparDespesasPorCategoria(movimentacoes) {
  const porCategoria = new Map()
  let totalGeral = 0

  for (const item of movimentacoes) {
    if (item.type !== TIPO_DESPESA) continue
    const centavos = emCentavos(item.amount)
    const nome = item.categoria?.name ?? 'Sem categoria'
    const atual = porCategoria.get(item.category_id) ?? { nome, centavos: 0 }
    atual.centavos += centavos
    porCategoria.set(item.category_id, atual)
    totalGeral += centavos
  }

  return [...porCategoria.entries()]
    .map(([id, { nome, centavos }]) => ({
      id,
      categoria: nome,
      total: centavos / 100,
      percentual: totalGeral > 0 ? (centavos / totalGeral) * 100 : 0
    }))
    .sort((a, b) => b.total - a.total)
}

// ---------- Evolução ao longo do tempo (gráfico da Visão geral) ----------

const MESES_ABREVIADOS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
const MESES_COMPLETOS = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'
]
const LIMITE_DIAS_AGRUPAMENTO_DIARIO = 62

// "2026-11-05" -> Date em UTC (UTC evita problemas de horário de verão)
function isoParaUTC(iso) {
  const [ano, mes, dia] = iso.split('-').map(Number)
  return new Date(Date.UTC(ano, mes - 1, dia))
}

function utcParaISO(data) {
  const mm = String(data.getUTCMonth() + 1).padStart(2, '0')
  const dd = String(data.getUTCDate()).padStart(2, '0')
  return `${data.getUTCFullYear()}-${mm}-${dd}`
}

// Agrupa as movimentações em "pontos" para o gráfico de evolução.
// - Período de até 62 dias: um ponto por DIA.
// - Período maior: um ponto por MÊS.
// inicio/fim: "AAAA-MM-DD" ou "" (vazio = usa a menor/maior data das movimentações).
// Retorna { granularidade: 'dia' | 'mes', pontos: [{ chave, rotulo, titulo, receitas, despesas }] }.
// Os dias/meses sem movimentação aparecem com zero, para o eixo do tempo ficar correto.
export function agruparEvolucao(movimentacoes, inicio = '', fim = '') {
  if (movimentacoes.length === 0 && (!inicio || !fim)) {
    return { granularidade: 'dia', pontos: [] }
  }

  const datas = movimentacoes.map((m) => m.transaction_date).sort()
  const primeiro = inicio || datas[0]
  const ultimo = fim || datas[datas.length - 1]
  if (!primeiro || !ultimo || primeiro > ultimo) return { granularidade: 'dia', pontos: [] }

  const diasNoPeriodo = Math.round((isoParaUTC(ultimo) - isoParaUTC(primeiro)) / 86400000) + 1
  const granularidade = diasNoPeriodo <= LIMITE_DIAS_AGRUPAMENTO_DIARIO ? 'dia' : 'mes'

  // 1) cria todos os pontos do período, com zero
  const pontos = []
  const indice = new Map()

  if (granularidade === 'dia') {
    const atual = isoParaUTC(primeiro)
    const limite = isoParaUTC(ultimo)
    while (atual <= limite) {
      const chave = utcParaISO(atual)
      const [ano, mes, dia] = chave.split('-')
      indice.set(chave, pontos.length)
      pontos.push({ chave, rotulo: String(Number(dia)), titulo: `${dia}/${mes}/${ano}`, receitas: 0, despesas: 0 })
      atual.setUTCDate(atual.getUTCDate() + 1)
    }
  } else {
    let [ano, mes] = primeiro.split('-').map(Number)
    const [anoFinal, mesFinal] = ultimo.split('-').map(Number)
    while (ano < anoFinal || (ano === anoFinal && mes <= mesFinal)) {
      const chave = `${ano}-${String(mes).padStart(2, '0')}`
      indice.set(chave, pontos.length)
      pontos.push({
        chave,
        rotulo: `${MESES_ABREVIADOS[mes - 1]}/${String(ano).slice(2)}`,
        titulo: `${MESES_COMPLETOS[mes - 1]} de ${ano}`,
        receitas: 0,
        despesas: 0
      })
      mes += 1
      if (mes > 12) {
        mes = 1
        ano += 1
      }
    }
  }

  // 2) soma as movimentações em centavos
  const somas = pontos.map(() => ({ receitas: 0, despesas: 0 }))
  for (const item of movimentacoes) {
    const chave = granularidade === 'dia' ? item.transaction_date : item.transaction_date.slice(0, 7)
    const posicao = indice.get(chave)
    if (posicao === undefined) continue
    if (item.type === TIPO_RECEITA) somas[posicao].receitas += emCentavos(item.amount)
    if (item.type === TIPO_DESPESA) somas[posicao].despesas += emCentavos(item.amount)
  }

  pontos.forEach((ponto, i) => {
    ponto.receitas = somas[i].receitas / 100
    ponto.despesas = somas[i].despesas / 100
  })

  return { granularidade, pontos }
}
