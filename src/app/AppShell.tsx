import { memo } from 'react';

import { Navbar } from '@/app/layout/Navbar/Navbar';
import { AppRoutes as Routes } from '@/app/routes/Router';
import { BoardAppearanceProvider } from '@/modules/appearance/BoardAppearanceContext';
import { useAuth } from '@/modules/auth/core/hooks/useAuth';
import { FENBatchProvider } from '@/modules/editor/Fen/FENBatchContext';
import styles from '@/styles/layout/styles/app-shell.module.scss';
import { ModalProvider } from '@/ui/Modal/ModalContext';
import { StorageWarning } from '@/ui/StorageWarning';

export const AppShell = memo(function AppShell() {
  const { user } = useAuth();

  return (
    <FENBatchProvider>
      <ModalProvider>
        <BoardAppearanceProvider accountId={user?.id ?? null}>
          <div className={`isolate-root shell-safe-area ${styles.shell}`}>
            <Navbar />
            <main className={`main-content-offset ${styles.main}`}>
              <Routes />
            </main>
            <StorageWarning />
          </div>
        </BoardAppearanceProvider>
      </ModalProvider>
    </FENBatchProvider>
  );
});
