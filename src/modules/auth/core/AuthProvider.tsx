import type React from 'react';
import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';

import { logger } from '@/lib/platform/logger';
import {
  DEFAULT_PROFILE,
  type Profile,
  profileService,
  readGuestProfile,
  writeGuestProfile
} from '@/modules/auth/profile/profile';

import { verifiedSession } from './authUtils';
import { AuthContext, type AuthContextValue } from './context';
import { type Session, supabase, type User } from './Supabase';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [profile, setProfile] = useState<Profile>(readGuestProfile);

  const profileRequest = useRef(0);
  const loadProfile = useCallback(async (user: User | null) => {
    const request = ++profileRequest.current;
    const next = user
      ? ((await profileService.get(user.id)) ?? DEFAULT_PROFILE)
      : readGuestProfile();
    if (request === profileRequest.current) setProfile(next);
  }, []);

  useLayoutEffect(() => {
    let mounted = true;
    const requestState = profileRequest;
    let previousUserId: string | null | undefined;
    const { data: listener } = supabase.auth.onAuthStateChange(
      async (event, newSession) => {
        const verified = verifiedSession(newSession);
        setSession(verified);
        const userId = verified?.user.id ?? null;
        if (userId === previousUserId && event !== 'USER_UPDATED') return;
        previousUserId = userId;
        try {
          await loadProfile(verified?.user ?? null);
          if (
            mounted &&
            userId &&
            supabase.auth.getVerifiedSession()?.user.id === userId
          ) {
            void import('@/modules/auth/storage/dataMigration')
              .then(async ({ dataMigration }) => {
                if (
                  !mounted ||
                  supabase.auth.getVerifiedSession()?.user.id !== userId
                )
                  return;
                await dataMigration.migrateToCloud(userId);
              })
              .catch((error: unknown) =>
                logger.error('Cloud migration failed:', error)
              );
          }
        } finally {
          if (mounted) setIsLoading(false);
        }
      }
    );
    return () => {
      mounted = false;
      requestState.current++;
      listener.subscription.unsubscribe();
    };
  }, [loadProfile]);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setSession(null);
  }, []);

  const setDisplayName = useCallback(
    async (name: string) => {
      const trimmedName = name.trim() || DEFAULT_PROFILE.displayName;

      setProfile((prev) => ({ ...prev, displayName: trimmedName }));

      if (session?.user) {
        await profileService.updateDisplayName(session.user.id, trimmedName);
      } else {
        writeGuestProfile({ ...profile, displayName: trimmedName });
      }
    },
    [session, profile]
  );

  const refreshProfile = useCallback(() => {
    void loadProfile(session?.user ?? null);
  }, [loadProfile, session]);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      isLoading,
      isAuthenticated: Boolean(session?.user),
      profile,
      signOut,
      setDisplayName,
      refreshProfile
    }),
    [session, isLoading, profile, signOut, setDisplayName, refreshProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
