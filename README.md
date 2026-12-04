# Kanban — Front-end

Front-end em Angular de um **Kanban para equipes**: cada usuário cria equipes, convida membros por
e-mail e organiza as tarefas (issues) em quatro colunas — **To do**, **Doing**, **Revision** e
**Done**. Quem cria a equipe é o **master**. Qualquer membro cria, edita e exclui tasks (com
qualquer membro como responsável) e as move entre colunas; só o master move tasks para "Done" e
gerencia a equipe.

Consome uma API REST em Spring Boot (JWT stateless, 2FA por e-mail, convites e notificações).

## Stack

- **Angular 22** com standalone components, **signals**, novo control flow (`@if`, `@for`) e zoneless
- **Reactive Forms** com as mesmas validações do backend
- **Tailwind CSS 4** (via PostCSS) com tokens de design no `@theme`
- **Angular CDK** (drag and drop do board)
- Fonte **Inter** (`@fontsource-variable/inter`, sem Google Fonts)
- **Vitest** para testes unitários (`ng test`)
- **pnpm** como gerenciador de pacotes

## Como rodar

### 1. Backend

Suba a API Spring Boot em `http://localhost:8080` (siga o README do repositório do backend).
O backend já libera CORS e monta o link de redefinição de senha para `http://localhost:5173`.

### 2. Front-end

```bash
pnpm install
pnpm start          # ng serve em http://localhost:5173
```

Em desenvolvimento, as chamadas vão para `/api` e o `proxy.conf.json` repassa para
`http://localhost:8080`.

### Outros comandos

```bash
API_URL=https://meu-backend.com/api pnpm run build   # build de produção em dist/
pnpm test -- --watch=false                           # testes unitários uma vez
```

### URL da API por ambiente

- **Desenvolvimento** (`ng serve`, testes): `environment.development.ts` usa `/api`, repassado
  para `http://localhost:8080` pelo `proxy.conf.json`.
- **Produção** (`pnpm run build`): antes do `ng build`, o script `scripts/set-env.mjs` gera
  `src/environments/environment.production.ts` a partir da variável de ambiente **`API_URL`**.
  Esse arquivo é gerado a cada build e não é versionado (está no `.gitignore`).
- Sem `API_URL` (ou com uma URL inválida), o build de produção **falha** com uma mensagem
  explicando o que definir, em vez de publicar um app apontando para o endereço errado.

## Deploy na Vercel

O `vercel.json` já traz tudo o que a Vercel precisa: comandos, pasta de saída, rewrite de SPA
(F5 em `/teams/1` ou o link `/reset-password?token=...` abrem o app em vez de dar 404),
cabeçalhos de segurança e cache.

### Configurações do projeto

Ao importar o repositório (Add New > Project), em **Build and Output Settings**:

| Campo            | Valor                                                     |
| ---------------- | --------------------------------------------------------- |
| Framework Preset | `Other`                                                   |
| Root Directory   | `./` (raiz do repositório)                                |
| Build Command    | `npx --yes pnpm@12.9.1 run build` (já vem do vercel.json) |
| Output Directory | `dist/kanban-frontend/browser` (já vem do vercel.json)    |
| Install Command  | `npx --yes pnpm@12.9.1 install --frozen-lockfile` (idem)  |

Os comandos usam o pnpm 12.9.1 fixado em `package.json` (`packageManager`), e não o pnpm padrão
da Vercel, porque a autorização de scripts de instalação (`allowBuilds` em
`pnpm-workspace.yaml`) é do formato do pnpm 12. Ao atualizar o pnpm, troque a versão nos três
lugares. Em **Node.js Version**, use **24.x** (o `engines.node` do `package.json` já pede 24).

### Variável de ambiente `API_URL`

Em **Settings > Environment Variables**, crie:

| Nome      | Valor (exemplo)                           | Ambientes            |
| --------- | ----------------------------------------- | -------------------- |
| `API_URL` | `https://kanban-backend.onrender.com/api` | Production e Preview |

