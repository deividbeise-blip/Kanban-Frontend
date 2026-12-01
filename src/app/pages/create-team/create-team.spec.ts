import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { settle } from '../../../testing/settle';
import { CreateTeam } from './create-team';

describe('CreateTeam', () => {
  let backend: HttpTestingController;
  let router: Router;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    backend = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
  });

  function type(input: HTMLInputElement, value: string) {
    input.value = value;
    input.dispatchEvent(new Event('input'));
  }

  it('creates the team, invites and shows the 404 warning under that e-mail', async () => {
    const fixture = TestBed.createComponent(CreateTeam);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;

    // Adiciona um segundo campo de e-mail
    Array.from(el.querySelectorAll('button'))
      .find((b) => b.textContent?.includes('Adicionar e-mail'))!
      .click();
    await fixture.whenStable();

    const [name, first, second] = Array.from(el.querySelectorAll('input'));
    type(name, 'Time Azul');
    type(first, 'bia@exemplo.com');
    type(second, 'semconta@exemplo.com');
    el.querySelector('form')!.dispatchEvent(new Event('submit'));

    backend.expectOne('/api/teams').flush({ id: 5, name: 'Time Azul', masterId: 1 });
    await settle(fixture);
    const invites = backend.match('/api/teams/5/invitations');
    expect(invites.map((r) => r.request.body.email)).toEqual([
      'bia@exemplo.com',
      'semconta@exemplo.com',
    ]);
    invites[0].flush({ id: 1 });
    invites[1].flush(
      { message: 'Este usuário não possui conta.' },
      { status: 404, statusText: 'Not Found' },
    );
    await settle(fixture);

    // Só sobra o campo com erro, e o aviso está ligado a ele.
    const remaining = Array.from(el.querySelectorAll<HTMLInputElement>('[data-email-row] input'));
    expect(remaining.length).toBe(1);
    expect(remaining[0].value).toBe('semconta@exemplo.com');
    const errorId = remaining[0].getAttribute('aria-describedby')!;
    expect(el.querySelector(`#${errorId}`)?.textContent).toContain(
      'Este usuário não possui conta.',
    );
    expect(router.navigate).not.toHaveBeenCalled();

    // Remove o e-mail problemático e reenvia: não cria a equipe de novo, só vai ao board.
    (el.querySelector('[aria-label="Remover e-mail 1"]') as HTMLButtonElement).click();
    el.querySelector('form')!.dispatchEvent(new Event('submit'));
    await settle(fixture);
    backend.expectNone('/api/teams');
    expect(router.navigate).toHaveBeenCalledWith(['/teams', 5]);
  });
});
