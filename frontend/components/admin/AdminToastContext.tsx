'use client';

import React, { createContext, useCallback, useContext, useState } from 'react';
import { CheckCircle2, AlertCircle } from 'lucide-react';

interface ToastItem {
  id: number;
  message: string;
  type: 'success' | 'error' | 'info';
}

interface AdminToastContextValue {
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

const AdminToastContext = createContext<AdminToastContextValue>({
  showToast: () => {},
});

export function AdminToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const showToast = useCallback(
    (message: string, type: 'success' | 'error' | 'info' = 'success') => {
      const id = Date.now() + Math.floor(Math.random() * 1000);
      setToasts((prev) => [...prev, { id, message, type }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    []
  );

  return (
    <AdminToastContext.Provider value={{ showToast }}>
      {children}
      <div className="fixed right-4 top-4 z-[100] flex max-w-[calc(100vw-2rem)] flex-col gap-2 pointer-events-none sm:right-5 sm:top-5">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto inline-flex items-center gap-2 px-5 py-3 text-xs font-medium tracking-wide border rounded-full shadow-lg transition-all ${
              t.type === 'error'
                ? 'bg-[#7A2326] text-[#FFFDF9] border-[#FF8AA2]/40'
                : 'bg-[#472807] text-[#FFDEC1] border-[#946B4A]'
            }`}
          >
            {t.type === 'error' ? (
              <AlertCircle className="w-4 h-4 text-[#FF8AA2] shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-[#FFDEC1] shrink-0" />
            )}
            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </AdminToastContext.Provider>
  );
}

export function useAdminToast() {
  return useContext(AdminToastContext);
}
