import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, test } from 'node:test';

const read = (relative: string) =>
  readFileSync(new URL(relative, import.meta.url), 'utf8')
    .replaceAll(/--[^\n]*/g, '')
    .replaceAll('\r', '');

const schema = read('../../supabase/schema.sql');
const config = read('../../supabase/config.toml');
const flat = (text: string) => text.replaceAll(/\s+/g, ' ');

const MFA_GATE = '(SELECT public.mfa_session_satisfied())';
const PROTECTED_TABLES = [
  'profiles',
  'fen_batches',
  'user_data',
  'history_cards',
  'user_security',
  'security_events',
  'rate_limit_ledger',
  'auth_audit_log'
];

function statements(pattern: RegExp): string[] {
  return (schema.match(pattern) ?? []).map(flat);
}

function functionSource(name: string): string {
  const start = schema.search(
    new RegExp(`CREATE OR REPLACE FUNCTION public\\.${name}\\(`)
  );
  assert.notEqual(start, -1, `public.${name} is not defined`);
  const rest = schema.slice(start + 1);
  const next = rest.search(/\nCREATE /);
  return flat(next === -1 ? rest : rest.slice(0, next));
}

function firstIndex(source: string, pattern: RegExp): number {
  const match = pattern.exec(source);
  assert.notEqual(match, null, `${pattern} not found`);
  return match?.index ?? -1;
}

