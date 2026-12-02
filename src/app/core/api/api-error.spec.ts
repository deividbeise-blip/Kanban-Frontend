import { HttpErrorResponse } from '@angular/common/http';
import { parseApiError } from './api-error';

describe('parseApiError', () => {
  it('reads message and field errors from the backend body', () => {
    const error = new HttpErrorResponse({
      status: 400,
      error: {
        timestamp: '2026-01-01T00:00:00',
        status: 400,
        error: 'Bad Request',
        message: 'Dados inválidos.',
        errors: { email: 'E-mail inválido.' },
      },
    });

    expect(parseApiError(error)).toEqual({
      status: 400,
      message: 'Dados inválidos.',
      fieldErrors: { email: 'E-mail inválido.' },
    });
  });

  it('falls back to a message by status when the body is not the expected format', () => {
    const error = new HttpErrorResponse({ status: 0, error: new ProgressEvent('error') });
    const parsed = parseApiError(error);

    expect(parsed.status).toBe(0);
    expect(parsed.message).toContain('Não foi possível conectar');
    expect(parsed.fieldErrors).toEqual({});
  });
});
