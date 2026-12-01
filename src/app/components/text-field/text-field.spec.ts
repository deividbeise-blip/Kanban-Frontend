import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { TextField } from './text-field';

@Component({
  imports: [TextField, ReactiveFormsModule],
  template: `<app-text-field label="E-mail" [formControl]="control" [error]="error()" />`,
})
class Host {
  readonly control = new FormControl('inicial');
  readonly error = signal<string | null>(null);
}

describe('TextField', () => {
  it('links the label to the input and syncs value with the form control', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const input = el.querySelector('input')!;
    const label = el.querySelector('label')!;

    expect(label.htmlFor).toBe(input.id);
    expect(input.value).toBe('inicial');

    input.value = 'novo@email.com';
    input.dispatchEvent(new Event('input'));
    expect(fixture.componentInstance.control.value).toBe('novo@email.com');
  });

  it('marks the input as invalid and describes it with the error', async () => {
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.error.set('E-mail inválido.');
    await fixture.whenStable();
    const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
    const errorId = input.getAttribute('aria-describedby')!;

    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(fixture.nativeElement.querySelector(`#${errorId}`).textContent).toContain(
      'E-mail inválido.',
    );
  });
});
