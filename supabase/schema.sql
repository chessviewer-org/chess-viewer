BEGIN;

CREATE SCHEMA IF NOT EXISTS extensions;
CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;
CREATE EXTENSION IF NOT EXISTS pg_cron;

CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    new.updated_at = NOW();
    RETURN new;
END;
$$ LANGUAGE plpgsql
   SECURITY INVOKER
   SET search_path = public, pg_temp;

REVOKE EXECUTE ON FUNCTION public.handle_updated_at() FROM PUBLIC, anon, authenticated;

DROP FUNCTION IF EXISTS public.constant_time_eq(TEXT, TEXT);

CREATE OR REPLACE FUNCTION public.validate_fen_list(arr TEXT[])
RETURNS BOOLEAN AS $$
DECLARE
    el TEXT;
BEGIN
    IF arr IS NULL THEN
        RETURN TRUE;
    END IF;
    IF array_length(arr, 1) IS NOT NULL AND array_length(arr, 1) > 500 THEN
        RETURN FALSE;
    END IF;
    FOREACH el IN ARRAY arr LOOP
        IF el IS NULL OR char_length(el) = 0 OR char_length(el) > 100 THEN
            RETURN FALSE;
        END IF;
    END LOOP;
    RETURN TRUE;
END;
$$ LANGUAGE plpgsql
   IMMUTABLE
   SET search_path = public, pg_temp;

CREATE OR REPLACE FUNCTION public.validate_backup_codes(arr TEXT[])
RETURNS BOOLEAN AS $$
DECLARE
    el TEXT;
BEGIN
    IF arr IS NULL THEN
        RETURN TRUE;
    END IF;
    IF array_length(arr, 1) IS NOT NULL AND array_length(arr, 1) > 10 THEN
        RETURN FALSE;
    END IF;
    FOREACH el IN ARRAY arr LOOP
        IF el IS NULL OR char_length(el) = 0 OR char_length(el) > 255 THEN
            RETURN FALSE;
        END IF;
    END LOOP;
    RETURN TRUE;
END;
$$ LANGUAGE plpgsql
   IMMUTABLE
   SET search_path = public, pg_temp;

CREATE TABLE IF NOT EXISTS public.profiles (
    id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id      UUID        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    email        TEXT        CHECK (email IS NULL OR char_length(email) <= 320),
    display_name TEXT        CHECK (display_name IS NULL OR char_length(display_name) <= 100),
    avatar_url   TEXT        CHECK (avatar_url IS NULL OR char_length(avatar_url) <= 2048),
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id)
);

DROP INDEX IF EXISTS public.idx_profiles_user_id;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
CREATE POLICY "Users can view own profile"
    ON public.profiles FOR SELECT TO authenticated
    USING ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
CREATE POLICY "Users can insert own profile"
    ON public.profiles FOR INSERT TO authenticated
    WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
    ON public.profiles FOR UPDATE TO authenticated
    USING ((SELECT auth.uid()) = user_id)
    WITH CHECK ((SELECT auth.uid()) = user_id);

DROP TRIGGER IF EXISTS set_profiles_updated_at ON public.profiles;
CREATE TRIGGER set_profiles_updated_at
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TABLE IF NOT EXISTS public.fen_batches (
    id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    name        TEXT        NOT NULL DEFAULT 'Untitled Batch'
                            CHECK (char_length(name) <= 255),
    fen_list    TEXT[]      NOT NULL DEFAULT '{}'
                            CHECK (public.validate_fen_list(fen_list)),
    description TEXT        CHECK (description IS NULL OR char_length(description) <= 1000),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_fen_batches_user_id ON public.fen_batches(user_id);

ALTER TABLE public.fen_batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fen_batches FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own fen_batches" ON public.fen_batches;
CREATE POLICY "Users can view own fen_batches"
    ON public.fen_batches FOR SELECT TO authenticated
    USING ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can insert own fen_batches" ON public.fen_batches;
CREATE POLICY "Users can insert own fen_batches"
    ON public.fen_batches FOR INSERT TO authenticated
    WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can update own fen_batches" ON public.fen_batches;
CREATE POLICY "Users can update own fen_batches"
    ON public.fen_batches FOR UPDATE TO authenticated
    USING ((SELECT auth.uid()) = user_id)
    WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can delete own fen_batches" ON public.fen_batches;
CREATE POLICY "Users can delete own fen_batches"
    ON public.fen_batches FOR DELETE TO authenticated
    USING ((SELECT auth.uid()) = user_id);

DROP TRIGGER IF EXISTS set_fen_batches_updated_at ON public.fen_batches;
CREATE TRIGGER set_fen_batches_updated_at
    BEFORE UPDATE ON public.fen_batches
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TABLE IF NOT EXISTS public.user_security (
    id                     UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id                UUID        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    last_verified_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    backup_codes           TEXT[]      NOT NULL DEFAULT '{}'
                           CHECK (public.validate_backup_codes(backup_codes)),
    created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id)
);

ALTER TABLE public.user_security DROP COLUMN IF EXISTS last_refresh_attempt;
ALTER TABLE public.user_security DROP COLUMN IF EXISTS refresh_count;
ALTER TABLE public.user_security DROP COLUMN IF EXISTS failed_backup_attempts;
ALTER TABLE public.user_security DROP COLUMN IF EXISTS last_backup_attempt;

DROP FUNCTION IF EXISTS public.enable_tfa(TEXT);
DROP FUNCTION IF EXISTS public.handle_new_user_security();
ALTER TABLE public.user_security DROP COLUMN IF EXISTS tfa_secret;
ALTER TABLE public.user_security DROP COLUMN IF EXISTS tfa_enabled;

