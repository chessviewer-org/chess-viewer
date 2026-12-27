# Database

The Supabase project behind optional accounts, database search and the visitor count. `supabase/schema.sql` is the single source of truth: change that file, never the live database by hand.

---

## Apply the Schema

The file runs in one transaction and can be applied again at any time. If a statement fails, nothing changes.

1. Make a [backup](#backups).
2. Open **SQL Editor** in the Supabase dashboard, paste `supabase/schema.sql` and run it.
3. Open **Advisors → Security** and press **Rerun linter**. Warnings about functions that signed-in users can execute are expected for `delete_own_account`, `generate_recovery_codes`, `verify_recovery_code`, `refresh_security_session`, `push_history_cards`, `is_mfa_enabled` and `mfa_session_satisfied`: the app or its row policies call them, and each one works only on the caller's own data.

## Deploy the Edge Functions

```bash
supabase functions deploy record-visit --use-api
```

The functions read `IP_HASH_SECRET`, `SESSION_HASH_SECRET`, `PROXY_SHARED_SECRET` and `TURNSTILE_SECRET_KEY` from the function secrets. `record-visit` accepts requests only from `https://chessvision.org`; change `SITE_ORIGIN` when the domain changes.

---

## Scheduled Jobs

`pg_cron` runs these jobs. Times are UTC.

| Job                       | Time  | Effect                                                      |
| ------------------------- | ----- | ----------------------------------------------------------- |
| `close-visit-days`        | 00:10 | Writes daily totals, deletes visitor hashes and the day key |
| `prune-db-search-cache`   | 03:20 | Deletes search results older than 7 days                    |
| `prune-search-rate-limit` | 03:25 | Deletes request counters unused for 2 days                  |
| `prune-verified-ips`      | 03:30 | Deletes hashed search verifications unused for 180 days     |
| `prune-auth-audit-log`    | 03:35 | Deletes account audit entries older than 180 days           |
| `prune-cron-history`      | 03:40 | Deletes job run records older than 14 days                  |

Check the last runs:

```sql
SELECT j.jobname, r.status, r.return_message, r.end_time
FROM cron.job_run_details r JOIN cron.job j USING (jobid)
ORDER BY r.end_time DESC LIMIT 20;
```

---

## Visitor Count

```sql
SELECT * FROM analytics.visits ORDER BY day DESC;
```

`visitors` is the number of different networks on that UTC day, `visits` the number of times the site was opened (at most 100 per visitor). `complete` is false for the current day.

How a visit is counted:

1. The browser sends one empty request when the page is first visible. Automated browsers are skipped.
2. The Edge Function hashes the network address with a secret. IPv6 addresses are shortened to their /64 network, because one device changes its address inside it.
3. The database hashes that value again with a random key made for the day and stores only the result.
4. After midnight UTC the day becomes one row of totals. Its hashes and key are deleted.

People behind one public address count as one visitor. Do not add up `visitors` of several days as people: the same person is counted again each day.

---

## Backups

The free Supabase plan has no automatic backups. Make one before every schema change and once a week. Copy the **Session pooler** connection string from **Connect** in the dashboard:

```bash
read -rs DATABASE_URL && export DATABASE_URL
pg_dump "$DATABASE_URL" --schema=public --schema=auth --schema=analytics \
  --exclude-table-data=analytics.day_keys \
  --exclude-table-data=analytics.open_day_visitors \
  --format=custom --file="$HOME/chessviewer-$(date +%F).dump"
unset DATABASE_URL
```

The file contains account data and password hashes. Keep it encrypted and outside the repository.

---

_Last updated: December 2026_
