# Kanban — Front-end

Front-end em Angular de um **Kanban para equipes**: cada usuário cria equipes, convida membros por
e-mail e organiza as tarefas (issues) em quatro colunas — **To do**, **Doing**, **Revision** e
**Done**. Quem cria a equipe é o **master**: só ele cria, edita e exclui tasks e move tasks para
"Done". Os demais membros movem as tasks entre as outras colunas.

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
pnpm build                    # build de produção em dist/
pnpm test -- --watch=false    # testes unitários uma vez
```

### Produção

A URL da API vem de `src/environments/environment.ts` (`apiUrl`). Em produção, troque para a URL
pública do backend (ex.: `https://api.exemplo.com/api`) ou mantenha `/api` atrás de um proxy
reverso. Em dev, o `environment.development.ts` substitui esse arquivo automaticamente.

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
├── environments/            # URL da API por ambiente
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

### Permissões

O usuário é master se `team.masterId === me.id`. As ações de master ficam escondidas para os
demais, mas o front trata o **403** mesmo assim — o backend é a fonte da verdade.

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
