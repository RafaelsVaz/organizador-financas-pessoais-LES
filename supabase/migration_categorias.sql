-- =====================================================================
-- MIGRAÇÃO: categorias gerenciáveis pelo usuário
-- Use este arquivo se você JÁ TEM o banco criado com a versão anterior
-- do schema.sql (tabela "transactions" com a coluna de texto "category").
-- Para uma instalação NOVA, use apenas o schema.sql.
--
-- COMO EXECUTAR: SQL Editor > New query > cole TODO este arquivo > Run.
--
-- SEGURANÇA DOS DADOS
--   * NÃO usa DROP TABLE, TRUNCATE nem DELETE.
--   * Nenhuma movimentação e nenhum usuário é apagado ou alterado
--     (exceto o preenchimento da nova coluna category_id).
--   * A coluna de texto antiga "category" é apenas RENOMEADA para
--     "legacy_category" e continua guardando o texto original.
--   * Antes de aplicar as regras definitivas, o script confere se TODA
--     movimentação foi ligada a uma categoria. Se alguma não foi, ele
--     interrompe com uma mensagem de erro e nenhuma regra é aplicada.
--   * Pode ser executado mais de uma vez sem duplicar nada.
--
-- RECOMENDADO ANTES DE EXECUTAR: no painel, abra Table Editor >
-- transactions > "Export" > CSV, para ter uma cópia dos seus dados.
-- =====================================================================


-- 0) Conferência inicial -------------------------------------------------
do $$
begin
  if to_regclass('public.transactions') is null then
    raise exception 'A tabela public.transactions não existe. Para uma instalação nova, execute o schema.sql em vez desta migração.';
  end if;

  if not exists (select 1 from information_schema.columns
                 where table_schema = 'public' and table_name = 'transactions'
                   and column_name in ('category', 'legacy_category')) then
    raise exception 'A tabela transactions não tem a coluna de texto "category" da versão anterior. Ela parece já estar no formato novo; não há o que migrar.';
  end if;
end $$;


-- 1) Tabela de categorias -----------------------------------------------
create table if not exists public.categories (
  id         uuid        primary key default gen_random_uuid(),
  user_id    uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  name       text        not null check (char_length(btrim(name)) between 1 and 40),
  type       text        not null check (type in ('income', 'expense')),
  created_at timestamptz not null default now(),
  -- Necessária para a chave estrangeira composta da tabela transactions
  constraint categories_id_user_type_key unique (id, user_id, type)
);

comment on table public.categories is 'Categorias de receita e de despesa de cada usuário.';

-- Nome único por usuário e tipo, ignorando maiúsculas/minúsculas e espaços nas pontas
create unique index if not exists categories_nome_unico_idx
  on public.categories (user_id, type, lower(btrim(name)));

create index if not exists categories_user_type_idx
  on public.categories (user_id, type);

-- RLS: cada usuário só enxerga e altera as próprias categorias
alter table public.categories enable row level security;
grant select, insert, update, delete on public.categories to authenticated;

drop policy if exists "Usuário consulta as próprias categorias" on public.categories;
drop policy if exists "Usuário cadastra as próprias categorias" on public.categories;
drop policy if exists "Usuário altera as próprias categorias"   on public.categories;
drop policy if exists "Usuário exclui as próprias categorias"   on public.categories;

create policy "Usuário consulta as próprias categorias"
  on public.categories for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Usuário cadastra as próprias categorias"
  on public.categories for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Usuário altera as próprias categorias"
  on public.categories for update to authenticated
  using      ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Usuário exclui as próprias categorias"
  on public.categories for delete to authenticated
  using ((select auth.uid()) = user_id);


-- 2) Funções das categorias iniciais ------------------------------------
-- Lista padrão (as 7 categorias originais; "Outros" existe nos dois tipos).
-- Função interna: recebe o id do usuário. Não é exposta ao navegador.
create or replace function public.criar_categorias_padrao(p_user_id uuid)
returns void
language sql
set search_path = public
as $$
  insert into public.categories (user_id, name, type)
  select p_user_id, v.nome, v.tipo
  from (values
    ('Alimentação', 'expense'),
    ('Transporte',  'expense'),
    ('Moradia',     'expense'),
    ('Saúde',       'expense'),
    ('Lazer',       'expense'),
    ('Outros',      'expense'),
    ('Salário',     'income'),
    ('Outros',      'income')
  ) as v(nome, tipo)
  on conflict do nothing;   -- nunca duplica
$$;

revoke all on function public.criar_categorias_padrao(uuid) from public, anon, authenticated;

