import { memo, useId } from 'react';

import { UserCircle } from '@/assets/icons';
import { useAuth } from '@/modules/auth/core/hooks/useAuth';

import { AuthActions, NavLinks, ProfileHeader } from './AccountMenuItems';
import { useAccountMenuBehavior } from './hooks/useAccountMenuBehavior';
import styles from './styles/navbar.module.scss';

interface NavbarAccountMenuProps {
  isAuthenticated: boolean;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  accountRef: React.RefObject<HTMLDivElement | null>;
  handleSignOut: () => void;
}

/** One anchored account dropdown at every screen size. */
export const NavbarAccountMenu = memo(function NavbarAccountMenu({
  isAuthenticated,
  isOpen,
  onOpenChange,
  accountRef,
  handleSignOut
}: NavbarAccountMenuProps) {
  const { profile } = useAuth();
  const id = useId();
  const { buttonRef, panelRef, onButtonKeyDown, onPanelKeyDown } =
    useAccountMenuBehavior({ isOpen, onOpenChange, accountRef });
  const close = () => onOpenChange(false);

  return (
    <div className={styles['accountWrapper']} ref={accountRef}>
      <button
        ref={buttonRef}
        id={`${id}-button`}
        type="button"
        onClick={() => onOpenChange(!isOpen)}
        onKeyDown={onButtonKeyDown}
        className={styles['accountToggle']}
        aria-label="Account menu"
        aria-expanded={isOpen}
        aria-haspopup="menu"
        aria-controls={`${id}-panel`}
      >
        <UserCircle className={styles['accountIcon']} aria-hidden="true" />
      </button>
      <div
        id={`${id}-panel`}
        ref={panelRef}
        className={styles['accountPanel']}
        role="menu"
        tabIndex={-1}
        aria-labelledby={`${id}-button`}
        data-open={isOpen}
        inert={!isOpen}
        aria-hidden={!isOpen}
        onKeyDown={onPanelKeyDown}
      >
        <div className={styles['accountHeader']} role="presentation">
          <ProfileHeader
            displayName={profile.displayName}
            isAuthenticated={isAuthenticated}
          />
        </div>
        <div className={styles['accountLinks']} role="presentation">
          <NavLinks onNavigate={close} />
        </div>
        <div className={styles['accountLinks']} role="presentation">
          <AuthActions
            isAuthenticated={isAuthenticated}
            onNavigate={close}
            handleSignOut={handleSignOut}
          />
        </div>
      </div>
    </div>
  );
});

NavbarAccountMenu.displayName = 'NavbarAccountMenu';
