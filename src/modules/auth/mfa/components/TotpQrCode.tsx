import { memo } from 'react';

import { qrGrid, qrPath, QUIET_ZONE } from '@/lib/qr/qrCode';

import styles from './styles/totp-qr-code.module.scss';

interface TotpQrCodeProps {
  uri: string;
}

export const TotpQrCode = memo(function TotpQrCode({ uri }: TotpQrCodeProps) {
  const grid = qrGrid(uri);
  const side = grid.size + QUIET_ZONE * 2;
  return (
    <svg
      viewBox={`${-QUIET_ZONE} ${-QUIET_ZONE - 0.5} ${side} ${side}`}
      className={styles.code}
      aria-hidden="true"
    >
      <path d={qrPath(grid)} />
    </svg>
  );
});