-- Função chamada pelo botão "Criar categorias padrão" (só para o usuário logado).
-- Roda com as permissões do próprio usuário, portanto passa pela RLS.
create or replace function public.criar_categorias_iniciais()
returns void
language sql
security invoker
set search_path = public
as $$
  insert into public.categories (user_id, name, type)
  select auth.uid(), v.nome, v.tipo
  from (values
    ('Alimentação', 'expense'),
    ('Transporte',  'expense'),
    ('Moradia',     'expense'),
    ('Saúde',       'expense'),
    ('Lazer',       'expense'),
    ('Outros',      'expense'),
    ('Salário',     'income'),
    ('Outros',      'income')
  ) as v(nome, tipo)
  on conflict do nothing;
$$;

revoke all on function public.criar_categorias_iniciais() from public, anon;
grant execute on function public.criar_categorias_iniciais() to authenticated;


-- 3) Categorias iniciais para os usuários que já existem -----------------
select public.criar_categorias_padrao(id) from auth.users;


-- 4) Nova coluna em transactions (ainda opcional nesta etapa) ------------
alter table public.transactions add column if not exists category_id uuid;

-- A coluna de texto antiga é renomeada (os dados continuam nela).
do $$
begin
  if exists (select 1 from information_schema.columns
             where table_schema = 'public' and table_name = 'transactions' and column_name = 'category') then
    alter table public.transactions rename column category to legacy_category;
  end if;
end $$;

-- A lista fixa de 7 nomes não vale mais; o texto antigo passa a ser só histórico.
alter table public.transactions drop constraint if exists transactions_category_check;
alter table public.transactions alter column legacy_category drop not null;


-- 5) Preservar os dados: criar categorias a partir do que já existe ------
-- Cada combinação (usuário, tipo, nome) usada hoje em uma movimentação
-- vira uma categoria. Assim, nenhuma movimentação fica sem categoria,
-- mesmo as "incoerentes" (ex.: despesa classificada como "Salário").
insert into public.categories (user_id, name, type)
select distinct t.user_id, btrim(t.legacy_category), t.type
from public.transactions t
where t.legacy_category is not null
  and btrim(t.legacy_category) <> ''
on conflict do nothing;

-- Liga cada movimentação à sua categoria (só preenche as que estão vazias)
update public.transactions t
set category_id = c.id
from public.categories c
where t.category_id is null
  and c.user_id = t.user_id
  and c.type    = t.type
  and lower(btrim(c.name)) = lower(btrim(t.legacy_category));


-- 6) Conferência: nenhuma movimentação pode ficar sem categoria ----------
do $$
declare
  sem_categoria bigint;
begin
  select count(*) into sem_categoria from public.transactions where category_id is null;
  if sem_categoria > 0 then
    raise exception 'Migração interrompida: % movimentação(ões) ficaram sem categoria. Nenhuma regra definitiva foi aplicada e nenhum dado foi apagado. Verifique a coluna legacy_category dessas linhas.', sem_categoria;
  end if;
end $$;


-- 7) Regras definitivas ---------------------------------------------------
alter table public.transactions alter column category_id set not null;

-- Chave estrangeira composta: a categoria precisa ser do MESMO usuário e do
-- MESMO tipo da movimentação. ON DELETE RESTRICT: o banco não deixa excluir
-- uma categoria que ainda tem movimentações.
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'transactions_categoria_fk') then
    alter table public.transactions
      add constraint transactions_categoria_fk
      foreign key (category_id, user_id, type)
      references public.categories (id, user_id, type)
      on delete restrict;
  end if;
end $$;

create index if not exists transactions_category_idx on public.transactions (category_id);

-- O usuário passa a ser definido pelo banco (auth.uid()); o navegador não envia mais user_id.
alter table public.transactions alter column user_id set default auth.uid();


-- 8) Categorias iniciais para os próximos usuários ------------------------
-- O trigger NUNCA bloqueia o cadastro: se algo falhar, só emite um aviso.
create or replace function public.trg_novo_usuario_categorias()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  begin
    perform public.criar_categorias_padrao(new.id);
  exception when others then
    raise warning 'Não foi possível criar as categorias iniciais do usuário %: %', new.id, sqlerrm;
  end;
  return new;
end;
$$;

revoke all on function public.trg_novo_usuario_categorias() from public, anon, authenticated;

-- Criado dentro de um bloco protegido: se o seu projeto não permitir criar
-- gatilhos em auth.users, o restante continua valendo e apenas um aviso é emitido
-- (nesse caso, usuários novos usam o botão "Criar categorias padrão" na tela Categorias).
do $$
begin
  drop trigger if exists on_auth_user_created_categorias on auth.users;
  create trigger on_auth_user_created_categorias
    after insert on auth.users
    for each row execute function public.trg_novo_usuario_categorias();
exception when others then
  raise warning 'Gatilho de categorias iniciais não criado: %', sqlerrm;
end $$;


-- 9) Avisa a API do Supabase para reconhecer as novas tabelas/colunas ------
notify pgrst, 'reload schema';

-- Conferência final (opcional, rode separadamente):
--   select count(*) as total, count(category_id) as com_categoria from public.transactions;
--   select type, count(*) from public.categories group by type;
