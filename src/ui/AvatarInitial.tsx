import { UserCircle } from '@/assets/icons';

import styles from './styles/avatar-initial.module.scss';

interface AvatarInitialProps {
  displayName: string;
  size?: 'sm' | 'md';
}

export function AvatarInitial({
  displayName,
  size = 'sm'
}: AvatarInitialProps) {
  const dimensions = size === 'md' ? styles.avatarMd : styles.avatarSm;

  return (
    <div className={`${styles.avatar} ${dimensions}`}>
      {displayName ? (
        displayName.charAt(0)
      ) : (
        <UserCircle className={styles.icon} aria-hidden="true" />
      )}
    </div>
  );
}
