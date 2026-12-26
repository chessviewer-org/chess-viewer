import { memo, useId, useState } from 'react';

import { UserCircle } from '@/assets/icons';
import { switchLanguage, useLanguage } from '@/lib/language/currentLanguage';
import type { LanguageCode } from '@/lib/language/languages';
import { t } from '@/lib/language/translate';
import { useAuth } from '@/modules/auth/core/hooks/useAuth';

import {
  AuthActions,
  LanguageItems,
  NavLinks,
  ProfileHeader
} from './AccountMenuItems';
import { useAccountMenuBehavior } from './hooks/useAccountMenuBehavior';
import styles from './styles/navbar.module.scss';

interface NavbarAccountMenuProps {
  isAuthenticated: boolean;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  accountRef: React.RefObject<HTMLDivElement | null>;
  handleSignOut: () => void;
}

export const NavbarAccountMenu = memo(function NavbarAccountMenu({
  isAuthenticated,
  isOpen,
  onOpenChange,
  accountRef,
  handleSignOut
}: NavbarAccountMenuProps) {
  const { profile } = useAuth();
  const language = useLanguage();
  const [failed, setFailed] = useState(false);
  const id = useId();
  const {
    buttonRef,
    panelRef,
    languagesOpen,
    setLanguagesOpen,
    onButtonKeyDown,
    onPanelKeyDown
  } = useAccountMenuBehavior({ isOpen, onOpenChange, accountRef });
  const close = () => onOpenChange(false);
  const choose = async (code: LanguageCode) => {
    setFailed(false);
    if (code !== language && !(await switchLanguage(code))) {
      setFailed(true);
      return;
    }
    close();
    buttonRef.current?.focus();
  };

  return (
    <div className={styles.accountWrapper} ref={accountRef}>
      <button
        ref={buttonRef}
        id={`${id}-button`}
        type="button"
        onClick={() => onOpenChange(!isOpen)}
        onKeyDown={onButtonKeyDown}
        className={styles.accountToggle}
        aria-label={t('Account menu')}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        aria-controls={`${id}-panel`}
      >
        <UserCircle className={styles.accountIcon} aria-hidden="true" />
      </button>
      <div
        id={`${id}-panel`}
        ref={panelRef}
        className={styles.accountPanel}
        role="menu"
        tabIndex={-1}
        aria-labelledby={`${id}-button`}
        data-open={isOpen}
        inert={!isOpen}
        aria-hidden={!isOpen}
        onKeyDown={onPanelKeyDown}
      >
        {languagesOpen ? (
          <LanguageItems
            current={language}
            failed={failed}
            onBack={() => setLanguagesOpen(false)}
            onChoose={(code) => void choose(code)}
          />
        ) : (
          <>
            <div className={styles.accountHeader} role="presentation">
              <ProfileHeader
                displayName={profile.displayName}
                isAuthenticated={isAuthenticated}
              />
            </div>
            <div className={styles.accountLinks} role="presentation">
              <NavLinks
                onNavigate={close}
                onOpenLanguages={() => {
                  setFailed(false);
                  setLanguagesOpen(true);
                }}
              />
            </div>
            <div className={styles.accountLinks} role="presentation">
              <AuthActions
                isAuthenticated={isAuthenticated}
                onNavigate={close}
                handleSignOut={handleSignOut}
              />
            </div>
          </>
        )}
      </div>
    </div>
  );
});

NavbarAccountMenu.displayName = 'NavbarAccountMenu';
