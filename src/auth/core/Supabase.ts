import { setHistoryOwner } from '@/shared/utils/historyOwner';
import { logger } from '@/shared/utils/logger';

import { AuthClient } from './AuthClient';
import { verifiedSession } from './authUtils';
import { FunctionsClient, RpcClient } from './edgeClients';
import { FetchClient } from './FetchClient';
import { PostgrestQueryBuilder } from './postgrest';
import type { JsonValue } from './types';

export {
  AuthClient,
  FetchClient,
  FunctionsClient,
  PostgrestQueryBuilder,
  RpcClient
};
export * from './types';

let supabaseUrl: string = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey: string =
  import.meta.env.VITE_SUPABASE_ANON_KEY || 'placeholder';

if (!supabaseUrl.startsWith('http://') && !supabaseUrl.startsWith('https://')) {
  logger.warn(
    'VITE_SUPABASE_URL is missing or invalid. Falling back to a placeholder URL.',
    'Authentication will not work until you configure your .env.local file with a valid URL (e.g., https://xxx.supabase.co).'
  );
  supabaseUrl = 'https://placeholder.supabase.co';
}

class SupabaseClient {
  private fetchClient: FetchClient;
  public auth: AuthClient;
  public functions: FunctionsClient;
  private rpcClient: RpcClient;

  constructor(url: string, key: string) {
    this.fetchClient = new FetchClient(url, key);
    this.auth = new AuthClient(this.fetchClient);
    this.functions = new FunctionsClient(this.fetchClient);
    this.rpcClient = new RpcClient(this.fetchClient);
  }

  from(table: string) {
    return new PostgrestQueryBuilder(this.fetchClient, table);
  }

  rpc<T = unknown>(fn: string, args?: JsonValue) {
    return this.rpcClient.call<T>(fn, args);
  }
}

export const supabase = new SupabaseClient(supabaseUrl, supabaseAnonKey);

supabase.auth.onAuthStateChange((_, session) =>
  setHistoryOwner(verifiedSession(session)?.user.id ?? null)
);

export function getAuthErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (error && typeof error === 'object' && 'message' in error) {
    return String((error as { message: unknown }).message);
  }
  return 'Authentication failed. Please try again.';
}
