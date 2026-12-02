import { CdkDrag, CdkDragDrop, CdkDropList } from '@angular/cdk/drag-drop';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { settle } from '../../../testing/settle';
import { AuthService } from '../../core/auth/auth.service';
import { FlashMessages } from '../../core/feedback/flash-messages';
import { Task, TaskStatus } from '../../core/models/task.models';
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

  it('goes back to /teams with a message when the user lost access (403)', async () => {
    setup(2);
    const router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    const fixture = TestBed.createComponent(Board);
    fixture.detectChanges();
    backend.expectOne('/api/teams/mine').flush([]);
    backend
      .expectOne('/api/tasks/team/3')
      .flush({ message: 'Acesso negado.' }, { status: 403, statusText: 'Forbidden' });
    await settle(fixture);

    expect(router.navigate).toHaveBeenCalledWith(['/teams']);
    expect(TestBed.inject(FlashMessages).consume()?.text).toBe(
      'Você não faz mais parte desta equipe.',
    );
  });

  describe('drag and drop', () => {
    // Evento falso no formato que o CDK entrega ao soltar um card em outra coluna.
    function dropEvent(task: Task, from: string, to: string) {
      return {
        item: { data: task },
        previousContainer: { data: from },
        container: { data: to },
      } as unknown as CdkDragDrop<TaskStatus, TaskStatus, Task>;
    }

    it('moves the card right away and rolls back when the backend refuses', async () => {
      setup(2);
      const { fixture, el } = await render();
      const columnOf = (id: number) =>
        el
          .querySelector(`[data-testid="task-card-${id}"]`)
          ?.closest('[data-testid^="column-"]')
          ?.getAttribute('data-testid');

      fixture.componentInstance['onDrop'](dropEvent(TASKS[0], 'To do', 'Revision'));
      await fixture.whenStable();
      expect(columnOf(1)).toBe('column-revision');

      backend
        .expectOne('/api/tasks/1/status?status=Revision')
        .flush({ message: 'Sem permissão.' }, { status: 403, statusText: 'Forbidden' });
      await settle(fixture);
      expect(columnOf(1)).toBe('column-todo');
      expect(el.textContent).toContain('Sem permissão.');
      backend.expectOne('/api/tasks/team/3').flush(TASKS);
    });

    it('ignores drops inside the same column', async () => {
      setup(1);
      const { fixture } = await render();
      fixture.componentInstance['onDrop'](dropEvent(TASKS[0], 'To do', 'To do'));
      backend.expectNone((req) => req.url.includes('/status'));
    });

    it('only lets the master drop into "Done"', async () => {
      setup(2);
      const { fixture } = await render();
      const canDrop = fixture.componentInstance['canDropInto'];
      const list = (data: TaskStatus) => ({ data }) as CdkDropList<TaskStatus>;

      expect(canDrop({} as CdkDrag<Task>, list('Done'))).toBe(false);
      expect(canDrop({} as CdkDrag<Task>, list('Revision'))).toBe(true);
    });
  });
});
