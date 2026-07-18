'use client';
import React, { createContext, useContext, useState } from 'react';

type VaultContextType = {
  currentPath: string;
  setCurrentPath: (path: string) => void;
  selectedDocId: string | null;
  setSelectedDocId: (id: string | null) => void;
  refreshTrigger: number;
  triggerRefresh: () => void;
};

const VaultContext = createContext<VaultContextType | undefined>(undefined);

export function VaultProvider({ children }: { children: React.ReactNode }) {
  const [currentPath, setCurrentPath] = useState('/');
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const triggerRefresh = () => setRefreshTrigger((prev) => prev + 1);

  return (
    <VaultContext.Provider
      value={{
        currentPath,
        setCurrentPath,
        selectedDocId,
        setSelectedDocId,
        refreshTrigger,
        triggerRefresh,
      }}
    >
      {children}
    </VaultContext.Provider>
  );
}

export function useVault() {
  const context = useContext(VaultContext);
  if (!context) {
    throw new Error('useVault must be used within a VaultProvider');
  }
  return context;
}
