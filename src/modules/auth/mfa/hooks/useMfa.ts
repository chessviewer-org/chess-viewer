import { useCallback, useEffect, useState } from 'react';

import { t } from '@/lib/language/translate';
import { logger } from '@/lib/platform/logger';
import { supabase } from '@/modules/auth/core/Supabase';
import { mfaApi } from '@/modules/auth/mfa/api';
import {
  ERR_6_DIGITS,
  ERR_NO_SETUP,
  ERR_SIGN_IN,
  STATUS_DISABLED,
  STATUS_ENABLED,
  STATUS_UNKNOWN,
  STATUS_UNVERIFIED,
  STATUS_VERIFIED
} from '@/modules/auth/mfa/constants';
import { isProjectMfaDisabledError } from '@/modules/auth/mfa/errors';
import { type MfaStatus, type VerifiedFactor } from '@/modules/auth/mfa/types';

export function useMfa() {
  const [status, setStatus] = useState<MfaStatus>('loading');
  const [verifiedFactors, setVerifiedFactors] = useState<VerifiedFactor[]>([]);
  const [isMfaUnavailable, setIsMfaUnavailable] = useState(false);

  const refreshStatus = useCallback(async (): Promise<VerifiedFactor[]> => {
    const show = (next: MfaStatus, factors: VerifiedFactor[]) => {
      setStatus(next);
      setVerifiedFactors(factors);
      return factors;
    };
    try {
      const {
        data: { session }
      } = await supabase.auth.getSession();
      if (!session?.user) return show(STATUS_DISABLED, []);

      const { data: factors, error } = await mfaApi.fetchFactors();
      const isUnavailable = isProjectMfaDisabledError(error);
      setIsMfaUnavailable(isUnavailable);
      if (isUnavailable) return show(STATUS_DISABLED, []);
      if (!factors)
        throw new Error(t('The sign-in methods were not returned.'), {
          cause: error
        });

      const verified = factors.totp
        .filter((f) => f.status === STATUS_VERIFIED)
        .map((f) => ({
          id: f.id,
          friendlyName: f.friendly_name ?? null,
          createdAt: f.created_at ?? null
        }));
      return show(
        verified.length > 0 ? STATUS_ENABLED : STATUS_DISABLED,
        verified
      );
    } catch (err) {
      logger.error('MFA status refresh failed:', err);
      return show(STATUS_UNKNOWN, []);
    }
  }, []);

  useEffect(() => {
    void refreshStatus();
  }, [refreshStatus]);

  const startEnrollment = async () => {
    const {
      data: { user }
    } = await supabase.auth.getUser();
    if (!user) throw new Error(t(ERR_SIGN_IN));

    const { data: factors } = await mfaApi.fetchFactors();

    if (factors) {
      await Promise.all(
        factors.all
          .filter(
            (f) => f.factor_type === 'totp' && f.status === STATUS_UNVERIFIED
          )
          .map((f) => mfaApi.unenroll(f.id))
      );
    }

    return mfaApi.enroll(user.email);
  };

  const verifyAndEnable = async (code: string) => {
    if (!/^\d{6}$/.test(code)) throw new Error(t(ERR_6_DIGITS));

    const { data: factors } = await mfaApi.fetchFactors();
    const unverifiedFactor = mfaApi.findFactorByStatus(
      factors,
      STATUS_UNVERIFIED
    );

    if (!unverifiedFactor) throw new Error(t(ERR_NO_SETUP));

    const challenge = await mfaApi.challenge(unverifiedFactor.id);
    await mfaApi.verify(unverifiedFactor.id, challenge.id, code);

    let recoveryCodes: string[] = [];
    try {
      recoveryCodes = await mfaApi.generateRecoveryCodes();
    } catch (err) {
      logger.error('Could not generate backup codes:', err);
    }

    await refreshStatus();

    return recoveryCodes;
  };

  const disableMfa = async () => {
    const targets = await refreshStatus();
    await Promise.all(targets.map((f) => mfaApi.unenroll(f.id)));
    await refreshStatus();
  };

  return {
    status,
    verifiedFactors,
    isMfaUnavailable,
    refreshStatus,
    startEnrollment,
    verifyAndEnable,
    disableMfa
  };
}
