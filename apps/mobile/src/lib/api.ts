import { getApiUrl } from './config';
import { getSessionToken } from './session';

export class ApiError extends Error {
  readonly status: number;
  readonly code?: string;

  constructor(status: number, message: string, code?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

type ApiOptions = Omit<RequestInit, 'body'> & {
  body?: unknown;
};

const API_TIMEOUT_MS = 8000;

export async function apiFetch<T>(path: string, options: ApiOptions = {}): Promise<T> {
  const { body, ...rest } = options;
  const headers = new Headers(rest.headers);
  const token = getSessionToken();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), API_TIMEOUT_MS);

  if (body !== undefined) {
    headers.set('Content-Type', 'application/json');
  }

  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  try {
    const response = await fetch(`${getApiUrl()}${path}`, {
      ...rest,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });

    const text = await response.text();
    let data: unknown = null;

    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = null;
    }

    if (!response.ok) {
      const errorBody = data as { error?: { message?: string; code?: string } } | null;
      throw new ApiError(
        response.status,
        errorBody?.error?.message ?? `La API respondió ${response.status}.`,
        errorBody?.error?.code,
      );
    }

    return data as T;
  } catch (error) {
    if (error instanceof ApiError) throw error;

    if (
      controller.signal.aborted ||
      (error instanceof Error && error.name === 'AbortError') ||
      error instanceof TypeError
    ) {
      throw new ApiError(
        0,
        'No se pudo conectar con el servidor. Revisa que la API esté encendida, la URL configurada y el firewall.',
      );
    }

    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

export function getErrorMessage(error: unknown) {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;
  return 'Ocurrió un error inesperado.';
}
