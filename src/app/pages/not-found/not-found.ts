import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { GlassCard } from '../../components/glass-card/glass-card';
import { Logo } from '../../components/logo/logo';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink, GlassCard, Logo],
  templateUrl: './not-found.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotFound {}