É a URL pública da API, **com** o `/api` no final e **sem** barra final. Ela é lida no build: depois
de mudá-la, faça um **Redeploy** para valer. Não é segredo (vai no JavaScript público do app),
então não coloque nela tokens ou senhas.

### Variável de ambiente `GOOGLE_CLIENT_ID` (login com Google)

| Nome               | Valor (exemplo)                                | Ambientes            |
| ------------------ | ---------------------------------------------- | -------------------- |
| `GOOGLE_CLIENT_ID` | `1234567890-abc123.apps.googleusercontent.com` | Production e Preview |

É o **ID do cliente OAuth 2.0 do tipo "Aplicativo da Web"** criado no Google Cloud Console
(APIs e serviços > Credenciais). Também é lido no build (`scripts/set-env.mjs`) e não é segredo.
Sem ela, o build continua funcionando e o botão "Fazer login com o Google" simplesmente não aparece;
com um valor em formato inválido, o build falha. Depois de criar ou mudar, faça um **Redeploy**.

No mesmo cliente OAuth, em **Origens JavaScript autorizadas**, adicione o domínio da Vercel
(ex.: `https://kanban.vercel.app`) e, para testar localmente, `http://localhost:5173` e
`http://localhost`. O backend precisa validar o token com esse mesmo Client ID.

Para testar o login com Google localmente: o `ng serve` usa `environment.development.ts`, que vem
com o Google desligado. Gere um build de produção com as duas variáveis e sirva com `npx serve -s`
(seção abaixo), adicionando `GOOGLE_CLIENT_ID=...` antes do comando de build.

### O que o backend precisa liberar

O front e o backend ficam em domínios diferentes, então no backend (Render/Railway):

- **`CORS_ALLOWED_ORIGINS`**: incluir o domínio da Vercel, ex.: `https://kanban.vercel.app`
  (sem barra final). Sem isso, o navegador bloqueia todas as chamadas à API.
- **`FRONTEND_URL`**: usar esse mesmo domínio, ex.: `https://kanban.vercel.app`, para o link de
  redefinição de senha enviado por e-mail apontar para o front publicado.

### Testar localmente como na Vercel

```bash
API_URL=http://localhost:8080/api pnpm run build
npx serve -s dist/kanban-frontend/browser    # -s = fallback para index.html, como o rewrite
```

## Estrutura de pastas

```
src/
├── app/
│   ├── app.config.ts        # providers: router, HttpClient + interceptor, restauração da sessão
│   ├── app.routes.ts        # rotas (lazy loading), guards e títulos das abas
│   ├── core/                # regras e acesso à API (sem tela)
│   │   ├── api/             # um service por recurso (AuthApi, TeamsApi, TasksApi...) + parser de erro
│   │   ├── auth/            # AuthService, TokenStorage, TokenRefresher, interceptor e guards
│   │   ├── forms/           # mensagens de validação e erros do backend nos campos
│   │   ├── models/          # interfaces dos DTOs da API
│   │   ├── notifications/   # NotificationCenter (polling do sino)
│   │   └── team/            # carregar equipe + membros, regra de master
│   ├── components/          # peças reutilizáveis (botão, campos, card de vidro, sino, task card...)
│   ├── layouts/             # AuthLayout (fundo animado) e AppLayout (cabeçalho)
│   └── pages/               # uma pasta por tela
├── environments/            # URL da API por ambiente (produção gerada por scripts/set-env.mjs)
├── testing/                 # helpers de teste
└── styles.css               # Tailwind + tokens de design
```

## Decisões técnicas

### Tokens de design

As cores do Figma ficam em `src/styles.css`, no `@theme` do Tailwind (ex.: `--color-neon-pink`,
`--color-col-doing`). Cada token vira classe (`bg-neon-pink`, `border-frame`...) e também variável
CSS disponível para o CSS dos componentes (`var(--color-night)`, usado no `AuroraBackground`).

### Sessão e tokens

- **Access token** (1 h): só em memória (signal no `TokenStorage`). Some ao recarregar a página,
  o que reduz a exposição a scripts maliciosos.
