import { HttpErrorResponse } from '@angular/common/http';
import { ApiErrorBody } from '../models/api-error.models';

/** Erro já "traduzido" para a tela: status, mensagem principal e erros por campo. */
export interface ApiError {
  /** 0 quando não houve resposta (backend fora do ar, sem internet). */
  status: number;
  message: string;
  fieldErrors: Record<string, string>;
}

const FALLBACK_BY_STATUS: Record<number, string> = {
  0: 'Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.',
  401: 'Sua sessão expirou. Entre novamente.',
  403: 'Você não tem permissão para fazer isso.',
  404: 'Não encontrado.',
  429: 'Muitas tentativas. Aguarde um pouco e tente novamente.',
};

const GENERIC = 'Algo deu errado. Tente novamente.';

function isApiErrorBody(body: unknown): body is ApiErrorBody {
  return typeof body === 'object' && body !== null && 'message' in body;
}

/**
 * Extrai `message` e `errors` do corpo de erro do backend:
 * { timestamp, status, error, message, errors?: { campo: mensagem } }.
 * Se o corpo não vier nesse formato, usa uma mensagem padrão pelo status HTTP.
 */
export function parseApiError(error: unknown): ApiError {
  if (!(error instanceof HttpErrorResponse)) {
    return { status: -1, message: GENERIC, fieldErrors: {} };
  }

  const body: unknown = error.error;
  const fallback = FALLBACK_BY_STATUS[error.status] ?? GENERIC;

  if (isApiErrorBody(body)) {
    return {
      status: error.status,
      message: body.message?.trim() || fallback,
      fieldErrors: body.errors ?? {},
    };
  }

  return { status: error.status, message: fallback, fieldErrors: {} };
}
