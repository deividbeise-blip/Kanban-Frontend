import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthCard } from '../../components/auth-card/auth-card';
import { Button } from '../../components/button/button';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink, AuthCard, Button],
  templateUrl: './not-found.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotFound {}
