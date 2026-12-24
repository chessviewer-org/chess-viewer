import { createContext, useContext } from 'react';

import type { ModalType } from '@/ui/Modal/Modal';

interface ModalContextType {
  showAlert: (
    title: string,
    message: string,
    type?: ModalType
  ) => Promise<void>;
  showConfirm: (
    title: string,
    message: string,
    type?: ModalType
  ) => Promise<boolean>;
  openAuthModal: (tab: 'signin' | 'signup' | 'security') => void;
}

export const ModalContext = createContext<ModalContextType | undefined>(
  undefined
);

export function useModal() {
  const context = useContext(ModalContext);
  if (!context) {
    throw new Error('useModal must be used within a ModalProvider');
  }
  return context;
}
