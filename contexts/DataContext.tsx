import React, { createContext, useContext, useState, ReactNode } from 'react';
import { RepoMinutes, QuotaUsage } from '../types/github';

interface DataContextType {
  repos: RepoMinutes[];
  setRepos: (repos: RepoMinutes[]) => void;
  quotaUsage: QuotaUsage | null;
  setQuotaUsage: (usage: QuotaUsage | null) => void;
  errors: string[];
  setErrors: (errors: string[]) => void;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

export function DataProvider({ children }: { children: ReactNode }) {
  const [repos, setRepos] = useState<RepoMinutes[]>([]);
  const [quotaUsage, setQuotaUsage] = useState<QuotaUsage | null>(null);
  const [errors, setErrors] = useState<string[]>([]);

  return (
    <DataContext.Provider value={{ repos, setRepos, quotaUsage, setQuotaUsage, errors, setErrors }}>
      {children}
    </DataContext.Provider>
  );
}

export function useData() {
  const context = useContext(DataContext);
  if (!context) {
    throw new Error('useData must be used within DataProvider');
  }
  return context;
}
