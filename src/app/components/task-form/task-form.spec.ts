import { TestBed } from '@angular/core/testing';
import { Task } from '../../core/models/task.models';
import { TeamMember } from '../../core/models/team.models';
import { TaskForm } from './task-form';

const MEMBERS: TeamMember[] = [
  { id: 1, userId: 2, teamId: 3, joinedAt: '', userName: 'Bia', userEmail: 'bia@x.com' },
];
const TASK: Task = {
  id: 9,
  title: 'Login',
  description: null,
  status: 'Doing',
  userId: null,
  userName: null,
  teamId: 3,
};

describe('TaskForm', () => {
  async function render(task: Task) {
    const fixture = TestBed.createComponent(TaskForm);
    fixture.componentRef.setInput('members', MEMBERS);
    fixture.componentRef.setInput('task', task);
    await fixture.whenStable();
    return fixture;
  }

  it('asks the master to pick a new assignee when the task has none', async () => {
    const fixture = await render(TASK);
    const select = (fixture.nativeElement as HTMLElement).querySelector('select')!;

    expect(select.getAttribute('aria-invalid')).toBe('true');
    expect(fixture.nativeElement.textContent).toContain('Escolha um responsável');
  });

  it('also clears an assignee who is no longer a member', async () => {
    const fixture = await render({ ...TASK, userId: 99, userName: 'Ex-membro' });
    const saved = vi.fn();
    fixture.componentInstance.save.subscribe(saved);
    (fixture.nativeElement as HTMLElement)
      .querySelector('form')!
      .dispatchEvent(new Event('submit'));

    expect(saved).not.toHaveBeenCalled();
  });

  it('emits the chosen assignee', async () => {
    const fixture = await render(TASK);
    const saved = vi.fn();
    fixture.componentInstance.save.subscribe(saved);
    const el = fixture.nativeElement as HTMLElement;
    const select = el.querySelector('select')!;
    select.value = select.options[1].value;
    select.dispatchEvent(new Event('change'));
    el.querySelector('form')!.dispatchEvent(new Event('submit'));

    expect(saved).toHaveBeenCalledWith({ title: 'Login', description: null, userId: 2 });
  });
});
