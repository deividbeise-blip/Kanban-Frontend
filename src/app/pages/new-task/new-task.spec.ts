import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { settle } from '../../../testing/settle';
import { AuthService } from '../../core/auth/auth.service';
import { NewTask } from './new-task';

describe('NewTask', () => {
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
  }

  async function render() {
    const fixture = TestBed.createComponent(NewTask);
    fixture.detectChanges();
    const backend = TestBed.inject(HttpTestingController);
    backend.expectOne('/api/teams/mine').flush([{ id: 3, name: 'Time', masterId: 1 }]);
    backend
      .expectOne('/api/team-members/team/3')
      .flush([{ id: 1, userId: 2, teamId: 3, userName: 'Bia', userEmail: 'bia@x.com' }]);
    await settle(fixture);
    return fixture.nativeElement as HTMLElement;
  }

  it('shows the form with team members for the master', async () => {
    setup(1);
    const el = await render();
    expect(el.querySelector('form')).not.toBeNull();
    expect(el.querySelector('select')?.textContent).toContain('Bia (bia@x.com)');
  });

  it('hides the form from members who are not master', async () => {
    setup(2);
    const el = await render();
    expect(el.querySelector('form')).toBeNull();
    expect(el.textContent).toContain('Só o master da equipe pode criar issues.');
  });
});