describe('restrictive MFA policies', () => {
  const policies = statements(/CREATE POLICY[^;]+;/g);

  for (const table of PROTECTED_TABLES)
    test(`${table} has a restrictive authenticated policy gated on MFA`, () => {
      const onTable = policies.filter((policy) =>
        new RegExp(`\\bON public\\.${table}(?![\\w])`).test(policy)
      );
      const gated = onTable.filter(
        (policy) =>
          /\bAS RESTRICTIVE\b/.test(policy) &&
          /\bTO authenticated\b/.test(policy) &&
          policy.includes(MFA_GATE)
      );
      assert.equal(gated.length > 0, true, `no gating policy on ${table}`);
    });

  test('the gate function is defined', () => {
    assert.match(
      schema,
      /CREATE OR REPLACE FUNCTION public\.mfa_session_satisfied\(/
    );
  });
});

describe('history sync functions', () => {
  for (const name of ['push_history_cards', 'pull_history_cards'])
    test(`${name} checks MFA before touching history data`, () => {
      const source = functionSource(name);
      const gate = firstIndex(source, /mfa_session_satisfied\(\)/);
      const access = firstIndex(source, /public\.history_cards/);
      assert.equal(gate < access, true);
    });
});

describe('account deletion', () => {
  const source = () => functionSource('delete_own_account');

  test('requires aal2 when MFA is enabled', () => {
    assert.match(source(), /is_mfa_enabled\(\)/);
    assert.match(source(), /aal2/);
  });

  test('pins pg_temp in the search path', () => {
    assert.match(source(), /SET search_path\s*=\s*[^;]*\bpg_temp\b/);
  });
});

describe('recovery sessions', () => {
  test('verify_recovery_code records the recovery session', () => {
    assert.match(
      functionSource('verify_recovery_code'),
      /INSERT INTO public\.mfa_recovery_sessions/
    );
  });

  test('verify_recovery_code takes the session id from the JWT', () => {
    assert.match(
      functionSource('verify_recovery_code'),
      /auth\.jwt\(\)\s*->>\s*'session_id'|request\.jwt\.claims?[^;]*session_id/
    );
  });

  test('mfa_recovery_sessions has row level security enabled', () => {
    assert.match(
      flat(schema),
      /ALTER TABLE public\.mfa_recovery_sessions ENABLE ROW LEVEL SECURITY/
    );
  });

  test('mfa_recovery_sessions leaves the owner role exempt from row level security', () => {
    assert.doesNotMatch(
      flat(schema),
      /ALTER TABLE public\.mfa_recovery_sessions FORCE ROW LEVEL SECURITY/
    );
  });

  test('mfa_recovery_sessions is revoked from anon and authenticated', () => {
    const revokes = statements(
      /REVOKE[^;]*ON (?:TABLE )?public\.mfa_recovery_sessions\s+FROM[^;]*;/g
    );
    assert.equal(
      revokes.some(
        (revoke) => /\banon\b/.test(revoke) && /\bauthenticated\b/.test(revoke)
      ),
      true
    );
  });
});

describe('retired objects', () => {
  test('constant_time_eq is not created', () => {
    assert.doesNotMatch(
      schema,
      /CREATE (?:OR REPLACE )?FUNCTION public\.constant_time_eq\b/
    );
  });

  test('constant_time_eq is dropped', () => {
    assert.match(
      flat(schema),
      /DROP FUNCTION IF EXISTS public\.constant_time_eq\b/
    );
  });

  for (const name of ['register_trusted_device', 'is_device_trusted'])
    test(`${name} is dropped and not created`, () => {
      assert.doesNotMatch(
        schema,
        new RegExp(`CREATE (?:OR REPLACE )?FUNCTION public\\.${name}\\b`)
      );
      assert.match(
        flat(schema),
        new RegExp(`DROP FUNCTION IF EXISTS public\\.${name}\\b`)
      );
    });

  test('trusted_devices is dropped and not created', () => {
    assert.doesNotMatch(
      schema,
      /CREATE TABLE (?:IF NOT EXISTS )?public\.trusted_devices\b/
    );
    assert.match(
      flat(schema),
      /DROP TABLE IF EXISTS public\.trusted_devices\b/
    );
  });
});

describe('search cache exposure', () => {
  test('db_search_cache grants no SELECT to anon or authenticated', () => {
    const grants = statements(
      /GRANT[^;]*ON (?:TABLE )?public\.db_search_cache\s+TO[^;]*;/g
    );
    assert.deepEqual(
      grants.filter(
        (grant) =>
          /\bSELECT\b|\bALL\b/.test(grant) &&
          /\banon\b|\bauthenticated\b|\bpublic\b/.test(
            grant.replace(/ON (?:TABLE )?public\.db_search_cache/, '')
          )
      ),
      []
    );
  });

  test('db_search_cache has no public read policy', () => {
    assert.doesNotMatch(schema, /CREATE POLICY\s+"Allow public read access"/);
  });
});

describe('API exposure', () => {
  test('the Data API exposes only the public schema', () => {
    assert.match(config, /^schemas = \["public"\]$/m);
  });
});

describe('recovery code functions', () => {
  for (const name of ['generate_recovery_codes', 'verify_recovery_code'])
    test(`${name} can reach pgcrypto in the extensions schema`, () => {
      assert.match(
        functionSource(name),
        /SET search_path = public, extensions, pg_temp;/
      );
    });
});

describe('row policies', () => {
  test('every policy reads the user id once per query', () => {
    const policies = statements(/CREATE POLICY[^;]+;/g).filter((policy) =>
      policy.includes('auth.uid()')
    );
    assert.equal(policies.length, 16);
    for (const policy of policies)
      assert.doesNotMatch(policy, /(?<!SELECT )auth\.uid\(\)/);
  });
});

describe('visitor count', () => {
  test('only the service role can record a visit', () => {
    assert.equal(
      statements(/(?:GRANT|REVOKE)[^;]*record_visit[^;]*;/g).join(' '),
      'REVOKE EXECUTE ON FUNCTION public.record_visit(TEXT) FROM PUBLIC, anon, authenticated; ' +
        'GRANT EXECUTE ON FUNCTION public.record_visit(TEXT) TO service_role;'
    );
  });

  test('a closed day keeps nothing but its totals', () => {
    const table = flat(
      /CREATE TABLE IF NOT EXISTS analytics\.daily_visits \(([\s\S]*?)\n\);/.exec(
        schema
      )?.[1] ?? ''
    );
    assert.deepEqual(
      table
        .trim()
        .split(', ')
        .map((column) => column.split(' ')[0]),
      ['day', 'visitors', 'visits']
    );
  });

  for (const [job, call] of [
    ['close-visit-days', 'analytics.close_days'],
    ['prune-db-search-cache', 'public.prune_db_search_cache'],
    ['prune-search-rate-limit', 'public.prune_search_rate_limit'],
    ['prune-verified-ips', 'public.prune_verified_search_ips'],
    ['prune-auth-audit-log', 'public.prune_auth_audit_log']
  ] as const)
    test(`${job} is scheduled every day`, () => {
      assert.match(
        schema,
        new RegExp(
          `cron\\.schedule\\('${job}',\\s+'\\d+ \\d+ \\* \\* \\*',\\s+'SELECT ${call}\\(\\)'\\)`
        )
      );
    });
});
