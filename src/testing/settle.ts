import { ComponentFixture } from '@angular/core/testing';

/**
 * Espera as Promises pendentes do componente (ex.: código depois de um `await` de HTTP)
 * terminarem e a tela ser redesenhada. Use depois de `req.flush(...)` nos testes.
 */
export async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve));
  await fixture.whenStable();
}
