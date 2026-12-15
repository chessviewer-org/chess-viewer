import { useCallback, useRef, useState } from 'react';
import { useLocation } from 'wouter';

import { useAuth } from '@/auth/core/hooks/useAuth';
import { useValueChange } from '@/shared/hooks/useValueChange';

export function useNavbarState() {
  const [isAccountOpen, setIsAccountOpen] = useState(false);
  const { isAuthenticated, signOut } = useAuth();
  const accountRef = useRef<HTMLDivElement>(null);
  const [location, navigate] = useLocation();

  useValueChange(location, () => setIsAccountOpen(false));

  const handleLogoClick = useCallback(() => {
    setIsAccountOpen(false);
    navigate('/');
  }, [navigate]);

  const handleSignOut = useCallback(async () => {
    setIsAccountOpen(false);
    await signOut();
  }, [signOut]);

  return {
    isAccountOpen,
    setIsAccountOpen,
    isAuthenticated,
    accountRef,
    handleLogoClick,
    handleSignOut
  };
}
