import type { FetchClient } from './FetchClient';
import type { JsonValue, PostgrestError } from './types';

export class FunctionsClient {
  constructor(private fetchClient: FetchClient) {}

  async invoke<T>(
    name: string,
    options?: { body?: JsonValue }
  ): Promise<{ data: T | null; error: PostgrestError | null }> {
    const { data, error } = await this.fetchClient.post<T>(
      `/functions/v1/${name}`,
      options?.body
    );
    return { data, error };
  }
}

export class RpcClient {
  constructor(private fetchClient: FetchClient) {}

  async call<T = unknown>(
    fn: string,
    args?: JsonValue
  ): Promise<{ data: T | null; error: PostgrestError | null }> {
    const { data, error } = await this.fetchClient.post<T>(
      `/rest/v1/rpc/${fn}`,
      args
    );
    return { data, error };
  }
}
