import { TestBed } from '@angular/core/testing';
import { Task } from '../../core/models/task.models';
import { TaskCard } from './task-card';

const BASE: Task = {
  id: 1,
  title: 'Login',
  description: null,
  status: 'To do',
  userId: 2,
  userName: 'Bia Souza',
  teamId: 3,
};

describe('TaskCard', () => {
  async function render(task: Task) {
    const fixture = TestBed.createComponent(TaskCard);
    fixture.componentRef.setInput('task', task);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it('shows the assignee name and initials', async () => {
    const el = await render(BASE);
    expect(el.textContent).toContain('Bia Souza');
    expect(el.textContent).toContain('BS');
  });

  it('shows "Sem responsável" when the task has no assignee', async () => {
    const el = await render({ ...BASE, userId: null, userName: null });
    expect(el.textContent).toContain('Sem responsável');
  });
});
