export interface User {
  id: number;
  name: string;
  email: string;
  /** ISO 8601, ex.: '2026-11-30T14:05:00'. Pode vir null no primeiro acesso. */
  lastLoginAt: string | null;
}

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
}
