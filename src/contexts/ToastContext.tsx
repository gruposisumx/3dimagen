import React, { createContext, useContext } from 'react';
import { useToast, Toast, ToastContainer } from '../components/ErrorToast';

interface ToastContextType {
  showSuccess: (title: string, message: string, duration?: number) => string;
  showError: (title: string, message: string, duration?: number, action?: Toast['action']) => string;
  showWarning: (title: string, message: string, duration?: number) => string;
  showInfo: (title: string, message: string, duration?: number) => string;
  removeToast: (id: string) => void;
  clearToasts: () => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const {
    toasts,
    removeToast,
    clearToasts,
    showSuccess,
    showError,
    showWarning,
    showInfo
  } = useToast();

  const value = {
    showSuccess,
    showError,
    showWarning,
    showInfo,
    removeToast,
    clearToasts
  };

  return (
    <ToastContext.Provider value={value}>
      {children}
      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </ToastContext.Provider>
  );
}

export function useToastContext() {
  const context = useContext(ToastContext);
  if (context === undefined) {
    throw new Error('useToastContext must be used within a ToastProvider');
  }
  return context;
}