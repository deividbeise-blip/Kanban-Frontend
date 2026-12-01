import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { settle } from '../../../testing/settle';
import { AuthService } from '../../core/auth/auth.service';
import { Task } from '../../core/models/task.models';
import { Board } from './board';

const TASKS: Task[] = [
  { id: 1, title: 'A', description: null, status: 'To do', userId: 2, userName: 'Bia', teamId: 3 },
  { id: 2, title: 'B', description: 'x', status: 'Doing', userId: 2, userName: 'Bia', teamId: 3 },
  { id: 3, title: 'C', description: null, status: 'Done', userId: 1, userName: 'Ana', teamId: 3 },
];

describe('Board', () => {
  let backend: HttpTestingController;

  function setup(userId: number) {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: { user: signal({ id: userId }) } },
        { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ teamId: '3' })) } },
      ],
    });
    backend = TestBed.inject(HttpTestingController);
  }

  async function render() {
    const fixture = TestBed.createComponent(Board);
    fixture.detectChanges();
    backend.expectOne('/api/teams/mine').flush([{ id: 3, name: 'Time Azul', masterId: 1 }]);
    backend.expectOne('/api/tasks/team/3').flush(TASKS);
    await settle(fixture);
    return { fixture, el: fixture.nativeElement as HTMLElement };
  }

  it('puts each task in its status column and shows the team name', async () => {
    setup(1);
    const { el } = await render();

    expect(el.querySelector('h1')?.textContent).toContain('Time Azul');
    const count = (slug: string) =>
      el.querySelectorAll(`[data-testid="column-${slug}"] app-task-card`).length;
    expect([count('todo'), count('doing'), count('revision'), count('done')]).toEqual([1, 1, 0, 1]);
  });

  it('shows "Nova Issue" and edit/delete only for the master', async () => {
    setup(2);
    const { el } = await render();

    expect(el.textContent).not.toContain('Nova Issue');
    expect(el.querySelector('[aria-label^="Excluir"]')).toBeNull();
  });

  it('moves a task with PATCH and reloads the list', async () => {
    setup(2);
    const { fixture, el } = await render();
    const select = el.querySelector<HTMLSelectElement>('[data-testid="task-card-1"] select')!;
    select.value = 'Doing';
    select.dispatchEvent(new Event('change'));

    const patch = backend.expectOne('/api/tasks/1/status?status=Doing');
    expect(patch.request.method).toBe('PATCH');
    patch.flush({});
    await settle(fixture);
    backend.expectOne('/api/tasks/team/3').flush(TASKS);
  });
});
