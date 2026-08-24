import React, { createContext, useContext, useState, useEffect } from 'react';
import { SystemSettings } from '../types';
import { defaultSettings } from '../config/appConfig';
import { api } from '../services/api';

interface SettingsContextType {
  settings: SystemSettings;
  updateSettings: (newSettings: Partial<SystemSettings>) => Promise<boolean>;
  formatMoney: (amount: number) => string;
  refreshSettings: () => Promise<void>;
}

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

export const SettingsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<SystemSettings>(defaultSettings);

  const refreshSettings = async () => {
    const res = await api.getSettings();
    if (res.success && res.data) {
      setSettings(res.data);
    }
  };

  useEffect(() => {
    refreshSettings();
  }, []);

  const updateSettings = async (newSettings: Partial<SystemSettings>): Promise<boolean> => {
    const res = await api.updateSettings(newSettings);
    if (res.success && res.data) {
      setSettings(res.data);
      return true;
    }
    return false;
  };

  const formatMoney = (amount: number): string => {
    const abs = Math.abs(amount).toLocaleString('en-NG', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    return amount < 0 ? `-${settings.currencySymbol}${abs}` : `${settings.currencySymbol}${abs}`;
  };

  return (
    <SettingsContext.Provider
      value={{
        settings,
        updateSettings,
        formatMoney,
        refreshSettings,
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
};

export const useSettings = () => {
  const context = useContext(SettingsContext);
  if (!context) {
    throw new Error('useSettings must be used within a SettingsProvider');
  }
  return context;
};
