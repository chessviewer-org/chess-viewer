import { type ReactNode, useCallback, useMemo, useState } from 'react';

import { useNavigate } from '@/lib/routing/hooks/useRouting';
import { Modal, type ModalType } from '@/ui/Modal/Modal';

import { ModalContext } from './hooks/useModal';

interface ModalState {
  isOpen: boolean;
  title: string;
  message: string;
  type: ModalType;
  onConfirm: () => void;
  onCancel: () => void;
}

const AUTH_ROUTES = {
  signin: '/auth/sign-in',
  signup: '/auth/sign-up',
  security: '/settings?tab=security'
} as const;

interface ModalProviderProps {
  children: ReactNode;
}

export function ModalProvider({ children }: ModalProviderProps) {
  const navigate = useNavigate();
  const openAuthModal = useCallback(
    (tab: 'signin' | 'signup' | 'security') => {
      navigate(AUTH_ROUTES[tab]);
    },
    [navigate]
  );
  const [modalState, setModalState] = useState<ModalState>({
    isOpen: false,
    title: '',
    message: '',
    type: 'info',
    onConfirm: () => {},
    onCancel: () => {}
  });

  const showConfirm = useCallback(
    (title: string, message: string, type: ModalType = 'warning') =>
      new Promise<boolean>((resolve) => {
        const answer = (confirmed: boolean) => () => {
          setModalState((prev) => ({ ...prev, isOpen: false }));
          resolve(confirmed);
        };
        setModalState({
          isOpen: true,
          title,
          message,
          type,
          onConfirm: answer(true),
          onCancel: answer(false)
        });
      }),
    []
  );

  const showAlert = useCallback(
    async (title: string, message: string, type: ModalType = 'info') => {
      await showConfirm(title, message, type);
    },
    [showConfirm]
  );

  const value = useMemo(
    () => ({ showAlert, showConfirm, openAuthModal }),
    [showAlert, showConfirm, openAuthModal]
  );

  return (
    <ModalContext.Provider value={value}>
      {children}
      <Modal
        isOpen={modalState.isOpen}
        title={modalState.title}
        message={modalState.message}
        type={modalState.type}
        onConfirm={modalState.onConfirm}
        onCancel={modalState.onCancel}
      />
    </ModalContext.Provider>
  );
}
