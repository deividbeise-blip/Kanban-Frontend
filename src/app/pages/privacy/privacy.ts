import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthCard } from '../../components/auth-card/auth-card';

/** Public privacy policy page (no login required), shown with the auth screens theme. */
@Component({
  selector: 'app-privacy',
  imports: [RouterLink, AuthCard],
  templateUrl: './privacy.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Privacy {
  protected readonly contactEmail = 'deividbeise@gmail.com';
  protected readonly deletionMailto =
    'mailto:deividbeise@gmail.com?subject=' + encodeURIComponent('Exclusão de conta no Kanban');
}
