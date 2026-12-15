import type { FetchClient } from './FetchClient';
import type { JsonObject, PostgrestError, PostgrestResponse } from './types';

type Row = JsonObject;
type RowInput = Row | Row[];

class PostgrestFilterBuilder<T> {
  protected params = new URLSearchParams();

  constructor(
    protected fetchClient: FetchClient,
    protected table: string,
    protected method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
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

  order(
    column: string,
    options?: { ascending?: boolean; nullsFirst?: boolean }
  ) {
    const asc = options?.ascending ?? true;
    const nulls = options?.nullsFirst ? 'nullsfirst' : 'nullslast';
    this.params.append('order', `${column}.${asc ? 'asc' : 'desc'}.${nulls}`);
    return this;
  }

  limit(count: number) {
    this.params.append('limit', count.toString());
    return this;
  }

  returns<U>() {
    return this as unknown as PostgrestFilterBuilder<U>;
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

    if (Array.isArray(data) && data.length > 0) {
      return {
        data: (data[0] !== undefined ? data[0] : null) as U | null,
        error: null,
        status: response.status,
        statusText: response.statusText
      };
    }

    return {
      data: null,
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
    return this.executeRequest<T>().then((res) => {
      const value: PostgrestResponse<T> = {
        data: res.data,
        error: res.error,
        status: res.response.status
      };
      return onfulfilled ? onfulfilled(value) : (value as unknown as TResult1);
    }, onrejected);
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

  insert(
    values: RowInput,
    options?: { returning?: 'minimal' | 'representation' }
  ) {
    const headers: Record<string, string> = {};
    if (options?.returning === 'minimal') headers['Prefer'] = 'return=minimal';
    else headers['Prefer'] = 'return=representation';

    return new PostgrestFilterBuilder<Row>(
      this.fetchClient,
      this.table,
      'POST',
      values,
      headers
    );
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

  update(values: Row) {
    const headers: Record<string, string> = { Prefer: 'return=representation' };
    return new PostgrestFilterBuilder<Row>(
      this.fetchClient,
      this.table,
      'PATCH',
      values,
      headers
    );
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
