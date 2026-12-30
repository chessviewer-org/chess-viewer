import {
  ArrowLeft,
  Check,
  ChevronRight,
  Info,
  Languages,
  LogIn,
  LogOut,
  Settings,
  UserPlus
} from '@/assets/icons';
import { type LanguageCode, LANGUAGES } from '@/lib/language/languages';
import { t } from '@/lib/language/translate';
import { AvatarInitial } from '@/ui/AvatarInitial';
import { Link } from '@/ui/Link';

import styles from './styles/navbar.module.scss';

interface ProfileHeaderProps {
  displayName: string;
  isAuthenticated: boolean;
}

export function ProfileHeader({
  displayName,
  isAuthenticated
}: ProfileHeaderProps) {
  return (
    <div className={styles.profileHeader}>
      <AvatarInitial displayName={displayName} size="sm" />
      <div className={styles.profileInfo}>
        <p className={styles.profileName}>
          {displayName ||
            (isAuthenticated ? t('ChessViewer user') : t('Local user'))}
        </p>
      </div>
    </div>
  );
}

interface NavItemProps {
  to: string;
  icon: typeof Settings;
  label: string;
  onNavigate: () => void;
}

function NavItem({ to, icon: Icon, label, onNavigate }: NavItemProps) {
  return (
    <Link
      href={to}
      role="menuitem"
      onClick={onNavigate}
      className={styles.menuItem ?? ''}
    >
      <Icon className={styles.menuIcon} aria-hidden="true" />
      <span>{label}</span>
    </Link>
  );
}

interface NavLinksProps {
  onNavigate: () => void;
  onOpenLanguages: () => void;
}

export function NavLinks({ onNavigate, onOpenLanguages }: NavLinksProps) {
  return (
    <>
      <NavItem
        to="/settings?tab=profile"
        icon={Settings}
        label={t('Settings')}
        onNavigate={onNavigate}
      />
      <button
        type="button"
        role="menuitem"
        aria-haspopup="menu"
        data-languages-item=""
        className={styles.menuItem}
        onClick={onOpenLanguages}
      >
        <Languages className={styles.menuIcon} aria-hidden="true" />
        <span className={styles.menuItemText}>{t('Languages')}</span>
        <ChevronRight className={styles.menuDirection} aria-hidden="true" />
      </button>
      <NavItem
        to="/about"
        icon={Info}
        label={t('About')}
        onNavigate={onNavigate}
      />
    </>
  );
}

interface LanguageItemsProps {
  current: LanguageCode;
  failed: boolean;
  onBack: () => void;
  onChoose: (code: LanguageCode) => void;
}

export function LanguageItems({
  current,
  failed,
  onBack,
  onChoose
}: LanguageItemsProps) {
  return (
    <>
      <button
        type="button"
        role="menuitem"
        aria-label={t('Back to the account menu')}
        className={styles.menuBack}
        onClick={onBack}
      >
        <ArrowLeft className={styles.menuDirection} aria-hidden="true" />
        <span>{t('Languages')}</span>
      </button>
      <div
        role="group"
        aria-label={t('Languages')}
        className={styles.accountLinks}
      >
        {LANGUAGES.map(({ code, name }) => (
          <button
            key={code}
            type="button"
            role="menuitemradio"
            aria-checked={code === current}
            lang={code}
            className={styles.menuItem}
            onClick={() => onChoose(code)}
          >
            <span className={styles.menuItemText}>{name}</span>
            {code === current && (
              <Check className={styles.menuCheck} aria-hidden="true" />
            )}
          </button>
        ))}
      </div>
      {failed && (
        <p role="alert" className={styles.menuError}>
          {t(
            'This language could not be loaded. Check your connection and try again.'
          )}
        </p>
      )}
    </>
  );
}

interface AuthActionsProps {
  isAuthenticated: boolean;
  onNavigate: () => void;
  handleSignOut: () => void;
}

export function AuthActions({
  isAuthenticated,
  onNavigate,
  handleSignOut
}: AuthActionsProps) {
  if (isAuthenticated)
    return (
      <button
        type="button"
        role="menuitem"
        onClick={() => {
          onNavigate();
          handleSignOut();
        }}
        className={styles.menuItemDanger}
      >
        <LogOut className={styles.menuIconDanger} aria-hidden="true" />
        <span className={styles.menuItemLabelDanger}>{t('Sign Out')}</span>
      </button>
    );

  return (
    <>
      <NavItem
        to="/auth/sign-in"
        icon={LogIn}
        label={t('Sign In')}
        onNavigate={onNavigate}
      />
      <NavItem
        to="/auth/sign-up"
        icon={UserPlus}
        label={t('Sign Up')}
        onNavigate={onNavigate}
      />
    </>
  );
}
