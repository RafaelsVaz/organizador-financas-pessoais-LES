import { supabase } from './supabaseClient.js'

const TABELA = 'categories'

function traduzirErro(erro, acao) {
  const codigo = erro?.code || ''
  const msg = (erro?.message || '').toLowerCase()

  if (codigo === 'PGRST205' || codigo === '42P01' || msg.includes('could not find the table')) {
    return "A tabela 'categories' não foi encontrada. Execute o arquivo supabase/schema.sql (instalação nova) ou supabase/migration_categorias.sql (banco já existente) no painel do Supabase."
  }
  if (codigo === '23505') {
    return 'Já existe uma categoria deste tipo com esse nome.'
  }
  if (codigo === '23503') {
    return 'Esta categoria possui movimentações. Reclassifique ou exclua essas movimentações antes de excluir a categoria.'
  }
  if (codigo === '42501' || msg.includes('row-level security')) {
    return 'Você não tem permissão para realizar esta operação. Entre novamente na sua conta.'
  }
  if (msg.includes('failed to fetch') || msg.includes('network')) {
    return 'Não foi possível conectar ao Supabase. Verifique sua conexão com a internet.'
  }
  return `Não foi possível ${acao}. Tente novamente.`
}

// Categorias do usuário logado (a RLS garante que só vêm as dele), em ordem alfabética.
export async function listarCategorias() {
  const { data, error } = await supabase.from(TABELA).select('*')
  if (error) throw new Error(traduzirErro(error, 'carregar as categorias'))
  return [...data].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
}

// dados: { name, type }. O "user_id" é preenchido pelo banco (auth.uid()).
export async function criarCategoria(dados) {
  const { error } = await supabase.from(TABELA).insert(dados)
  if (error) throw new Error(traduzirErro(error, 'criar a categoria'))
}

// Só o nome pode ser alterado (o tipo é fixo, para manter coerentes as movimentações).
export async function renomearCategoria(id, nome) {
  const { data, error } = await supabase.from(TABELA).update({ name: nome }).eq('id', id).select()
  if (error) throw new Error(traduzirErro(error, 'renomear a categoria'))
  if (!data || data.length === 0) throw new Error('Categoria não encontrada. Ela pode ter sido excluída.')
}

// Não exclui categorias em uso: confere antes e, mesmo assim, o banco também protege
// (chave estrangeira com ON DELETE RESTRICT).
export async function excluirCategoria(id) {
  const { count, error: erroContagem } = await supabase
    .from('transactions')
    .select('id', { count: 'exact', head: true })
    .eq('category_id', id)
  if (erroContagem) throw new Error(traduzirErro(erroContagem, 'verificar as movimentações da categoria'))

  if (count > 0) {
    const plural = count === 1 ? '1 movimentação' : `${count} movimentações`
    throw new Error(`Esta categoria possui ${plural}. Reclassifique ou exclua essas movimentações antes de excluí-la.`)
  }

  const { data, error } = await supabase.from(TABELA).delete().eq('id', id).select()
  if (error) throw new Error(traduzirErro(error, 'excluir a categoria'))
  if (!data || data.length === 0) throw new Error('Categoria não encontrada. Ela pode já ter sido excluída.')
}

// Cria as categorias padrão que ainda não existirem (função "criar_categorias_iniciais" do banco).
// Nunca duplica: nomes repetidos do mesmo tipo são ignorados.
export async function criarCategoriasIniciais() {
  const { error } = await supabase.rpc('criar_categorias_iniciais')
  if (error) throw new Error(traduzirErro(error, 'criar as categorias padrão'))
}
