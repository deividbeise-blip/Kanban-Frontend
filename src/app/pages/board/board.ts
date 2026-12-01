import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Button } from '../../components/button/button';
import { Icon } from '../../components/icon/icon';

@Component({
  selector: 'app-board',
  imports: [RouterLink, Button, Icon],
  templateUrl: './board.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Board {}
