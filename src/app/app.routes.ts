import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/auth/auth.guards';
import { AppLayout } from './layouts/app-layout/app-layout';
import { AuthLayout } from './layouts/auth-layout/auth-layout';

/*
 * As páginas usam loadComponent (lazy loading): o código de cada tela só é baixado
 * quando a rota é aberta, deixando o carregamento inicial menor.
 * `title` vira o título da aba (ver PageTitleStrategy).
 */
export const routes: Routes = [
  // Abrir o site sem caminho leva para a lista de equipes
  { path: '', redirectTo: 'teams', pathMatch: 'full' },

  // Autenticação: todas dentro do AuthLayout (fundo animado + rodapé)
  {
    path: '',
    component: AuthLayout,
    children: [
      // Só para visitantes: quem já está logado vai para /teams
      {
        path: '',
        canActivateChild: [guestGuard],
        children: [
          {
            path: 'login',
            title: 'Entrar',
            loadComponent: () => import('./pages/login/login').then((m) => m.Login),
          },
          {
            path: 'register',
            title: 'Criar conta',
            loadComponent: () => import('./pages/register/register').then((m) => m.Register),
          },
          {
            path: 'verify-2fa',
            title: 'Verificação em duas etapas',
            loadComponent: () =>
              import('./pages/verify-two-factor/verify-two-factor').then((m) => m.VerifyTwoFactor),
          },
          {
            path: 'forgot-password',
            title: 'Esqueci minha senha',
            loadComponent: () =>
              import('./pages/forgot-password/forgot-password').then((m) => m.ForgotPassword),
          },
        ],
      },
      // Aberta para todos. Precisa bater com o link do e-mail: FRONTEND_URL + "/reset-password?token=..."
      {
        path: 'reset-password',
        title: 'Redefinir senha',
        loadComponent: () =>
          import('./pages/reset-password/reset-password').then((m) => m.ResetPassword),
      },
      // Public privacy policy (no guard: open for visitors and signed-in users)
      {
        path: 'privacy',
        title: 'Política de Privacidade',
        loadComponent: () => import('./pages/privacy/privacy').then((m) => m.Privacy),
      },
    ],
  },

  // App: todas dentro do AppLayout (cabeçalho com sino e "Sair"), só para usuários logados
  {
    path: '',
    component: AppLayout,
    canActivate: [authGuard],
    canActivateChild: [authGuard],
    children: [
      {
        path: 'teams',
        title: 'Minhas equipes',
        loadComponent: () => import('./pages/teams/teams').then((m) => m.Teams),
      },
      {
        path: 'teams/new',
        title: 'Criar equipe',
        loadComponent: () => import('./pages/create-team/create-team').then((m) => m.CreateTeam),
      },
      {
        path: 'teams/:teamId',
        title: 'Board',
        loadComponent: () => import('./pages/board/board').then((m) => m.Board),
      },
      {
        path: 'teams/:teamId/settings',
        title: 'Configurações da equipe',
        loadComponent: () =>
          import('./pages/team-settings/team-settings').then((m) => m.TeamSettings),
      },
      {
        path: 'teams/:teamId/tasks/new',
        title: 'Nova Issue',
        loadComponent: () => import('./pages/new-task/new-task').then((m) => m.NewTask),
      },
      {
        path: 'teams/:teamId/tasks/:taskId/edit',
        title: 'Editar issue',
        loadComponent: () => import('./pages/edit-task/edit-task').then((m) => m.EditTask),
      },
    ],
  },

  // Qualquer outro caminho: página 404 com o visual das telas de autenticação (precisa ser a última)
  {
    path: '**',
    component: AuthLayout,
    children: [
      {
        path: '',
        title: 'Página não encontrada',
        loadComponent: () => import('./pages/not-found/not-found').then((m) => m.NotFound),
      },
    ],
  },
];