DROP INDEX IF EXISTS public.idx_user_security_user_id;

ALTER TABLE public.user_security ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own security data" ON public.user_security;
CREATE POLICY "Users can view own security data"
    ON public.user_security FOR SELECT TO authenticated
    USING ((SELECT auth.uid()) = user_id);

REVOKE INSERT, UPDATE, DELETE ON public.user_security FROM anon, authenticated;

DROP TRIGGER IF EXISTS set_user_security_updated_at ON public.user_security;
CREATE TRIGGER set_user_security_updated_at
    BEFORE UPDATE ON public.user_security
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TABLE IF NOT EXISTS public.security_events (
    id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    event_type  TEXT        NOT NULL
                CHECK (event_type IN (
                    'SECURITY_REFRESH',
                    'RECOVERY_CODES_GENERATED',
                    'RECOVERY_CODE_SUCCESS',
                    'RECOVERY_CODE_FAILURE',
                    'MFA_ENABLED',
                    'MFA_DISABLED',
                    'LOGIN_SUCCESS',
                    'LOGIN_FAILURE',
                    'PASSWORD_CHANGE'
                )),
    metadata    JSONB       NOT NULL DEFAULT '{}',
    ip_address  TEXT        CHECK (ip_address IS NULL OR char_length(ip_address) <= 45),  -- IPv6 max 45
    user_agent  TEXT        CHECK (user_agent IS NULL OR char_length(user_agent) <= 512),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_security_events_user_id ON public.security_events(user_id);
CREATE INDEX IF NOT EXISTS idx_security_events_type    ON public.security_events(event_type);
CREATE INDEX IF NOT EXISTS idx_security_events_created ON public.security_events(created_at DESC);

ALTER TABLE public.security_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own security events" ON public.security_events;
CREATE POLICY "Users can view own security events"
    ON public.security_events FOR SELECT TO authenticated
    USING ((SELECT auth.uid()) = user_id);

REVOKE INSERT, UPDATE, DELETE ON public.security_events FROM anon, authenticated;

CREATE TABLE IF NOT EXISTS public.user_data (
    id         UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id    UUID        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    key        TEXT        NOT NULL CHECK (char_length(key) <= 255),
    value      TEXT        NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, key)
);

ALTER TABLE public.user_data
    DROP CONSTRAINT IF EXISTS user_data_value_check,
    ADD CONSTRAINT user_data_value_check CHECK (char_length(value) <= 1000000);

CREATE INDEX IF NOT EXISTS idx_user_data_user_id ON public.user_data(user_id);

ALTER TABLE public.user_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_data FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own data" ON public.user_data;
CREATE POLICY "Users can view own data"
    ON public.user_data FOR SELECT TO authenticated
    USING ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can insert own data" ON public.user_data;
CREATE POLICY "Users can insert own data"
    ON public.user_data FOR INSERT TO authenticated
    WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can update own data" ON public.user_data;
CREATE POLICY "Users can update own data"
    ON public.user_data FOR UPDATE TO authenticated
    USING ((SELECT auth.uid()) = user_id)
    WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can delete own data" ON public.user_data;
CREATE POLICY "Users can delete own data"
    ON public.user_data FOR DELETE TO authenticated
    USING ((SELECT auth.uid()) = user_id);

DROP TRIGGER IF EXISTS set_user_data_updated_at ON public.user_data;
CREATE TRIGGER set_user_data_updated_at
    BEFORE UPDATE ON public.user_data
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE SEQUENCE IF NOT EXISTS public.history_cards_seq;

CREATE TABLE IF NOT EXISTS public.history_cards (
    user_id    UUID        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    card_id    BIGINT      NOT NULL,
    card       JSONB       NOT NULL,
    version    BIGINT      NOT NULL DEFAULT 1 CHECK (version > 0),
    seq        BIGINT      NOT NULL DEFAULT nextval('public.history_cards_seq'),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (user_id, card_id),
    CONSTRAINT history_cards_card_object CHECK (jsonb_typeof(card) = 'object'),
    CONSTRAINT history_cards_card_size CHECK (octet_length(card::text) <= 4194304)
);

CREATE INDEX IF NOT EXISTS idx_history_cards_user_seq
    ON public.history_cards(user_id, seq);

ALTER TABLE public.history_cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.history_cards FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own history cards" ON public.history_cards;
CREATE POLICY "Users can view own history cards"
    ON public.history_cards FOR SELECT TO authenticated
    USING ((SELECT auth.uid()) = user_id);

REVOKE INSERT, UPDATE, DELETE ON public.history_cards FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.push_history_cards(p_cards JSONB)
RETURNS TABLE (
    out_id      BIGINT,
    out_status  TEXT,
    out_version BIGINT,
    out_seq     BIGINT,
    out_card    JSONB
) AS $$
DECLARE
    v_user UUID := auth.uid();
    v_item JSONB;
    v_id   BIGINT;
    v_base BIGINT;
    v_card JSONB;
