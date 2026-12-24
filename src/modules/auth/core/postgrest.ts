import type { FetchClient } from './FetchClient';
import type { JsonObject, PostgrestError, PostgrestResponse } from './types';

type Row = JsonObject;
type RowInput = Row | Row[];

class PostgrestFilterBuilder<T> {
  protected params = new URLSearchParams();

  constructor(
    protected fetchClient: FetchClient,
    protected table: string,
    protected method: 'GET' | 'POST' | 'DELETE',
    protected body?: RowInput,
    protected headers: Record<string, string> = {}
  ) {}

  withParams(params: URLSearchParams): this {
    params.forEach((value, key) => this.params.set(key, value));
    return this;
  }

  select(columns: string = '*') {
    this.method = 'GET';
    this.params.set('select', columns);
    return this;
  }

  eq(column: string, value: string | number | boolean) {
    this.params.append(column, `eq.${value}`);
    return this;
  }

  order(column: string, options?: { ascending?: boolean }) {
    const direction = (options?.ascending ?? true) ? 'asc' : 'desc';
    this.params.append('order', `${column}.${direction}.nullslast`);
    return this;
  }

  limit(count: number) {
    this.params.append('limit', count.toString());
    return this;
  }

  returns<U>() {
    const typed = new PostgrestFilterBuilder<U>(
      this.fetchClient,
      this.table,
      this.method,
      this.body,
      this.headers
    );
    typed.params = this.params;
    return typed;
  }

  async maybeSingle<U = T>(): Promise<PostgrestResponse<U>> {
    this.headers['Accept'] = 'application/json';

    if (this.method === 'GET' && !this.params.has('limit')) {
      this.params.set('limit', '1');
    }

    const { data, error, response } = await this.executeRequest<U[]>();

    if (error)
      return {
        data: null,
        error,
        status: response.status,
        statusText: response.statusText
      };

    return {
      data: (Array.isArray(data) ? data[0] : null) ?? null,
      error: null,
      status: response.status,
      statusText: response.statusText
    };
  }

  protected async executeRequest<U = T>(): Promise<{
    data: U | null;
    error: PostgrestError | null;
    response: Response;
  }> {
    const qs = this.params.toString();
    const path = `/rest/v1/${this.table}${qs ? `?${qs}` : ''}`;

    return this.fetchClient.request<U>(
      path,
      this.method,
      this.body,
      this.headers
    );
  }

  then<TResult1 = PostgrestResponse<T>, TResult2 = never>(
    onfulfilled?:
      | ((value: PostgrestResponse<T>) => TResult1 | PromiseLike<TResult1>)
      | undefined
      | null,
    onrejected?:
      | ((reason: unknown) => TResult2 | PromiseLike<TResult2>)
      | undefined
      | null
  ): Promise<TResult1 | TResult2> {
    return this.executeRequest<T>()
      .then(({ data, error, response }): PostgrestResponse<T> => ({
        data,
        error,
        status: response.status
      }))
      .then(onfulfilled, onrejected);
  }
}

export class PostgrestQueryBuilder {
  constructor(
    private fetchClient: FetchClient,
    private table: string
  ) {}

  select(columns: string = '*') {
    return new PostgrestFilterBuilder<Row[]>(
      this.fetchClient,
      this.table,
      'GET'
    ).select(columns);
  }

  upsert(values: RowInput, options?: { onConflict?: string }) {
    const headers: Record<string, string> = {
      Prefer: 'resolution=merge-duplicates'
    };

    const builder = new PostgrestFilterBuilder<Row>(
      this.fetchClient,
      this.table,
      'POST',
      values,
      headers
    );
    if (options?.onConflict) {
      const params = new URLSearchParams();
      params.set('on_conflict', options.onConflict);
      builder.withParams(params);
    }
    return builder;
  }

  delete() {
    const headers: Record<string, string> = { Prefer: 'return=representation' };
    return new PostgrestFilterBuilder<Row>(
      this.fetchClient,
      this.table,
      'DELETE',
      undefined,
      headers
    );
  }
}
