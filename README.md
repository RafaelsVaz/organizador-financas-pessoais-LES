# Organizador de Finanças Pessoais

Sistema web para computador que ajuda uma pessoa a registrar **receitas e despesas**, organizar tudo por **categorias próprias** e acompanhar o **saldo do período** e os gastos.

Projeto acadêmico de Engenharia de Software, feito com **React + Vite + JavaScript**, CSS tradicional e **Supabase** (autenticação e banco de dados).

## O que o sistema faz

- Criar conta, entrar e sair (Supabase Auth). A sessão continua ao atualizar a página (F5).
- **Visão geral:** saldo do período em destaque (receitas − despesas), receitas e despesas do período, gráfico de evolução, despesas por categoria e últimas movimentações.
- **Movimentações:** cadastrar, consultar, editar e excluir receitas e despesas, com filtros por tipo, categoria e período.
- **Categorias:** cada usuário cria, renomeia e exclui as próprias categorias de receita e de despesa.
- Calendário visual em português para escolher datas.
- Cada usuário enxerga **somente os próprios dados** (garantido no banco por Row Level Security).

## Rotas

| Tela | Rota |
|---|---|
| Login / cadastro | `/login` |
| Visão geral | `/dashboard` |
| Movimentações | `/movimentacoes` (aceita filtros na URL: `?tipo=`, `?categoria=`, `?de=`, `?ate=`) |
| Categorias | `/categorias` |

- Sem login, qualquer tela interna redireciona para `/login`. Depois do login, o sistema abre `/dashboard`.
- `/` leva a `/dashboard`. Endereços que não existem mostram "Página não encontrada".
- F5 mantém a tela (e os filtros). Os botões voltar e avançar do navegador funcionam.

---

## Como executar (passo a passo)

> Já tem o projeto instalado e o banco criado com a versão anterior? Siga também a seção **"Atualizando um banco que já existe"** mais abaixo, **antes** de abrir o sistema.

