import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { settle } from '../../../testing/settle';
import { AuthService } from '../../core/auth/auth.service';
import { FlashMessages } from '../../core/feedback/flash-messages';
import { TeamMember } from '../../core/models/team.models';
import { TeamSettings } from './team-settings';

const MASTER_ID = 1;
const MEMBER_ID = 2;
const TEAM = { id: 3, name: 'Time Azul', masterId: MASTER_ID };
const MEMBERS: TeamMember[] = [
  { id: 10, userId: MASTER_ID, teamId: 3, joinedAt: '', userName: 'Ana', userEmail: 'ana@x.com' },
  { id: 11, userId: MEMBER_ID, teamId: 3, joinedAt: '', userName: 'Bia', userEmail: 'bia@x.com' },
];
const INVITATION = {
  id: 7,
  teamId: 3,
  teamName: 'Time Azul',
  invitedUserName: 'Caio',
  invitedUserEmail: 'caio@x.com',
  status: 'PENDING',
};

describe('TeamSettings', () => {
  let backend: HttpTestingController;
  let router: Router;

  function setup(userId: number) {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: { user: signal({ id: userId }) } },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ teamId: '3' }) } },
        },
      ],
    });
    backend = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
  }

  /** Responde as leituras da tela. O master também busca os convites. */
  async function answerLoad(fixture: ComponentFixture<TeamSettings>, team = TEAM) {
    backend.expectOne('/api/teams/mine').flush([team]);
    backend.expectOne('/api/team-members/team/3').flush(MEMBERS);
    await settle(fixture);
    if (team.masterId === TestBed.inject(AuthService).user()?.id) {
      backend.expectOne('/api/teams/3/invitations').flush([INVITATION]);
      await settle(fixture);
    }
  }

  async function render() {
    const fixture = TestBed.createComponent(TeamSettings);
    fixture.detectChanges();
    await answerLoad(fixture);
    return { fixture, el: fixture.nativeElement as HTMLElement };
  }

  const byTestId = (el: HTMLElement, id: string) => el.querySelector(`[data-testid="${id}"]`);
  const buttonByText = (el: ParentNode, text: string) =>
    Array.from(el.querySelectorAll('button')).find((b) => b.textContent?.trim() === text);

  describe('master view', () => {
    beforeEach(() => setup(MASTER_ID));

    it('shows rename, invitations and danger zone sections', async () => {
      const { el } = await render();
      expect(byTestId(el, 'rename-section')).not.toBeNull();
      expect(byTestId(el, 'invitations-section')?.textContent).toContain('caio@x.com');
      expect(el.querySelector('app-danger-zone')).not.toBeNull();
    });

    it('shows member actions on other rows but never on the own row', async () => {
      const { el } = await render();
      const ownRow = byTestId(el, `member-${MASTER_ID}`)!;
      const otherRow = byTestId(el, `member-${MEMBER_ID}`)!;

      expect(buttonByText(ownRow, 'Tornar master')).toBeUndefined();
      expect(buttonByText(ownRow, 'Remover')).toBeUndefined();
      expect(buttonByText(otherRow, 'Tornar master')).toBeDefined();
      expect(buttonByText(otherRow, 'Remover')).toBeDefined();
    });

    it('shows "Sair da equipe" disabled with an explanation', async () => {
      const { el } = await render();
      const leave = buttonByText(byTestId(el, 'leave-section')!, 'Sair da equipe')!;

      expect(leave.getAttribute('aria-disabled')).toBe('true');
      const hint = el.querySelector(`#${leave.getAttribute('aria-describedby')}`);
      expect(hint?.textContent).toContain('Tornar master');
      leave.click();
      expect(el.querySelector('app-confirm-dialog dialog')?.hasAttribute('open')).toBe(false);
    });

    it('enables "Excluir equipe" only after typing the exact team name', async () => {
      const { fixture, el } = await render();
      const zone = el.querySelector('app-danger-zone')!;
      const input = zone.querySelector('input')!;
      const deleteButton = buttonByText(zone, 'Excluir equipe')!;
      const type = async (value: string) => {
        input.value = value;
        input.dispatchEvent(new Event('input'));
        await fixture.whenStable();
      };

      expect(deleteButton.disabled).toBe(true);
      await type('time azul');
      expect(deleteButton.disabled).toBe(true);
      await type('Time Azul');
      expect(deleteButton.disabled).toBe(false);

      zone.querySelector('form')!.dispatchEvent(new Event('submit'));
      const del = backend.expectOne('/api/teams/3');
      expect(del.request.method).toBe('DELETE');
      del.flush(null);
      await settle(fixture);

      expect(router.navigate).toHaveBeenCalledWith(['/teams']);
      expect(TestBed.inject(FlashMessages).consume()?.text).toContain('foi excluída');
    });

    it('switches to the member view after transferring the master role', async () => {
      const { fixture, el } = await render();
      buttonByText(byTestId(el, `member-${MEMBER_ID}`)!, 'Tornar master')!.click();
      await fixture.whenStable();
      buttonByText(el.querySelector('app-confirm-dialog')!, 'Tornar master')!.click();

      const transfer = backend.expectOne('/api/teams/3/transfer-master');
      expect(transfer.request.body).toEqual({ userId: MEMBER_ID });
      transfer.flush({ ...TEAM, masterId: MEMBER_ID });
      await settle(fixture);
      await answerLoad(fixture, { ...TEAM, masterId: MEMBER_ID });

      expect(byTestId(el, 'rename-section')).toBeNull();
      expect(el.querySelector('app-danger-zone')).toBeNull();
      expect(buttonByText(byTestId(el, `member-${MEMBER_ID}`)!, 'Remover')).toBeUndefined();
      expect(el.textContent).toContain('Bia agora é o master da equipe.');
    });

    it('shows the "no account" warning under the invite field', async () => {
      const { fixture, el } = await render();
      const section = byTestId(el, 'invitations-section')!;
      const input = section.querySelector<HTMLInputElement>('input[type="email"]')!;
      input.value = 'semconta@x.com';
      input.dispatchEvent(new Event('input'));
      section.querySelector('form')!.dispatchEvent(new Event('submit'));

      backend
        .expectOne('/api/teams/3/invitations')
        .flush({ message: 'Este usuário não possui conta.' }, { status: 404, statusText: 'NF' });
      await settle(fixture);

      const errorId = input.getAttribute('aria-describedby')!.split(' ').pop();
      expect(input.getAttribute('aria-invalid')).toBe('true');
      expect(el.querySelector(`#${errorId}`)?.textContent).toContain('não possui conta');
    });
  });

  describe('member view', () => {
    beforeEach(() => setup(MEMBER_ID));

    it('shows a read-only member list and no master sections', async () => {
      const { el } = await render();

      expect(byTestId(el, 'rename-section')).toBeNull();
      expect(byTestId(el, 'invitations-section')).toBeNull();
      expect(el.querySelector('app-danger-zone')).toBeNull();
      expect(byTestId(el, 'members-section')?.textContent).toContain('Ana');
      expect(buttonByText(el, 'Tornar master')).toBeUndefined();
      expect(buttonByText(el, 'Remover')).toBeUndefined();
    });

    it('leaves the team after confirming and goes back to /teams', async () => {
      const { fixture, el } = await render();
      const leave = buttonByText(byTestId(el, 'leave-section')!, 'Sair da equipe')!;
      expect(leave.hasAttribute('aria-disabled')).toBe(false);
      leave.click();
      await fixture.whenStable();
      buttonByText(el.querySelector('app-confirm-dialog')!, 'Sair da equipe')!.click();

      const req = backend.expectOne('/api/teams/3/leave');
      expect(req.request.method).toBe('POST');
      req.flush(null);
      await settle(fixture);

      expect(router.navigate).toHaveBeenCalledWith(['/teams']);
      expect(TestBed.inject(FlashMessages).consume()?.text).toBe(
        'Você saiu da equipe "Time Azul".',
      );
    });
  });

  it('goes back to /teams when the user was removed from the team (403)', async () => {
    setup(MEMBER_ID);
    const fixture = TestBed.createComponent(TeamSettings);
    fixture.detectChanges();
    backend.expectOne('/api/teams/mine').flush([]);
    backend
      .expectOne('/api/team-members/team/3')
      .flush({ message: 'Acesso negado.' }, { status: 403, statusText: 'Forbidden' });
    await settle(fixture);

    expect(router.navigate).toHaveBeenCalledWith(['/teams']);
    expect(TestBed.inject(FlashMessages).consume()?.text).toBe(
      'Você não faz mais parte desta equipe.',
    );
  });
});
