import { TestBed } from '@angular/core/testing';
import { GoogleAccountsId, GoogleIdentity } from './google-identity';

const SCRIPT_SELECTOR = 'script[src="https://accounts.google.com/gsi/client"]';

describe('GoogleIdentity', () => {
  afterEach(() => {
    document.querySelectorAll(SCRIPT_SELECTOR).forEach((s) => s.remove());
    delete window.google;
  });

  it('adds the official GIS script only once and resolves with google.accounts.id', async () => {
    const service = TestBed.inject(GoogleIdentity);
    const first = service.load();
    const second = service.load();
    expect(document.querySelectorAll(SCRIPT_SELECTOR).length).toBe(1);

    const api = { initialize: vi.fn() } as unknown as GoogleAccountsId;
    window.google = { accounts: { id: api } };
    document.querySelector<HTMLScriptElement>(SCRIPT_SELECTOR)!.onload!(new Event('load'));

    await expect(first).resolves.toBe(api);
    await expect(second).resolves.toBe(api);
  });

  it('rejects when the script fails to load and tries again on the next call', async () => {
    const service = TestBed.inject(GoogleIdentity);
    const failed = service.load();
    document.querySelector<HTMLScriptElement>(SCRIPT_SELECTOR)!.onerror!(new Event('error'));
    await expect(failed).rejects.toThrow('Could not load Google Identity Services.');
    expect(document.querySelector(SCRIPT_SELECTOR)).toBeNull();

    service.load();
    expect(document.querySelectorAll(SCRIPT_SELECTOR).length).toBe(1);
  });
});
