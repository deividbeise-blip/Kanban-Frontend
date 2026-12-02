import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/auth/auth.guards';
import { AppLayout } from './layouts/app-layout/app-layout';
import { AuthLayout } from './layouts/auth-layout/auth-layout';
import { Board } from './pages/board/board';
import { CreateTeam } from './pages/create-team/create-team';
import { EditTask } from './pages/edit-task/edit-task';
import { ForgotPassword } from './pages/forgot-password/forgot-password';
import { Login } from './pages/login/login';
import { NewTask } from './pages/new-task/new-task';
import { NotFound } from './pages/not-found/not-found';
import { Register } from './pages/register/register';
import { ResetPassword } from './pages/reset-password/reset-password';
import { Teams } from './pages/teams/teams';
import { VerifyTwoFactor } from './pages/verify-two-factor/verify-two-factor';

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
          { path: 'login', component: Login },
          { path: 'register', component: Register },
          { path: 'verify-2fa', component: VerifyTwoFactor },
          { path: 'forgot-password', component: ForgotPassword },
        ],
      },
      // Aberta para todos. Precisa bater com o link do e-mail: FRONTEND_URL + "/reset-password?token=..."
      { path: 'reset-password', component: ResetPassword },
    ],
  },

  // App: todas dentro do AppLayout (cabeçalho com sino e "Sair"), só para usuários logados
  {
    path: '',
    component: AppLayout,
    canActivate: [authGuard],
    canActivateChild: [authGuard],
    children: [
      { path: 'teams', component: Teams },
      { path: 'teams/new', component: CreateTeam },
      { path: 'teams/:teamId', component: Board },
      { path: 'teams/:teamId/tasks/new', component: NewTask },
      { path: 'teams/:teamId/tasks/:taskId/edit', component: EditTask },
    ],
  },

  // Qualquer outro caminho: página 404 com o visual das telas de autenticação (precisa ser a última)
  {
    path: '**',
    component: AuthLayout,
    children: [{ path: '', component: NotFound }],
  },
];