BEGIN
    IF v_user IS NULL THEN
        RAISE EXCEPTION 'Not authenticated' USING ERRCODE = '42501';
    END IF;
    IF NOT public.mfa_session_satisfied() THEN
        RAISE EXCEPTION 'MFA verification required.' USING ERRCODE = '42501';
    END IF;
    IF jsonb_typeof(p_cards) IS DISTINCT FROM 'array'
       OR jsonb_array_length(p_cards) > 100 THEN
        RAISE EXCEPTION 'Invalid history batch' USING ERRCODE = '22023';
    END IF;

    PERFORM pg_advisory_xact_lock(hashtextextended(v_user::TEXT, 0));

    FOR v_item IN SELECT value FROM jsonb_array_elements(p_cards) LOOP
        IF jsonb_typeof(v_item) IS DISTINCT FROM 'object'
           OR jsonb_typeof(v_item->'id') IS DISTINCT FROM 'number'
           OR jsonb_typeof(v_item->'base') IS DISTINCT FROM 'number'
           OR jsonb_typeof(v_item->'card') IS DISTINCT FROM 'object' THEN
            RAISE EXCEPTION 'Invalid history card' USING ERRCODE = '22023';
        END IF;

        v_id   := (v_item->>'id')::BIGINT;
        v_base := (v_item->>'base')::BIGINT;
        v_card := v_item->'card';

        IF (v_card->>'id') IS DISTINCT FROM v_id::TEXT OR v_base < 0 THEN
            RAISE EXCEPTION 'Invalid history card' USING ERRCODE = '22023';
        END IF;

        out_id := v_id;
        out_card := NULL;

        IF octet_length(v_card::TEXT) > 4194304 THEN
            out_status := 'too-large';
            out_version := NULL;
            out_seq := NULL;
            RETURN NEXT;
            CONTINUE;
        END IF;

        IF v_base = 0 THEN
            INSERT INTO public.history_cards (user_id, card_id, card)
            VALUES (v_user, v_id, v_card)
            ON CONFLICT (user_id, card_id) DO NOTHING
            RETURNING version, seq INTO out_version, out_seq;
        ELSE
            UPDATE public.history_cards h
            SET card       = v_card,
                version    = h.version + 1,
                seq        = nextval('public.history_cards_seq'),
                updated_at = NOW()
            WHERE h.user_id = v_user
              AND h.card_id = v_id
              AND h.version = v_base
            RETURNING h.version, h.seq INTO out_version, out_seq;
        END IF;

        IF FOUND THEN
            out_status := 'ok';
        ELSE
            SELECT h.version, h.seq, h.card
            INTO out_version, out_seq, out_card
            FROM public.history_cards h
            WHERE h.user_id = v_user AND h.card_id = v_id;

            IF FOUND THEN
                out_status := 'conflict';
            ELSE
                INSERT INTO public.history_cards (user_id, card_id, card)
                VALUES (v_user, v_id, v_card)
                RETURNING version, seq INTO out_version, out_seq;
                out_status := 'ok';
            END IF;
        END IF;

        RETURN NEXT;
    END LOOP;
END;
$$ LANGUAGE plpgsql
   SECURITY DEFINER
   SET search_path = public, pg_temp;

CREATE OR REPLACE FUNCTION public.pull_history_cards(
    p_since BIGINT,
    p_limit INT DEFAULT 500
)
RETURNS TABLE (
    out_id      BIGINT,
    out_version BIGINT,
    out_seq     BIGINT,
    out_card    JSONB
) AS $$
BEGIN
    IF NOT public.mfa_session_satisfied() THEN
        RAISE EXCEPTION 'MFA verification required.' USING ERRCODE = '42501';
    END IF;
    RETURN QUERY
    SELECT h.card_id, h.version, h.seq, h.card
    FROM public.history_cards h
    WHERE h.user_id = auth.uid()
      AND h.seq > GREATEST(COALESCE(p_since, 0), 0)
    ORDER BY h.seq
    LIMIT LEAST(GREATEST(COALESCE(p_limit, 500), 1), 1000);
END;
$$ LANGUAGE plpgsql
   STABLE
   SECURITY INVOKER
   SET search_path = public, pg_temp;

REVOKE ALL ON FUNCTION public.push_history_cards(JSONB) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.pull_history_cards(BIGINT, INT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.push_history_cards(JSONB) TO authenticated;
GRANT EXECUTE ON FUNCTION public.pull_history_cards(BIGINT, INT) TO authenticated;

CREATE TABLE IF NOT EXISTS public.rate_limit_ledger (
    id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id      UUID        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    action       TEXT        NOT NULL CHECK (char_length(action) <= 64),
    window_start TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    attempt_count INT        NOT NULL DEFAULT 0 CHECK (attempt_count >= 0),
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, action)
);

DROP INDEX IF EXISTS public.idx_rate_limit_user_action;

ALTER TABLE public.rate_limit_ledger ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own rate limits" ON public.rate_limit_ledger;
CREATE POLICY "Users can view own rate limits"
    ON public.rate_limit_ledger FOR SELECT TO authenticated
    USING ((SELECT auth.uid()) = user_id);

REVOKE INSERT, UPDATE, DELETE ON public.rate_limit_ledger FROM anon, authenticated;

DROP TRIGGER IF EXISTS set_rate_limit_updated_at ON public.rate_limit_ledger;
CREATE TRIGGER set_rate_limit_updated_at
    BEFORE UPDATE ON public.rate_limit_ledger
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE OR REPLACE FUNCTION public.check_rate_limit(
    p_action       TEXT,
    p_max_attempts INT,
    p_window       INTERVAL
)
RETURNS BOOLEAN AS $$
DECLARE
    ledger         public.rate_limit_ledger;
    window_expired BOOLEAN;
    new_count      INT;
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Not authenticated';
    END IF;

    INSERT INTO public.rate_limit_ledger (user_id, action, window_start, attempt_count)
    VALUES (auth.uid(), p_action, NOW(), 0)
    ON CONFLICT (user_id, action) DO NOTHING;

    SELECT * INTO ledger
    FROM public.rate_limit_ledger
    WHERE user_id = auth.uid() AND action = p_action
    FOR UPDATE;

    window_expired := (ledger.window_start < (NOW() - p_window));

    IF window_expired THEN
        new_count := 1;
        UPDATE public.rate_limit_ledger
        SET window_start  = NOW(),
            attempt_count = 1,
            updated_at    = NOW()
        WHERE user_id = auth.uid() AND action = p_action;
    ELSE
        new_count := ledger.attempt_count + 1;
        UPDATE public.rate_limit_ledger
        SET attempt_count = new_count,
            updated_at    = NOW()
        WHERE user_id = auth.uid() AND action = p_action;
    END IF;

    RETURN new_count <= p_max_attempts;
