import { safeJSONParse } from '@chessviewer-org/chess-viewer';

import { logger } from '@/shared/utils/logger';

import type { JsonValue, PostgrestError, Session } from './types';

function readField(body: unknown, key: string): string | undefined {
  if (body && typeof body === 'object' && key in body) {
    const value = (body as Record<string, unknown>)[key];
    if (typeof value === 'string') return value;
  }
  return undefined;
}

export class FetchClient {
  constructor(
    public url: string,
    public anonKey: string
  ) {}

  private session: Session | null = null;

  setSession(session: Session | null) {
    this.session = session;
  }

  getSession(): Session | null {
    return this.session;
  }

  getHeaders(customHeaders?: Record<string, string>): Record<string, string> {
    const headers: Record<string, string> = {
      apikey: this.anonKey,
      'Content-Type': 'application/json',
      ...customHeaders
    };

    if (this.session?.access_token) {
      headers['Authorization'] = `Bearer ${this.session.access_token}`;
    } else {
      headers['Authorization'] = `Bearer ${this.anonKey}`;
    }

    return headers;
  }

  async request<T>(
    path: string,
    method: string,
    body?: JsonValue,
    customHeaders?: Record<string, string>
  ): Promise<{
    data: T | null;
    error: PostgrestError | null;
    response: Response;
  }> {
    try {
      const isAbsolute = path.startsWith('http');
      const fullUrl = isAbsolute ? path : `${this.url}${path}`;

      const response = await fetch(fullUrl, {
        method,
        headers: this.getHeaders(customHeaders),
        body: body ? JSON.stringify(body) : null
      });

      const isNoContent = response.status === 204;

      let data: unknown = null;
      if (!isNoContent) {
        const text = await response.text();
        if (text) {
          data = safeJSONParse<unknown>(text, text);
        }
      }

      if (!response.ok) {
        const errorMsg =
          readField(data, 'message') ??
          readField(data, 'error_description') ??
          readField(data, 'msg') ??
          'An error occurred';
        return {
          data: null,
          error: {
            message: errorMsg,
            status: response.status,
            code: readField(data, 'code') ?? '',
            details: readField(data, 'details') ?? '',
            hint: readField(data, 'hint') ?? ''
          },
          response
        };
      }

      return { data: data as T, error: null, response };
    } catch (err: unknown) {
      logger.error(`FetchClient error on ${method} ${path}:`, err);
      const message = err instanceof Error ? err.message : 'Network Error';
      return {
        data: null,
        error: { message, status: 0, code: '', details: '', hint: '' },
        response: new Response(null, { status: 0 })
      };
    }
  }

  get<T>(path: string, headers?: Record<string, string>) {
    return this.request<T>(path, 'GET', undefined, headers);
  }

  post<T>(path: string, body?: JsonValue, headers?: Record<string, string>) {
    return this.request<T>(path, 'POST', body, headers);
  }

  patch<T>(path: string, body?: JsonValue, headers?: Record<string, string>) {
    return this.request<T>(path, 'PATCH', body, headers);
  }

  delete<T>(path: string, body?: JsonValue, headers?: Record<string, string>) {
    return this.request<T>(path, 'DELETE', body, headers);
  }
}