- **Refresh token** (3 dias): no `localStorage` (com `try/catch`, pois o storage pode estar
  bloqueado). Ao abrir/recarregar o app, o `AuthService` usa o refresh token para obter um novo
  access token e depois chama `/users/me`. Enquanto isso, `status` fica `'loading'` e a tela
  mostra um carregando.
- **Logout**: não existe no servidor; o front descarta os tokens.

### Refresh com fila única

O `authInterceptor` adiciona `Authorization: Bearer` e, em caso de **401** (exceto em `/auth/*`),
pede um novo access token e repete a requisição. O `TokenRefresher` guarda o refresh em andamento
e o compartilha (`shareReplay`): se **3 requisições** recebem 401 ao mesmo tempo, sai **uma única**
chamada para `/auth/refresh` e as 3 esperam por ela. A requisição repetida não passa de novo pelo
tratamento de 401, então não há loop. Se o refresh for recusado, a sessão é limpa e o usuário vai
para `/login?returnUrl=...`. Se o backend estiver fora do ar, a sessão é mantida.

### Guards

- `authGuard`: rotas do app; manda visitantes para `/login?returnUrl=<rota pedida>`.
- `guestGuard`: login, cadastro, 2FA e "esqueci a senha"; manda quem já está logado para `/teams`.
- `/reset-password` não tem guard (o link do e-mail precisa abrir sempre).
- Os dois esperam a restauração da sessão (`auth.whenReady()`) antes de decidir.
- O `returnUrl` é validado (`safeReturnUrl`) para só aceitar caminhos internos.

### Permissões (regras de negócio)

O usuário é master se `team.masterId === me.id`.

| Ação                                                      | Membro | Master |
| --------------------------------------------------------- | :----: | :----: |
| Ver o board e as tasks                                    |   ✔    |   ✔    |
| Criar, editar e excluir tasks (exclusão com confirmação)  |   ✔    |   ✔    |
| Escolher qualquer membro da equipe como responsável       |   ✔    |   ✔    |
| Mover tasks entre "To do", "Doing" e "Revision"           |   ✔    |   ✔    |
| Mover tasks para "Done" (seletor e drag and drop)         |        |   ✔    |
| Renomear e excluir a equipe, convidar e cancelar convites |        |   ✔    |
| Tornar outro membro master e remover membros              |        |   ✔    |
| Sair da equipe                                            |   ✔    |   ¹    |

¹ O master precisa transferir o papel antes de sair.

As ações de master ficam escondidas (ou desabilitadas) para os demais, mas o front trata o **403**
mesmo assim — o backend é a fonte da verdade.

### Board

- Drag and drop com **Angular CDK**: a coluna é um `cdkDropList` (com o status) e o card é um
  `cdkDrag` (com a task). A atualização é **otimista**: o card muda de coluna na hora e volta se o
  backend recusar. A coluna "Done" não aceita o card de quem não é master.
- Alternativa pelo teclado: o seletor de status em cada card.
- `data-testid` nas colunas (`column-todo`...), áreas de drop (`dropzone-todo`...) e cards
  (`task-card-<id>`) para testes E2E.

### Notificações

O sino soma notificações não lidas e convites pendentes. Como a API não tem WebSocket, há
**polling a cada 30 s**, pausado quando a aba está oculta (e retomado na hora ao voltar).

### Outros

- Páginas com **lazy loading** (`loadComponent`): o bundle inicial fica menor.
- Título da aba por rota (`PageTitleStrategy`): "Entrar | Kanban", "Minhas equipes | Kanban"...
- Acessibilidade: `label` ligado a cada campo, `aria-invalid`/`aria-describedby` nos erros, foco
  visível, link "Pular para o conteúdo", foco no conteúdo após navegar, diálogo de confirmação
  com `<dialog>` nativo e respeito a `prefers-reduced-motion`.

## Testes

```bash
pnpm test -- --watch=false
```

Cobrem, entre outros: o interceptor (3 requisições com 401 geram 1 refresh; 401 em `/auth/*` não
renova; refresh inválido limpa a sessão sem loop), guards, `AuthService`, telas de autenticação,
criação de equipe com convites, board (colunas, permissões, drag and drop com rollback) e o
polling de notificações.
