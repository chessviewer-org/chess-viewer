import { type JsonValue, supabase } from '@/modules/auth/core/Supabase';
import { sanitizeCard } from '@/modules/history/store/historyMeta';

import type { SyncServer } from './cloudSyncEngine';

interface PushRow {
  out_id: number;
  out_status: string;
  out_version: number;
  out_card: unknown;
}

interface PullRow {
  out_version: number;
  out_seq: number;
  out_card: unknown;
}

export const supabaseServer: SyncServer = {
  async push(items) {
    const { data, error } = await supabase.rpc<PushRow[]>(
      'push_history_cards',
      { p_cards: items as unknown as JsonValue }
    );
    if (error) throw error;
    return (data ?? []).map((row) => ({
      id: Number(row.out_id),
      status:
        row.out_status === 'ok' || row.out_status === 'too-large'
          ? row.out_status
          : 'conflict',
      version: Number(row.out_version),
      card: row.out_card ? sanitizeCard(row.out_card) : null
    }));
  },
  async pull(since, limit) {
    const { data, error } = await supabase.rpc<PullRow[]>(
      'pull_history_cards',
      { p_since: since, p_limit: limit }
    );
    if (error) throw error;
    return (data ?? []).map((row) => ({
      card: sanitizeCard(row.out_card),
      version: Number(row.out_version),
      seq: Number(row.out_seq)
    }));
  }
};