### 1. Instale o Node.js
É necessário o **Node.js 18 ou superior** (baixe a versão LTS em <https://nodejs.org>). Confira com `node -v` e `npm -v`.

### 2. Abra a pasta no VS Code
**Arquivo > Abrir Pasta...** e selecione a pasta `organizador-financas` (a que contém o `package.json`).

### 3. Abra o terminal na pasta
**Terminal > Novo Terminal**.

### 4. Instale as dependências
```bash
npm install
```
Esta versão adiciona uma dependência: `react-router-dom` (rotas). É preciso rodar o comando de novo mesmo que você já tivesse o projeto instalado.

### 5. Crie o banco no Supabase (instalação NOVA)
1. Em <https://supabase.com>, abra (ou crie) o seu projeto.
2. Vá em **SQL Editor > New query**.
3. Cole **todo** o conteúdo de `supabase/schema.sql` e clique em **Run**.

### 6. Configure o `.env`
Copie `.env.example` para `.env` e preencha:
```env
VITE_SUPABASE_URL=https://SEU-PROJETO.supabase.co
VITE_SUPABASE_ANON_KEY=SUA_CHAVE_PUBLICA_ANON
```
- Os valores estão em **Project Settings > API** (Project URL e a chave **anon / publishable**).
- A URL deve ser a **URL-base** do projeto, **sem** `/rest/v1`. (Se `/rest/v1` for colocado por engano, o sistema o remove sozinho.)
- Use somente a chave pública. **Nunca** use `service_role` ou Secret Key neste projeto.
- O `.env` já está no `.gitignore` e não vai para o GitHub.

### 7. Inicie o sistema
```bash
npm run dev
```
Abra **<http://localhost:5173>**. Se você mudar o `.env`, pare com **Ctrl + C** e rode `npm run dev` de novo.

---

## Atualizando um banco que já existe (sem perder dados)

Use esta seção se você já tem a tabela `transactions` da versão anterior (com a coluna de texto `category`). **Não** execute o `schema.sql` nesse caso: ele serve apenas para instalações novas.

### O que a migração faz (`supabase/migration_categorias.sql`)

1. Cria a tabela `categories` (nome, tipo receita/despesa, dono) com RLS e nome único por usuário e tipo (ignorando maiúsculas e espaços).
2. Cria as categorias padrão para **cada usuário que já existe**: Despesas (Alimentação, Transporte, Moradia, Saúde, Lazer, Outros) e Receitas (Salário, Outros).
3. Adiciona `transactions.category_id` e **renomeia** a coluna de texto antiga para `legacy_category` (o texto original continua guardado nela).
4. Cria categorias a partir de tudo o que já estava em uso (usuário + tipo + nome). Por isso movimentações "incoerentes" do passado, como uma despesa classificada como "Salário", ganham uma categoria de despesa chamada "Salário" e **não são perdidas nem alteradas**.
5. Liga cada movimentação à sua categoria (`category_id`).
6. **Confere** se todas as movimentações foram ligadas. Se alguma ficou sem categoria, **interrompe com erro antes de aplicar as regras definitivas**.
7. Só então aplica as regras: `category_id` obrigatório e chave estrangeira composta `(categoria, usuário, tipo)`, que impede categoria de outro usuário ou do tipo errado e **impede excluir categoria em uso**.
8. Faz `user_id` receber `auth.uid()` por padrão (o navegador deixa de enviar o `user_id`) e cria o gatilho que dá as categorias padrão a quem se cadastrar depois.

**O que ela NÃO faz:** não usa `DROP TABLE`, `TRUNCATE` nem `DELETE`; não apaga nem recria `transactions`; não mexe nos usuários do Supabase Auth; não apaga a coluna de texto antiga. É seguro executar mais de uma vez.

### Ordem recomendada

1. **Faça uma cópia dos dados.** No painel: **Table Editor > transactions > Export > CSV** (e, se quiser, `auth`/usuários não precisam de cópia: a migração não os altera).
2. **Execute a migração:** **SQL Editor > New query**, cole todo o `supabase/migration_categorias.sql` e clique em **Run**.
3. **Confira o resultado** (em uma nova query):
   ```sql
   select count(*) as total, count(category_id) as com_categoria from public.transactions;
   select type, count(*) from public.categories group by type;
   ```
   `total` e `com_categoria` devem ser iguais.
4. **Atualize o código** do projeto para esta versão (veja abaixo), rode `npm install` e `npm run dev`.

> ⚠️ Depois da migração, a versão **antiga** do sistema deixa de conseguir cadastrar movimentações (a categoria agora é obrigatória e é um registro, não um texto). Faça os passos 2 e 4 na mesma sessão de trabalho.

> Se o script mostrar um erro, leia a mensagem: ele foi escrito para parar sem aplicar as regras definitivas e sem apagar dados. Corrija o que ele indicar e execute de novo.

### Como atualizar o código do projeto
- **Opção A (mais simples):** extraia o ZIP desta versão em uma pasta nova, copie o seu arquivo `.env` para dentro dela e use essa pasta.
- **Opção B (sobrescrever):** substitua `src/`, `supabase/`, `package.json` e `README.md` pelos desta versão e **apague** os arquivos que não existem mais: `src/hooks/useAuth.js` e `src/components/ConfirmarExclusao.jsx`. Se usa Git, faça um commit antes.

### Se o gatilho de novos usuários não puder ser criado
Em alguns projetos o Supabase não permite criar gatilhos em `auth.users`. Nesse caso a migração/schema continua normalmente e emite apenas um aviso. Quem se cadastrar depois vê, na tela **Categorias**, o botão **"Criar categorias padrão"**.

---

## Confirmação de e-mail no cadastro

Por padrão, o Supabase exige confirmar o e-mail antes do primeiro login. Nesse caso, depois de "Criar conta" o sistema avisa para verificar a caixa de entrada (e o spam). Para testes, você pode desativar: **Authentication > Sign In / Providers > Email > "Confirm email"** (o nome pode variar). O plano gratuito limita o envio de e-mails por hora.

## Hospedagem (rotas e F5)

No `npm run dev` e no `npm run preview` do Vite, recarregar uma rota interna (ex.: `/categorias`) já funciona. Em uma hospedagem de arquivos estáticos é preciso mandar **todas as rotas para o `index.html`**:

- **Vercel** — arquivo `vercel.json` na raiz:
  ```json
  { "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }
  ```
- **Netlify** — arquivo `public/_redirects`:
  ```
  /*  /index.html  200
  ```

Nas variáveis de ambiente da hospedagem, configure `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`. A publicação não faz parte desta etapa do projeto.

---

## Decisões de projeto

- **Saldo do período** = receitas do período − despesas do período. Não é saldo bancário: só soma o que foi registrado no sistema (a tela deixa isso escrito). Receitas, despesas, gráficos e a lista de últimas movimentações usam exatamente o mesmo período selecionado.
- **Categoria e tipo:** cada categoria é de receita **ou** de despesa e só pode ser usada em movimentação do mesmo tipo. Isso é garantido **no banco** (chave estrangeira composta) e também na tela (o formulário só lista categorias do tipo escolhido).
- **Exclusão de categoria em uso:** é **bloqueada**. O sistema informa quantas movimentações usam a categoria e oferece um link para elas; o usuário as reclassifica (editando) ou exclui, e só então exclui a categoria. É a alternativa mais simples e confiável (sem reatribuição automática). O banco também protege (`ON DELETE RESTRICT`).
- **Renomear categoria:** as movimentações mostram o novo nome na hora, porque apontam para a categoria pelo identificador (`category_id`).
- **Categorias iniciais:** criadas uma única vez por usuário (migração para os atuais, gatilho para os novos). Nunca são recriadas a cada login; nomes repetidos do mesmo tipo são ignorados.
- **Identidade do usuário:** o navegador **não envia `user_id`**; o banco usa `auth.uid()` e a RLS garante o isolamento.
- **Rotas:** `react-router-dom` (única dependência nova), o roteador padrão do React.
- **Calendário e gráficos sem bibliotecas:** são poucos componentes simples, fáceis de explicar e testar (`src/utils/calendario.js`, `GraficoEvolucao.jsx`), e evitam dependências pesadas.
- **Gráfico de evolução:** períodos de até 62 dias são agrupados por dia; períodos maiores, por mês.
- **Cores de texto:** verde e vermelho têm um tom um pouco mais escuro para texto (contraste/legibilidade); os tons exatos da paleta (`#20A477`, `#D9534F`) são usados nos indicadores e barras.

## Roteiro de testes manuais

Use duas contas (A e B) para conferir o isolamento.

| # | O que fazer | Resultado esperado |
|---|---|---|
| 1 | Abrir `/dashboard` sem estar logado | Vai para `/login` |
| 2 | Digitar um endereço inexistente (ex.: `/xyz`) | "Página não encontrada" |
| 3 | Entrar com senha errada | "E-mail ou senha incorretos." |
| 4 | Entrar corretamente | Abre `/dashboard` |
| 5 | Clicar em Movimentações e apertar **F5** | Continua em `/movimentacoes` |
| 6 | Clicar em **voltar** e em **avançar** do navegador | Alterna entre as telas corretamente |
| 7 | **+ Nova movimentação**: escolher Receita | A lista de categorias mostra só as de receita |
| 8 | Salvar com campos vazios / valor `0` / `-10` | Mensagens de erro junto aos campos; nada é salvo |
| 9 | Escolher a data no calendário | Meses/dias em português; campo mostra `dd/mm/aaaa` |
| 10 | Salvar duas vezes seguidas rapidamente | Cria **uma** movimentação só |
| 11 | Editar uma movimentação e salvar | Tabela e Visão geral atualizam |
| 12 | Excluir → Cancelar; excluir → Confirmar | Cancelar mantém; confirmar remove e recalcula os totais |
| 13 | Filtrar por tipo, categoria e datas; apertar F5 | Filtros ficam na URL e continuam após o F5; "Limpar filtros" restaura |
| 14 | Visão geral: trocar o período (Mês anterior, Este ano, Todo o período, Personalizado) | Saldo, receitas, despesas, gráficos e lista mudam juntos; o período aparece escrito |
| 15 | Conferir o saldo na Visão geral | Receitas − despesas do período; é o maior número da tela |
| 16 | Categorias: criar, renomear e excluir uma sem uso | Funciona; excluir pede confirmação |
| 17 | Criar categoria com nome repetido (ex.: `mercado ` e `Mercado`, mesmo tipo) | Bloqueado: "Já existe uma categoria…" |
| 18 | Mesmo nome em tipos diferentes (receita e despesa) | Permitido |
| 19 | Renomear categoria usada e abrir Movimentações | As movimentações mostram o novo nome |
| 20 | Excluir categoria **em uso** | Não exclui; explica e oferece "Ver movimentações desta categoria" |
| 21 | Sair; entrar com a conta B | B não vê categorias nem movimentações de A |
| 22 | Cadastrar um usuário novo | Já vem com as categorias padrão (sem duplicar após F5) |
| 23 | (Banco migrado) conferir as movimentações antigas | Todas continuam lá, cada uma com sua categoria |
| 24 | Conferir em monitor widescreen | Menu lateral à esquerda, conteúdo na largura toda, tudo em português |

## Estrutura de pastas

```text
organizador-financas/
├── public/favicon.svg
├── supabase/
│   ├── schema.sql                  # instalação NOVA
│   └── migration_categorias.sql    # atualização de um banco que já existe
├── src/
│   ├── components/   Alerta, BarrasCategorias, Campo, CartoesResumo, ConfigSupabaseAviso,
│   │                 DialogoConfirmacao, FiltrosMovimentacoes, FormularioMovimentacao, Gaveta,
│   │                 GraficoEvolucao, Layout, ListaCategorias, Modal, RotaProtegida, RotaPublica,
│   │                 SaldoDestaque, SeletorData, SeletorPeriodo, TabelaMovimentacoes, UltimasMovimentacoes
│   ├── contexts/     AuthContext.jsx          # usuário logado para todo o sistema
│   ├── hooks/        useCategorias.js, useMovimentacoes.js
│   ├── pages/        LoginPage, VisaoGeralPage, MovimentacoesPage, CategoriasPage, PaginaNaoEncontrada
│   ├── services/     supabaseClient, authService, transactionService, categoryService
│   ├── styles/       global.css, layout.css, calendario.css, paginas.css
│   ├── utils/        calculations, calendario, constants, formatters, periodo, validations
│   ├── App.jsx       # definição das rotas
│   └── main.jsx
├── .env.example, .gitignore, index.html, package.json, vite.config.js
└── README.md
```

## Como o código está organizado

- **`services/`**: único lugar que conversa com o Supabase.
- **`utils/`**: funções puras (formatação, validação, cálculos, calendário, períodos).
- **`hooks/`** e **`contexts/`**: estado reutilizável (sessão, listas).
- **`components/`** e **`pages/`**: a interface, um arquivo por responsabilidade.
- Somente componentes funcionais e funções; não há classes JavaScript.

## Banco de dados

`categories`: `id`, `user_id`, `name`, `type` (`income`/`expense`), `created_at`.
`transactions`: `id`, `user_id`, `description`, `amount` (sempre positivo), `type`, `category_id`, `transaction_date`, `created_at` (em bancos migrados existe também `legacy_category`, com o texto antigo, apenas como histórico; o sistema não a usa e ela pode ser removida no futuro, quando você conferir que não precisa mais dela).

Ambas têm RLS com políticas de leitura, inclusão, alteração e exclusão restritas a `user_id = auth.uid()`.

## Limitações conhecidas

- O Supabase devolve, por padrão, no máximo 1.000 linhas por consulta; para uso pessoal e acadêmico isso basta (para mais, seria preciso paginar).
- Não há redefinição de senha, categorias com cor/ícone, exportação de dados nem outras funções além das descritas acima.

## Scripts

| Comando | Função |
|---|---|
| `npm install` | Instala as dependências |
| `npm run dev` | Inicia em modo de desenvolvimento (http://localhost:5173) |
| `npm run build` | Gera a versão de produção em `dist` |
| `npm run preview` | Visualiza localmente a versão gerada pelo build |