END;
$$ LANGUAGE plpgsql
   SECURITY DEFINER
   SET search_path = public, pg_temp;

CREATE OR REPLACE FUNCTION public.is_rate_limited(
    p_action       TEXT,
    p_max_attempts INT,
    p_window       INTERVAL
)
RETURNS BOOLEAN AS $$
DECLARE
    ledger public.rate_limit_ledger;
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Not authenticated';
    END IF;

    SELECT * INTO ledger
    FROM public.rate_limit_ledger
    WHERE user_id = auth.uid() AND action = p_action;

    IF NOT FOUND THEN
        RETURN FALSE;
    END IF;

    IF ledger.window_start < (NOW() - p_window) THEN
        RETURN FALSE;
    END IF;

    RETURN ledger.attempt_count >= p_max_attempts;
END;
$$ LANGUAGE plpgsql
   SECURITY DEFINER
   SET search_path = public, pg_temp;

CREATE TABLE IF NOT EXISTS public.auth_audit_log (
    id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID        REFERENCES auth.users(id) ON DELETE SET NULL,
    action      TEXT        NOT NULL CHECK (char_length(action) <= 64),
    succeeded   BOOLEAN     NOT NULL,
    metadata    JSONB       NOT NULL DEFAULT '{}',
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_auth_audit_user    ON public.auth_audit_log(user_id);
CREATE INDEX IF NOT EXISTS idx_auth_audit_created ON public.auth_audit_log(created_at DESC);

ALTER TABLE public.auth_audit_log ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own audit log" ON public.auth_audit_log;
CREATE POLICY "Users can view own audit log"
    ON public.auth_audit_log FOR SELECT TO authenticated
    USING ((SELECT auth.uid()) = user_id);

REVOKE INSERT, UPDATE, DELETE ON public.auth_audit_log FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.record_audit(
    p_action    TEXT,
    p_succeeded BOOLEAN,
    p_metadata  JSONB DEFAULT '{}'
)
RETURNS VOID AS $$
BEGIN
    INSERT INTO public.auth_audit_log (user_id, action, succeeded, metadata)
    VALUES (auth.uid(), p_action, p_succeeded, COALESCE(p_metadata, '{}'::jsonb));
END;
$$ LANGUAGE plpgsql
   SECURITY DEFINER
   SET search_path = public, pg_temp;

CREATE OR REPLACE FUNCTION public.prune_auth_audit_log(retain INTERVAL DEFAULT INTERVAL '180 days')
RETURNS INT AS $$
DECLARE
    deleted INT;
BEGIN
    DELETE FROM public.auth_audit_log
    WHERE created_at < (NOW() - retain);
    GET DIAGNOSTICS deleted = ROW_COUNT;
    RETURN deleted;
END;
$$ LANGUAGE plpgsql
   SECURITY DEFINER
   SET search_path = public, pg_temp;

DROP FUNCTION IF EXISTS public.register_trusted_device(TEXT, TEXT);
DROP FUNCTION IF EXISTS public.is_device_trusted(TEXT);
DROP TABLE IF EXISTS public.trusted_devices;

CREATE OR REPLACE FUNCTION public.is_mfa_enabled()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM auth.mfa_factors
        WHERE user_id = auth.uid()
        AND   status  = 'verified'
    );
END;
$$ LANGUAGE plpgsql
   STABLE
   SECURITY DEFINER
   SET search_path = auth, public, pg_temp;

