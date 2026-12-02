/** Corpo de erro padrão do backend (Spring). `errors` só vem em 400 de validação. */
export interface ApiErrorBody {
  timestamp: string;
  status: number;
  error: string;
  message: string;
  errors?: Record<string, string>;
}
