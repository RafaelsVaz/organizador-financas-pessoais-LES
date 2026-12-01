// Funções do calendário visual (SeletorData). Tudo em português e sem bibliotecas.
import { dataParaISO } from './formatters.js'

export const NOMES_MESES = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
]

// A semana começa no domingo (padrão dos calendários brasileiros)
export const DIAS_DA_SEMANA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb']

// "2026-11-05" -> { ano: 2026, mes: 10, dia: 5 } (mes de 0 a 11) ou null se inválida
export function lerDataISO(iso) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso || '')) return null
  const [ano, mes, dia] = iso.split('-').map(Number)
  const data = new Date(ano, mes - 1, dia)
  if (data.getFullYear() !== ano || data.getMonth() !== mes - 1 || data.getDate() !== dia) return null
  return { ano, mes: mes - 1, dia }
}

// Monta as semanas (listas de 7 dias) que aparecem na tela para o mês informado.
// mes: 0 a 11. Cada dia: { iso, dia, doMes } - "doMes" é falso para os dias
// do mês anterior/seguinte que completam as semanas.
export function montarSemanas(ano, mes) {
  const primeiroDia = new Date(ano, mes, 1)
  const deslocamento = primeiroDia.getDay() // 0 = domingo
  const diasNoMes = new Date(ano, mes + 1, 0).getDate()
  const totalCelulas = Math.ceil((deslocamento + diasNoMes) / 7) * 7

  const semanas = []
  for (let i = 0; i < totalCelulas; i += 1) {
    const data = new Date(ano, mes, 1 - deslocamento + i)
    const celula = { iso: dataParaISO(data), dia: data.getDate(), doMes: data.getMonth() === mes }
    if (i % 7 === 0) semanas.push([])
    semanas[semanas.length - 1].push(celula)
  }
  return semanas
}

// Move o mês exibido (delta = -1 volta, +1 avança), cuidando da virada de ano.
export function deslocarMes({ ano, mes }, delta) {
  const total = ano * 12 + mes + delta
  return { ano: Math.floor(total / 12), mes: ((total % 12) + 12) % 12 }
}

// Lista de anos para o seletor de ano (sempre inclui o ano exibido).
export function listarAnos(anoExibido, anoAtual = new Date().getFullYear()) {
  const menor = Math.min(2000, anoExibido)
  const maior = Math.max(anoAtual + 10, anoExibido)
  const anos = []
  for (let ano = menor; ano <= maior; ano += 1) anos.push(ano)
  return anos
}