CREATE TABLE IF NOT EXISTS public.mfa_recovery_sessions (
    session_id UUID        PRIMARY KEY,
    user_id    UUID        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_mfa_recovery_sessions_user
    ON public.mfa_recovery_sessions(user_id);

ALTER TABLE public.mfa_recovery_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mfa_recovery_sessions NO FORCE ROW LEVEL SECURITY;

REVOKE ALL ON public.mfa_recovery_sessions FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.mfa_session_satisfied()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN (auth.jwt() ->> 'aal') IS NOT DISTINCT FROM 'aal2'
        OR NOT public.is_mfa_enabled()
        OR EXISTS (
            SELECT 1 FROM public.mfa_recovery_sessions r
            WHERE r.user_id = auth.uid()
              AND r.session_id::TEXT = (auth.jwt() ->> 'session_id')
        );
END;
$$ LANGUAGE plpgsql
   STABLE
   SECURITY DEFINER
   SET search_path = auth, public, pg_temp;

REVOKE EXECUTE ON FUNCTION public.mfa_session_satisfied() FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.mfa_session_satisfied() TO authenticated;

DROP POLICY IF EXISTS "Require MFA when enrolled" ON public.profiles;
CREATE POLICY "Require MFA when enrolled"
    ON public.profiles AS RESTRICTIVE FOR ALL TO authenticated
    USING ((SELECT public.mfa_session_satisfied()))
    WITH CHECK ((SELECT public.mfa_session_satisfied()));

DROP POLICY IF EXISTS "Require MFA when enrolled" ON public.fen_batches;
CREATE POLICY "Require MFA when enrolled"
    ON public.fen_batches AS RESTRICTIVE FOR ALL TO authenticated
    USING ((SELECT public.mfa_session_satisfied()))
    WITH CHECK ((SELECT public.mfa_session_satisfied()));

DROP POLICY IF EXISTS "Require MFA when enrolled" ON public.user_data;
CREATE POLICY "Require MFA when enrolled"
    ON public.user_data AS RESTRICTIVE FOR ALL TO authenticated
    USING ((SELECT public.mfa_session_satisfied()))
    WITH CHECK ((SELECT public.mfa_session_satisfied()));

DROP POLICY IF EXISTS "Require MFA when enrolled" ON public.history_cards;
CREATE POLICY "Require MFA when enrolled"
    ON public.history_cards AS RESTRICTIVE FOR ALL TO authenticated
    USING ((SELECT public.mfa_session_satisfied()))
    WITH CHECK ((SELECT public.mfa_session_satisfied()));

DROP POLICY IF EXISTS "Require MFA when enrolled" ON public.user_security;
CREATE POLICY "Require MFA when enrolled"
    ON public.user_security AS RESTRICTIVE FOR ALL TO authenticated
    USING ((SELECT public.mfa_session_satisfied()))
    WITH CHECK ((SELECT public.mfa_session_satisfied()));

DROP POLICY IF EXISTS "Require MFA when enrolled" ON public.security_events;
CREATE POLICY "Require MFA when enrolled"
    ON public.security_events AS RESTRICTIVE FOR ALL TO authenticated
    USING ((SELECT public.mfa_session_satisfied()))
    WITH CHECK ((SELECT public.mfa_session_satisfied()));

DROP POLICY IF EXISTS "Require MFA when enrolled" ON public.rate_limit_ledger;
CREATE POLICY "Require MFA when enrolled"
    ON public.rate_limit_ledger AS RESTRICTIVE FOR ALL TO authenticated
    USING ((SELECT public.mfa_session_satisfied()))
    WITH CHECK ((SELECT public.mfa_session_satisfied()));

DROP POLICY IF EXISTS "Require MFA when enrolled" ON public.auth_audit_log;
CREATE POLICY "Require MFA when enrolled"
    ON public.auth_audit_log AS RESTRICTIVE FOR ALL TO authenticated
    USING ((SELECT public.mfa_session_satisfied()))
    WITH CHECK ((SELECT public.mfa_session_satisfied()));

CREATE OR REPLACE FUNCTION public.refresh_security_session()
RETURNS BOOLEAN AS $$
DECLARE
    iat_val     NUMERIC;
    mfa_enabled BOOLEAN;
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Not authenticated';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM public.user_security WHERE user_id = auth.uid()) THEN
        RAISE EXCEPTION 'User security record not found';
    END IF;

    IF NOT public.check_rate_limit('security_refresh', 5, INTERVAL '1 hour') THEN
        PERFORM public.record_audit('security_refresh', FALSE,
                                    jsonb_build_object('reason', 'rate_limited'));
        RAISE EXCEPTION 'Rate limit exceeded. Try again in an hour.';
    END IF;

    iat_val := (auth.jwt() ->> 'iat')::NUMERIC;
    IF iat_val IS NULL OR (extract(epoch FROM NOW()) - iat_val) > 600 THEN
        RAISE EXCEPTION 'Session too old. Please re-authenticate.';
    END IF;

    mfa_enabled := public.is_mfa_enabled();
    IF mfa_enabled AND (auth.jwt() ->> 'aal') != 'aal2' THEN
        RAISE EXCEPTION 'MFA verification required.';
    END IF;

    UPDATE public.user_security
    SET last_verified_at = NOW(),
        updated_at       = NOW()
    WHERE user_id = auth.uid();

    INSERT INTO public.security_events (user_id, event_type, metadata)
    VALUES (
        auth.uid(),
        'SECURITY_REFRESH',
        jsonb_build_object('mfa_enforced', mfa_enabled)
    );
    PERFORM public.record_audit('security_refresh', TRUE,
                                jsonb_build_object('mfa_enforced', mfa_enabled));

    RETURN TRUE;
END;
$$ LANGUAGE plpgsql
   SECURITY DEFINER
   SET search_path = public, pg_temp;

CREATE OR REPLACE FUNCTION public.generate_recovery_codes()
RETURNS TEXT[] AS $$
DECLARE
    plain_codes  TEXT[] := '{}';
    hashed_codes TEXT[] := '{}';
    i            INT;
    code         TEXT;
    hashed       TEXT;
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Not authenticated';
    END IF;

    IF public.is_mfa_enabled() AND (auth.jwt() ->> 'aal') != 'aal2' THEN
        RAISE EXCEPTION 'MFA verification required to generate codes.';
    END IF;

    INSERT INTO public.user_security (user_id)
    VALUES (auth.uid())
    ON CONFLICT (user_id) DO NOTHING;

    FOR i IN 1..10 LOOP
        code         := upper(encode(gen_random_bytes(8), 'hex'));
        plain_codes  := array_append(plain_codes, code);
        hashed       := crypt(code, gen_salt('bf', 12));
        hashed_codes := array_append(hashed_codes, hashed);
    END LOOP;

    UPDATE public.user_security
    SET backup_codes = hashed_codes,
        updated_at   = NOW()
    WHERE user_id = auth.uid();

    INSERT INTO public.security_events (user_id, event_type)
    VALUES (auth.uid(), 'RECOVERY_CODES_GENERATED');

    RETURN plain_codes;
END;
$$ LANGUAGE plpgsql
   SECURITY DEFINER
   SET search_path = public, extensions, pg_temp;

CREATE OR REPLACE FUNCTION public.verify_recovery_code(code TEXT)
RETURNS BOOLEAN AS $$
DECLARE
    stored_hashes  TEXT[];
    matched        BOOLEAN  := FALSE;
    matched_index  INT      := NULL;
    new_hashes     TEXT[]   := '{}';
    i              INT;
    norm_code      TEXT;
    curr_security  public.user_security;
    cmp            BOOLEAN;
    v_session      UUID;
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Not authenticated';
    END IF;

    v_session := NULLIF(auth.jwt() ->> 'session_id', '')::UUID;
    IF v_session IS NULL THEN
        RAISE EXCEPTION 'Session not eligible for recovery.';
    END IF;

    IF code IS NULL OR char_length(code) > 64 THEN
        RAISE EXCEPTION 'Invalid recovery code.';
    END IF;

    IF public.is_rate_limited('backup_code_fail', 3, INTERVAL '30 minutes') THEN
        RAISE EXCEPTION 'Too many failed attempts. Try again in 30 minutes.';
    END IF;

    SELECT * INTO curr_security
    FROM public.user_security
    WHERE user_id = auth.uid()
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN FALSE;
    END IF;

    norm_code     := upper(trim(code));
    stored_hashes := curr_security.backup_codes;

    IF stored_hashes IS NULL OR array_length(stored_hashes, 1) IS NULL THEN
        PERFORM public.check_rate_limit('backup_code_fail', 3, INTERVAL '30 minutes');
        INSERT INTO public.security_events (user_id, event_type)
        VALUES (auth.uid(), 'RECOVERY_CODE_FAILURE');
        PERFORM public.record_audit('recovery_code', FALSE,
                                    jsonb_build_object('reason', 'no_codes'));
        RETURN FALSE;
    END IF;

    FOR i IN 1..array_length(stored_hashes, 1) LOOP
        cmp := (stored_hashes[i] = crypt(norm_code, stored_hashes[i]));
        IF cmp AND matched_index IS NULL THEN
            matched       := TRUE;
            matched_index := i;
        END IF;
    END LOOP;

    IF matched THEN
        FOR i IN 1..array_length(stored_hashes, 1) LOOP
            IF i != matched_index THEN
                new_hashes := array_append(new_hashes, stored_hashes[i]);
            END IF;
        END LOOP;

        UPDATE public.user_security
        SET backup_codes     = new_hashes,
            last_verified_at = NOW(),
            updated_at       = NOW()
        WHERE user_id = auth.uid();

        DELETE FROM public.rate_limit_ledger
        WHERE user_id = auth.uid() AND action = 'backup_code_fail';

        INSERT INTO public.mfa_recovery_sessions (session_id, user_id)
        VALUES (v_session, auth.uid())
        ON CONFLICT (session_id) DO NOTHING;

        INSERT INTO public.security_events (user_id, event_type)
        VALUES (auth.uid(), 'RECOVERY_CODE_SUCCESS');
        PERFORM public.record_audit('recovery_code', TRUE);

        RETURN TRUE;
    ELSE
        PERFORM public.check_rate_limit('backup_code_fail', 3, INTERVAL '30 minutes');
        INSERT INTO public.security_events (user_id, event_type)
        VALUES (auth.uid(), 'RECOVERY_CODE_FAILURE');
        PERFORM public.record_audit('recovery_code', FALSE,
                                    jsonb_build_object('reason', 'mismatch'));
        RETURN FALSE;
    END IF;
END;
$$ LANGUAGE plpgsql
   SECURITY DEFINER
   SET search_path = public, extensions, pg_temp;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (user_id, email, display_name)
    VALUES (new.id, NULLIF(new.email, ''), 'User')  -- new.email may be NULL — allowed.
    ON CONFLICT (user_id) DO NOTHING;

    INSERT INTO public.user_security (user_id)
    VALUES (new.id)
    ON CONFLICT (user_id) DO NOTHING;

    RETURN new;
END;
$$ LANGUAGE plpgsql
   SECURITY DEFINER
   SET search_path = public, pg_temp;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

DO $$
BEGIN
    IF to_regprocedure('public.rls_auto_enable()') IS NOT NULL THEN
        REVOKE EXECUTE ON FUNCTION public.rls_auto_enable() FROM PUBLIC, anon, authenticated;
    END IF;
END;
$$;

-- Donation memberships are retired; archived in archive/membership/database.sql.
DROP FUNCTION IF EXISTS public.set_supporter_status(INT);

CREATE TABLE IF NOT EXISTS public.db_search_cache (
    fen_board   TEXT        PRIMARY KEY CHECK (char_length(fen_board) <= 100),
    found       BOOLEAN     NOT NULL DEFAULT FALSE,
    database    TEXT        CHECK (database IS NULL OR char_length(database) <= 32),
    url         TEXT        CHECK (url IS NULL OR char_length(url) <= 2048),
    providers   JSONB,
    checked_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.db_search_cache
    ADD COLUMN IF NOT EXISTS providers JSONB;

CREATE INDEX IF NOT EXISTS idx_db_search_cache_checked
    ON public.db_search_cache(checked_at);

ALTER TABLE public.db_search_cache ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.db_search_cache FROM anon, authenticated;

DROP POLICY IF EXISTS "Allow public read access" ON public.db_search_cache;
DROP POLICY IF EXISTS "Allow service_role to insert cache" ON public.db_search_cache;
CREATE POLICY "Allow service_role to insert cache"
    ON public.db_search_cache
    FOR INSERT
    TO service_role
    WITH CHECK (true);

CREATE OR REPLACE FUNCTION public.prune_db_search_cache(retain INTERVAL DEFAULT INTERVAL '7 days')
RETURNS INT AS $$
DECLARE
    deleted INT;
BEGIN
    DELETE FROM public.db_search_cache
    WHERE checked_at < (NOW() - retain);
    GET DIAGNOSTICS deleted = ROW_COUNT;
    RETURN deleted;
END;
$$ LANGUAGE plpgsql
   SECURITY DEFINER
   SET search_path = public, pg_temp;

REVOKE EXECUTE ON FUNCTION public.prune_db_search_cache(INTERVAL)
    FROM PUBLIC, anon, authenticated;

CREATE TABLE IF NOT EXISTS public.verified_search_ips (
    ip_hash      TEXT        PRIMARY KEY CHECK (char_length(ip_hash) = 64),
    verified_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    last_used_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    user_agent   TEXT        CHECK (user_agent IS NULL OR char_length(user_agent) <= 500)
);

CREATE INDEX IF NOT EXISTS idx_verified_search_ips_last_used
    ON public.verified_search_ips(last_used_at);

ALTER TABLE public.verified_search_ips ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.verified_search_ips FORCE ROW LEVEL SECURITY;

REVOKE ALL ON public.verified_search_ips FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.prune_verified_search_ips(retain INTERVAL DEFAULT INTERVAL '180 days')
RETURNS INT AS $$
DECLARE
    deleted INT;
BEGIN
    DELETE FROM public.verified_search_ips
    WHERE last_used_at < (NOW() - retain);
    GET DIAGNOSTICS deleted = ROW_COUNT;
    RETURN deleted;
END;
$$ LANGUAGE plpgsql
   SECURITY DEFINER
   SET search_path = public, pg_temp;

REVOKE EXECUTE ON FUNCTION public.prune_verified_search_ips(INTERVAL)
    FROM PUBLIC, anon, authenticated;

CREATE TABLE IF NOT EXISTS public.search_rate_limit (
    ip_hash       TEXT        PRIMARY KEY CHECK (char_length(ip_hash) = 64),
    window_start  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    request_count INT         NOT NULL DEFAULT 0 CHECK (request_count >= 0),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.search_rate_limit ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.search_rate_limit FORCE ROW LEVEL SECURITY;

REVOKE ALL ON public.search_rate_limit FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.check_ip_rate_limit(
    p_ip_hash      TEXT,
    p_max_attempts INT,
    p_window       INTERVAL
)
RETURNS BOOLEAN AS $$
DECLARE
    ledger         public.search_rate_limit;
    window_expired BOOLEAN;
    new_count      INT;
BEGIN
    INSERT INTO public.search_rate_limit (ip_hash, window_start, request_count)
    VALUES (p_ip_hash, NOW(), 0)
    ON CONFLICT (ip_hash) DO NOTHING;

    SELECT * INTO ledger
    FROM public.search_rate_limit
    WHERE ip_hash = p_ip_hash
    FOR UPDATE;

    window_expired := (ledger.window_start < (NOW() - p_window));

    IF window_expired THEN
        new_count := 1;
        UPDATE public.search_rate_limit
        SET window_start  = NOW(),
            request_count = 1,
            updated_at    = NOW()
        WHERE ip_hash = p_ip_hash;
    ELSE
        new_count := ledger.request_count + 1;
        UPDATE public.search_rate_limit
        SET request_count = new_count,
            updated_at    = NOW()
        WHERE ip_hash = p_ip_hash;
    END IF;

    RETURN new_count <= p_max_attempts;
END;
$$ LANGUAGE plpgsql
   SECURITY DEFINER
   SET search_path = public, pg_temp;

REVOKE EXECUTE ON FUNCTION public.check_ip_rate_limit(TEXT, INT, INTERVAL)
    FROM PUBLIC, anon, authenticated;
GRANT  EXECUTE ON FUNCTION public.check_ip_rate_limit(TEXT, INT, INTERVAL)
    TO service_role;

CREATE OR REPLACE FUNCTION public.prune_search_rate_limit(retain INTERVAL DEFAULT INTERVAL '2 days')
RETURNS INT AS $$
DECLARE
    deleted INT;
BEGIN
    DELETE FROM public.search_rate_limit
    WHERE updated_at < (NOW() - retain);
    GET DIAGNOSTICS deleted = ROW_COUNT;
    RETURN deleted;
END;
$$ LANGUAGE plpgsql
   SECURITY DEFINER
   SET search_path = public, pg_temp;

REVOKE EXECUTE ON FUNCTION public.prune_search_rate_limit(INTERVAL)
    FROM PUBLIC, anon, authenticated;

REVOKE EXECUTE ON FUNCTION public.refresh_security_session()                       FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.generate_recovery_codes()                        FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.verify_recovery_code(TEXT)                       FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.refresh_security_session()                       TO authenticated;
GRANT  EXECUTE ON FUNCTION public.generate_recovery_codes()                        TO authenticated;
GRANT  EXECUTE ON FUNCTION public.verify_recovery_code(TEXT)                       TO authenticated;

REVOKE EXECUTE ON FUNCTION public.check_rate_limit(TEXT, INT, INTERVAL)            FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.is_rate_limited(TEXT, INT, INTERVAL)             FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.record_audit(TEXT, BOOLEAN, JSONB)              FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.prune_auth_audit_log(INTERVAL)                  FROM PUBLIC, anon, authenticated;

REVOKE EXECUTE ON FUNCTION public.is_mfa_enabled()                                 FROM PUBLIC, anon, authenticated;
GRANT  EXECUTE ON FUNCTION public.is_mfa_enabled()                                 TO authenticated;

CREATE OR REPLACE FUNCTION public.delete_own_account()
RETURNS void AS $$
DECLARE
    v_user_id UUID;
BEGIN
    v_user_id := auth.uid();
    
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Not authenticated';
    END IF;

    IF public.is_mfa_enabled() AND (auth.jwt() ->> 'aal') IS DISTINCT FROM 'aal2' THEN
        RAISE EXCEPTION 'MFA verification required.' USING ERRCODE = '42501';
    END IF;

    PERFORM public.record_audit('account_deleted_self', true, jsonb_build_object('user_id', v_user_id));

    DELETE FROM auth.users WHERE id = v_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = auth, public, pg_temp;

REVOKE EXECUTE ON FUNCTION public.delete_own_account()                          FROM PUBLIC, anon, authenticated;
GRANT  EXECUTE ON FUNCTION public.delete_own_account()                          TO authenticated;

INSERT INTO public.profiles (user_id, email, display_name)
SELECT id, NULLIF(email, ''), 'User'
FROM auth.users
ON CONFLICT (user_id) DO NOTHING;

INSERT INTO public.user_security (user_id)
SELECT id FROM auth.users
ON CONFLICT (user_id) DO NOTHING;

-- ANONYMOUS VISITOR COUNT. NO IP ADDRESS IS STORED. day_keys AND open_day_visitors
-- HOLD ONLY THE CURRENT DAY AND ARE DELETED BY close_days() AFTER MIDNIGHT UTC.
-- daily_visits KEEPS ONLY THE TOTALS OF EACH DAY. READ THEM IN analytics.visits.
CREATE SCHEMA IF NOT EXISTS analytics;
REVOKE ALL ON SCHEMA analytics FROM PUBLIC, anon, authenticated;

CREATE TABLE IF NOT EXISTS analytics.day_keys (
    day DATE  PRIMARY KEY,
    key BYTEA NOT NULL CHECK (octet_length(key) = 32)
);

CREATE TABLE IF NOT EXISTS analytics.open_day_visitors (
    day     DATE  NOT NULL REFERENCES analytics.day_keys(day) ON DELETE CASCADE,
    visitor BYTEA NOT NULL CHECK (octet_length(visitor) = 32),
    visits  INT   NOT NULL DEFAULT 1 CHECK (visits BETWEEN 1 AND 100),
    PRIMARY KEY (day, visitor)
);

CREATE TABLE IF NOT EXISTS analytics.daily_visits (
    day      DATE PRIMARY KEY,
    visitors INT  NOT NULL CHECK (visitors > 0),
    visits   INT  NOT NULL CHECK (visits >= visitors)
);

CREATE OR REPLACE VIEW analytics.visits WITH (security_invoker = true) AS
SELECT day, visitors, visits, TRUE AS complete
FROM analytics.daily_visits
UNION ALL
SELECT day, COUNT(*)::INT, SUM(visits)::INT, FALSE
FROM analytics.open_day_visitors
GROUP BY day;

ALTER TABLE analytics.day_keys          ENABLE ROW LEVEL SECURITY;
ALTER TABLE analytics.open_day_visitors ENABLE ROW LEVEL SECURITY;
ALTER TABLE analytics.daily_visits      ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON ALL TABLES IN SCHEMA analytics FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.record_visit(p_network_hash TEXT)
RETURNS VOID AS $$
DECLARE
    v_day DATE := (NOW() AT TIME ZONE 'utc')::DATE;
    v_key BYTEA;
BEGIN
    IF p_network_hash IS NULL OR p_network_hash !~ '^[0-9a-f]{64}$' THEN
        RAISE EXCEPTION 'Invalid network hash' USING ERRCODE = '22023';
    END IF;

    INSERT INTO analytics.day_keys (day, key)
    VALUES (v_day, extensions.gen_random_bytes(32))
    ON CONFLICT (day) DO NOTHING;

    SELECT k.key INTO STRICT v_key
    FROM analytics.day_keys k
    WHERE k.day = v_day;

    INSERT INTO analytics.open_day_visitors AS o (day, visitor)
    VALUES (v_day, extensions.hmac(decode(p_network_hash, 'hex'), v_key, 'sha256'))
    ON CONFLICT (day, visitor) DO UPDATE
    SET visits = LEAST(o.visits + 1, 100);
END;
$$ LANGUAGE plpgsql
   SECURITY DEFINER
   SET search_path = '';

REVOKE EXECUTE ON FUNCTION public.record_visit(TEXT)
    FROM PUBLIC, anon, authenticated;
GRANT  EXECUTE ON FUNCTION public.record_visit(TEXT)
    TO service_role;

CREATE OR REPLACE FUNCTION analytics.close_days()
RETURNS VOID AS $$
DECLARE
    v_today DATE := (NOW() AT TIME ZONE 'utc')::DATE;
BEGIN
    INSERT INTO analytics.daily_visits (day, visitors, visits)
    SELECT o.day, COUNT(*), SUM(o.visits)
    FROM analytics.open_day_visitors o
    WHERE o.day < v_today
    GROUP BY o.day
    ON CONFLICT (day) DO NOTHING;

    DELETE FROM analytics.day_keys k
    WHERE k.day < v_today;
END;
$$ LANGUAGE plpgsql
   SECURITY INVOKER
   SET search_path = '';

REVOKE EXECUTE ON FUNCTION analytics.close_days() FROM PUBLIC, anon, authenticated;

SELECT cron.schedule('close-visit-days',        '10 0 * * *', 'SELECT analytics.close_days()');
SELECT cron.schedule('prune-db-search-cache',   '20 3 * * *', 'SELECT public.prune_db_search_cache()');
SELECT cron.schedule('prune-search-rate-limit', '25 3 * * *', 'SELECT public.prune_search_rate_limit()');
SELECT cron.schedule('prune-verified-ips',      '30 3 * * *', 'SELECT public.prune_verified_search_ips()');
SELECT cron.schedule('prune-auth-audit-log',    '35 3 * * *', 'SELECT public.prune_auth_audit_log()');
SELECT cron.schedule('prune-cron-history',      '40 3 * * *',
    $$DELETE FROM cron.job_run_details WHERE end_time < NOW() - INTERVAL '14 days'$$);

COMMIT;
