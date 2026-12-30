import { t } from '@/lib/language/translate';
import { localStore } from '@/lib/platform/browserStorage';
import { logger } from '@/lib/platform/logger';
import { safeJSONParse } from '@/lib/utils/json';
import { supabase } from '@/modules/auth/core/Supabase';

export interface Profile {
  displayName: string;
}

export const GUEST_PROFILE_KEY = 'chess_viewer_guest_profile';

export const DEFAULT_PROFILE: Profile = {
  displayName: 'User'
};

export function readGuestProfile(): Profile {
  const { displayName } = safeJSONParse<Partial<Profile>>(
    localStore.get(GUEST_PROFILE_KEY),
    {}
  );
  return typeof displayName === 'string' ? { displayName } : DEFAULT_PROFILE;
}

export function writeGuestProfile(profile: Profile): void {
  localStore.set(GUEST_PROFILE_KEY, JSON.stringify(profile));
}

export const profileService = {
  async get(userId: string): Promise<Profile | null> {
    const { data, error } = await supabase
      .from('profiles')
      .select('display_name')
      .eq('user_id', userId)
      .returns<{
        display_name: string | null;
      }>()
      .maybeSingle();

    if (error) {
      logger.error('Failed to fetch user profile:', error);
      return null;
    }

    if (!data) {
      await supabase
        .from('profiles')
        .upsert(
          { user_id: userId, display_name: DEFAULT_PROFILE.displayName },
          { onConflict: 'user_id' }
        );
      return DEFAULT_PROFILE;
    }

    return {
      displayName: data.display_name ?? DEFAULT_PROFILE.displayName
    };
  },

  async updateDisplayName(userId: string, newName: string): Promise<void> {
    const { error } = await supabase
      .from('profiles')
      .upsert(
        { user_id: userId, display_name: newName },
        { onConflict: 'user_id' }
      );
    if (error)
      throw new Error(t('The name could not be saved. Please try again.'), {
        cause: error
      });
  }
};
