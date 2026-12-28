import { useCallback, useRef, useState } from 'react';

import { useValueChange } from '@/lib/hooks/useValueChange';
import { useNavigate, usePath } from '@/lib/routing/hooks/useRouting';
import { useAuth } from '@/modules/auth/core/hooks/useAuth';

export function useNavbarState() {
  const [isAccountOpen, setIsAccountOpen] = useState(false);
  const { isAuthenticated, signOut } = useAuth();
  const accountRef = useRef<HTMLDivElement>(null);
  const location = usePath();
  const navigate = useNavigate();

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
