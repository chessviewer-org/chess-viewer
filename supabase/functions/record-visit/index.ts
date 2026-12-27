// ANONYMOUS VISITOR COUNT. THE IP ADDRESS IS NEVER STORED OR LOGGED HERE.
// IT IS HASHED WITH A SECRET, THEN THE DATABASE HASHES IT AGAIN WITH A RANDOM KEY
// THAT CHANGES EVERY DAY. AFTER MIDNIGHT UTC THE KEY AND ALL HASHES ARE DELETED.
// ONLY THREE VALUES REMAIN: DATE, NUMBER OF VISITORS, NUMBER OF VISITS.
import { getClientIp, hashIp, isFromTrustedProxy } from '../_shared/ipGate.ts';
import { isAutomated, visitorNetwork } from './visitor.ts';

const SITE_ORIGIN = 'https://chessvision.org';

function empty(status: number): Response {
  return new Response(null, { status });
}

async function recordVisit(networkHash: string): Promise<boolean> {
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  const res = await fetch(
    `${Deno.env.get('SUPABASE_URL')}/rest/v1/rpc/record_visit`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: key,
        Authorization: `Bearer ${key}`
      },
      body: JSON.stringify({ p_network_hash: networkHash })
    }
  );
  await res.body?.cancel();
  if (!res.ok) console.error('Visit was not recorded:', res.status);
  return res.ok;
}

Deno.serve(async (req: Request) => {
  if (req.method !== 'POST') return empty(405);
  if (!isFromTrustedProxy(req) || req.headers.get('origin') !== SITE_ORIGIN)
    return empty(403);
  if (isAutomated(req.headers.get('user-agent'))) return empty(204);

  const network = visitorNetwork(getClientIp(req) ?? '');
  if (!network) return empty(400);

  try {
    const recorded = await recordVisit(await hashIp(`visit:${network}`));
    return empty(recorded ? 204 : 502);
  } catch (err) {
    console.error('Visit was not recorded:', err);
    return empty(502);
  }
});
