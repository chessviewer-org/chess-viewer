import { memo } from 'react';

import { AppRoutes as Routes } from '@/app/routes/Router';
import { useAuth } from '@/auth/core/hooks/useAuth';
import { Navbar } from '@/components/layout/Navbar/Navbar';
import { BoardAppearanceProvider } from '@/shared/contexts/BoardAppearanceContext';
import { FENBatchProvider } from '@/shared/contexts/FENBatchContext';
import { ModalProvider } from '@/shared/contexts/ModalContext';
import { StorageWarning } from '@/shared/ui/StorageWarning';
import styles from '@/styles/layout/styles/app-shell.module.scss';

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
