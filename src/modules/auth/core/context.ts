import { createContext } from 'react';

import type { Profile } from '@/modules/auth/profile/profile';

import type { Session, User } from './types';

export interface AuthContextValue {
  session: Session | null;
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  profile: Profile;
  signOut: () => Promise<void>;
  setDisplayName: (name: string) => Promise<void>;
  refreshProfile: () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
