// Constantes usadas em todo o sistema.
// As categorias NÃO ficam mais aqui: cada usuário gerencia as suas na tela
// "Categorias" e elas são guardadas na tabela "categories" do Supabase.

// Valores gravados no banco para o tipo da movimentação e da categoria.
export const TIPO_RECEITA = 'income'
export const TIPO_DESPESA = 'expense'

// Texto exibido ao usuário para cada tipo.
export const ROTULO_TIPO = {
  [TIPO_RECEITA]: 'Receita',
  [TIPO_DESPESA]: 'Despesa'
}

export const ROTULO_TIPO_PLURAL = {
  [TIPO_RECEITA]: 'Receitas',
  [TIPO_DESPESA]: 'Despesas'
}

export const TAMANHO_MAXIMO_NOME_CATEGORIA = 40
