import { memo } from 'react';

import { Navbar } from '@/app/layout/Navbar/Navbar';
import { AppRoutes as Routes } from '@/app/routes/Router';
import { useLanguage } from '@/lib/language/currentLanguage';
import { BoardAppearanceProvider } from '@/modules/appearance/BoardAppearanceProvider';
import { useAuth } from '@/modules/auth/core/hooks/useAuth';
import { FenBatchProvider } from '@/modules/editor/fen/FenBatchProvider';
import styles from '@/styles/layout/styles/app-shell.module.scss';
import { ModalProvider } from '@/ui/Modal/ModalProvider';
import { StorageWarning } from '@/ui/StorageWarning';

export const AppShell = memo(function AppShell() {
  const { user } = useAuth();
  const language = useLanguage();

  return (
    <FenBatchProvider>
      <ModalProvider>
        <BoardAppearanceProvider accountId={user?.id ?? null}>
          <div className={`isolate-root shell-safe-area ${styles.shell}`}>
            <Navbar />
            <main
              key={language}
              className={`main-content-offset ${styles.main}`}
            >
              <Routes />
            </main>
            <StorageWarning key={language} />
          </div>
        </BoardAppearanceProvider>
      </ModalProvider>
    </FenBatchProvider>
  );
});
