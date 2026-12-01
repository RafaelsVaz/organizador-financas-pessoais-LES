import { ROTULO_TIPO, TAMANHO_MAXIMO_NOME_CATEGORIA, TIPO_RECEITA, TIPO_DESPESA } from './constants.js'
import { converterValor } from './formatters.js'

const VALOR_MAXIMO = 1000000000 // 1 bilhão (limite de segurança do campo numérico)

function dataValida(dataISO) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dataISO)) return false
  const [ano, mes, dia] = dataISO.split('-').map(Number)
  if (ano < 1900 || ano > 2100) return false
  const data = new Date(ano, mes - 1, dia)
  return (
    data.getFullYear() === ano &&
    data.getMonth() === mes - 1 &&
    data.getDate() === dia
  )
}

// Valida os campos do formulário de movimentação.
// campos: { description, amount, transaction_date, type, category_id } (tudo texto)
// categorias: lista de categorias do usuário ({ id, name, type })
// Saída: { valido, erros, dados } - "dados" já vem pronto para ser enviado ao banco.
export function validarMovimentacao(campos, categorias = []) {
  const erros = {}

  const descricao = (campos.description || '').trim()
  if (!descricao) {
    erros.description = 'Informe a descrição.'
  } else if (descricao.length > 120) {
    erros.description = 'A descrição deve ter no máximo 120 caracteres.'
  }

  const textoValor = String(campos.amount ?? '').trim()
  const valor = converterValor(textoValor)
  if (!textoValor) {
    erros.amount = 'Informe o valor.'
  } else if (Number.isNaN(valor)) {
    erros.amount = 'Informe um valor numérico válido, com até duas casas decimais. Ex.: 1250,50.'
  } else if (valor <= 0) {
    erros.amount = 'O valor deve ser maior que zero.'
  } else if (valor >= VALOR_MAXIMO) {
    erros.amount = 'O valor informado é muito alto.'
  }

  if (!campos.transaction_date) {
    erros.transaction_date = 'Informe a data.'
  } else if (!dataValida(campos.transaction_date)) {
    erros.transaction_date = 'Informe uma data válida.'
  }

  const tipoValido = campos.type === TIPO_RECEITA || campos.type === TIPO_DESPESA
  if (!tipoValido) {
    erros.type = 'Selecione o tipo: receita ou despesa.'
  }

  // Regra de negócio: categoria de receita só em receita; categoria de despesa só em despesa.
  const categoria = categorias.find((c) => c.id === campos.category_id)
  if (!campos.category_id) {
    erros.category_id = 'Selecione a categoria.'
  } else if (!categoria) {
    erros.category_id = 'Selecione uma categoria da lista.'
  } else if (tipoValido && categoria.type !== campos.type) {
    erros.category_id = `A categoria "${categoria.name}" é de ${ROTULO_TIPO[categoria.type].toLowerCase()} e não pode ser usada em ${ROTULO_TIPO[campos.type].toLowerCase()}.`
  }

  return {
    valido: Object.keys(erros).length === 0,
    erros,
    dados: {
      description: descricao,
      amount: valor,
      type: campos.type,
      category_id: campos.category_id,
      transaction_date: campos.transaction_date
    }
  }
}

// "  Mercado   do  bairro " -> "Mercado do bairro"
export function normalizarNomeCategoria(nome) {
  return String(nome ?? '').trim().replace(/\s+/g, ' ')
}

// Chave usada para comparar nomes: ignora maiúsculas/minúsculas e espaços extras.
function chaveNome(nome) {
  return normalizarNomeCategoria(nome).toLocaleLowerCase('pt-BR')
}

// Valida o nome (e o tipo) de uma categoria.
// existentes: categorias já cadastradas; idEditando: id da categoria que está sendo editada (para não
// acusar duplicidade com ela mesma). Saída: { valido, erros, dados }.
export function validarCategoria({ name, type }, existentes = [], idEditando = null) {
  const erros = {}
  const nomeLimpo = normalizarNomeCategoria(name)

  if (!nomeLimpo) {
    erros.name = 'Informe o nome da categoria.'
  } else if (nomeLimpo.length > TAMANHO_MAXIMO_NOME_CATEGORIA) {
    erros.name = `O nome deve ter no máximo ${TAMANHO_MAXIMO_NOME_CATEGORIA} caracteres.`
  }

  if (type !== TIPO_RECEITA && type !== TIPO_DESPESA) {
    erros.type = 'Selecione o tipo: receita ou despesa.'
  }

  if (!erros.name && !erros.type) {
    const duplicada = existentes.some(
      (c) => c.id !== idEditando && c.type === type && chaveNome(c.name) === chaveNome(nomeLimpo)
    )
    if (duplicada) {
      erros.name = `Já existe uma categoria de ${ROTULO_TIPO[type].toLowerCase()} com este nome.`
    }
  }

  return {
    valido: Object.keys(erros).length === 0,
    erros,
    dados: { name: nomeLimpo, type }
  }
}

export function emailValido(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test((email || '').trim())
}
