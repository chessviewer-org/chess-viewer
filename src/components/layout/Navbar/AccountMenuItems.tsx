import { Link } from 'wouter';

import { Info, LogIn, LogOut, Settings, UserPlus } from '@/assets/icons';
import { AvatarInitial } from '@/shared/ui/AvatarInitial';

import styles from './styles/navbar.module.scss';

export function ProfileHeader({
  displayName,
  isAuthenticated
}: {
  displayName: string;
  isAuthenticated: boolean;
}) {
  return (
    <div className={styles['profileHeader']}>
      <AvatarInitial displayName={displayName} size="sm" />
      <div className={styles['profileInfo']}>
        <p className={styles['profileName']}>
          {displayName || (isAuthenticated ? 'ChessViewer user' : 'Local user')}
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
      className={styles['menuItem'] ?? ''}
    >
      <Icon className={styles['menuIcon']} aria-hidden="true" />
      <span>{label}</span>
    </Link>
  );
}

export function NavLinks({ onNavigate }: { onNavigate: () => void }) {
  return (
    <>
      <NavItem
        to="/settings?tab=profile"
        icon={Settings}
        label="Settings"
        onNavigate={onNavigate}
      />
      <NavItem to="/about" icon={Info} label="About" onNavigate={onNavigate} />
    </>
  );
}

export function AuthActions({
  isAuthenticated,
  onNavigate,
  handleSignOut
}: {
  isAuthenticated: boolean;
  onNavigate: () => void;
  handleSignOut: () => void;
}) {
  if (isAuthenticated)
    return (
      <button
        type="button"
        role="menuitem"
        onClick={() => {
          onNavigate();
          handleSignOut();
        }}
        className={styles['menuItemDanger']}
      >
        <LogOut className={styles['menuIconDanger']} aria-hidden="true" />
        <span className={styles['menuItemLabelDanger']}>Sign Out</span>
      </button>
    );

  return (
    <>
      <NavItem
        to="/auth/sign-in"
        icon={LogIn}
        label="Sign In"
        onNavigate={onNavigate}
      />
      <NavItem
        to="/auth/sign-up"
        icon={UserPlus}
        label="Sign Up"
        onNavigate={onNavigate}
      />
    </>
  );
}
