-- =====================================================================
-- Organizador de Finanças Pessoais - Esquema do banco (INSTALAÇÃO NOVA)
-- Execute este arquivo inteiro no painel do Supabase:
--   SQL Editor > New query > cole o conteúdo > Run
--
-- ATENÇÃO: este arquivo é para quem está criando o banco do zero.
-- Se você já tem a tabela "transactions" da versão anterior, NÃO use este
-- arquivo: execute supabase/migration_categorias.sql (preserva seus dados).
-- O script pode ser executado mais de uma vez sem causar erro.
-- =====================================================================

-- 1) Categorias -----------------------------------------------------------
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

-- 2) Movimentações --------------------------------------------------------
create table if not exists public.transactions (
  id               uuid          primary key default gen_random_uuid(),
  user_id          uuid          not null default auth.uid() references auth.users (id) on delete cascade,
  description      text          not null check (char_length(btrim(description)) > 0),
  amount           numeric(12,2) not null check (amount > 0),
  type             text          not null check (type in ('income', 'expense')),
  category_id      uuid          not null,
  transaction_date date          not null,
  created_at       timestamptz   not null default now(),
  -- A categoria precisa ser do MESMO usuário e do MESMO tipo da movimentação.
  -- ON DELETE RESTRICT: não é possível excluir uma categoria que tenha movimentações.
  constraint transactions_categoria_fk
    foreign key (category_id, user_id, type)
    references public.categories (id, user_id, type)
    on delete restrict
);

comment on table  public.transactions      is 'Receitas e despesas de cada usuário.';
comment on column public.transactions.type is 'income = receita, expense = despesa. O valor (amount) é sempre positivo.';

create index if not exists transactions_user_date_idx
  on public.transactions (user_id, transaction_date desc);

create index if not exists transactions_category_idx
  on public.transactions (category_id);

-- 3) Segurança: Row Level Security (RLS) --------------------------------
alter table public.categories   enable row level security;
alter table public.transactions enable row level security;

grant select, insert, update, delete on public.categories   to authenticated;
grant select, insert, update, delete on public.transactions to authenticated;

drop policy if exists "Usuário consulta as próprias categorias"     on public.categories;
drop policy if exists "Usuário cadastra as próprias categorias"     on public.categories;
drop policy if exists "Usuário altera as próprias categorias"       on public.categories;
drop policy if exists "Usuário exclui as próprias categorias"       on public.categories;
drop policy if exists "Usuário consulta as próprias movimentações"  on public.transactions;
drop policy if exists "Usuário cadastra as próprias movimentações"  on public.transactions;
drop policy if exists "Usuário altera as próprias movimentações"    on public.transactions;
drop policy if exists "Usuário exclui as próprias movimentações"    on public.transactions;

-- Categorias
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

-- Movimentações
create policy "Usuário consulta as próprias movimentações"
  on public.transactions for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Usuário cadastra as próprias movimentações"
  on public.transactions for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Usuário altera as próprias movimentações"
  on public.transactions for update to authenticated
  using      ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Usuário exclui as próprias movimentações"
  on public.transactions for delete to authenticated
  using ((select auth.uid()) = user_id);

-- 4) Categorias iniciais --------------------------------------------------
-- Lista padrão ("Outros" existe nos dois tipos). Função interna: não é exposta ao navegador.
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

-- Chamada pelo botão "Criar categorias padrão" (só para o usuário logado, via RLS)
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

-- Todo usuário novo recebe as categorias padrão UMA vez, no cadastro.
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

-- 5) Avisa a API do Supabase para reconhecer as novas tabelas/colunas -----
notify pgrst, 'reload schema';
