import React, { useState } from 'react';
import {
  Bell,
  Search,
  User as UserIcon,
  LogOut,
  Sparkles,
  ChevronDown,
  Shield,
  Scan,
  AlertCircle,
  Menu,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationContext';
import { useSettings } from '../../context/SettingsContext';
import { Role } from '../../types';
import { NavTab } from './Sidebar';
import { BarcodeScannerModal } from '../common/BarcodeScannerModal';
import { AiInsightsModal } from '../ai/AiInsightsModal';

interface HeaderProps {
  activeTab?: NavTab;
  onSelectTab?: (tab: NavTab) => void;
  onToggleSidebar?: () => void;
  onOpenNotifications?: () => void;
}

const TAB_TITLES: Record<NavTab, string> = {
  dashboard: 'Executive Operations Dashboard',
  pos: 'Point of Sale (POS) Counter',
  medicines: 'Pharmaceutical Stock & Formulary',
  batches: 'FEFO Batch Expiration Tracking',
  inventory: 'Stock Adjustments & Movement Audit',
  prescriptions: 'Clinical Prescriptions (Rx) & Dispensing',
  customers: 'Patients & Debtors Registry',
  returns: 'Returns, Restocking & Customer Refunds',
  suppliers: 'Supply Chain & Wholesalers Directory',
  purchasing: 'Purchase Orders & Restock Requisitions',
  finance: 'Financial Management & P&L',
  reports: 'Executive Reports & Analytics',
  notifications: 'Safety Alerts & Expiry Horizon',
  audit: 'Regulatory Compliance & Audit Trail',
  settings: 'System Configuration & Security',
};

export const Header: React.FC<HeaderProps> = ({
  activeTab = 'dashboard',
  onSelectTab,
  onToggleSidebar,
  onOpenNotifications,
}) => {
  const { user, logout, quickSwitchRole } = useAuth();
  const { unreadCount } = useNotifications();
  const { settings } = useSettings();

  const [isRoleMenuOpen, setIsRoleMenuOpen] = useState(false);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [isAiOpen, setIsAiOpen] = useState(false);

  const roles: { role: Role; label: string; desc: string }[] = [
    { role: 'ADMIN', label: 'Administrator', desc: 'Full system access & settings' },
    { role: 'PHARMACIST', label: 'Pharmacist', desc: 'Dispensing & Rx approval' },
    { role: 'CASHIER', label: 'Cashier', desc: 'POS checkout & customer receipts' },
    { role: 'INVENTORY_MANAGER', label: 'Inventory Manager', desc: 'Stock, batches & POs' },
    { role: 'MANAGER', label: 'Pharmacy Manager', desc: 'Reports, finances & team' },
  ];

  const handleOpenAlerts = () => {
    if (onSelectTab) {
      onSelectTab('notifications');
    } else if (onOpenNotifications) {
      onOpenNotifications();
    }
  };

  return (
    <header className="flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6 lg:px-8 sticky top-0 z-30 font-sans select-none shadow-2xs">
      {/* Left: Mobile Toggle & Dynamic Breadcrumbs */}
      <div className="flex items-center gap-2.5 sm:gap-4 text-xs sm:text-sm min-w-0">
        {onToggleSidebar && (
          <button
            type="button"
            onClick={onToggleSidebar}
            className="md:hidden p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg"
            title="Toggle Menu"
          >
            <Menu className="w-5 h-5" />
          </button>
        )}

        <div className="flex items-center gap-2 min-w-0 truncate">
          <button
            type="button"
            onClick={() => onSelectTab && onSelectTab('dashboard')}
            className="text-slate-400 hover:text-slate-700 transition-colors font-medium hidden sm:inline"
          >
            Home
          </button>
          <svg className="h-4 w-4 text-slate-300 hidden sm:inline shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path d="M9 5l7 7-7 7" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
          </svg>
          <span className="font-extrabold text-slate-900 truncate">
            {TAB_TITLES[activeTab] || settings.pharmacyName || 'FauzanCare PMS'}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setIsScannerOpen(true)}
          className="hidden xl:inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors ml-2 cursor-pointer"
          title="Quick Barcode Scanner"
        >
          <Scan className="w-3.5 h-3.5 text-emerald-600" />
          <span>Quick Scanner</span>
        </button>
      </div>

      {/* Right / AI Advisor, Role Switcher, Notifications & User Info */}
      <div className="flex items-center gap-2 sm:gap-3.5">
        {/* AI Advisor Button */}
        <button
          type="button"
          onClick={() => setIsAiOpen(true)}
          className="inline-flex items-center gap-1.5 sm:gap-2 rounded-xl bg-linear-to-r from-violet-600 to-indigo-600 px-3 sm:px-3.5 py-1.5 text-xs font-bold text-white shadow-xs hover:from-violet-700 hover:to-indigo-700 transition-all cursor-pointer shadow-indigo-100 hover:shadow-md"
        >
          <Sparkles className="w-3.5 h-3.5 text-amber-300 animate-spin-slow" />
          <span className="hidden sm:inline">AI Advisor</span>
          <span className="sm:hidden">AI</span>
        </button>

        {/* Role Quick Switcher */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setIsRoleMenuOpen(!isRoleMenuOpen)}
            className="inline-flex items-center gap-1.5 sm:gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-2.5 sm:px-3 py-1.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100 transition-colors shadow-2xs cursor-pointer"
          >
            <Shield className="w-3.5 h-3.5 text-emerald-600" />
            <span className="text-emerald-900 max-w-[90px] sm:max-w-none truncate">{user?.role}</span>
            <ChevronDown className="w-3 h-3 text-emerald-600" />
          </button>

          {isRoleMenuOpen && (
            <div
              className="absolute right-0 mt-2 w-64 bg-white rounded-xl shadow-lg border border-slate-200 py-1.5 z-50 text-xs animate-in fade-in"
              onClick={() => setIsRoleMenuOpen(false)}
            >
              <div className="px-3 py-1.5 border-b border-slate-100 font-bold text-slate-400 uppercase tracking-wider text-[10px]">
                Active Staff Profile
              </div>
              {roles.map((r) => (
                <button
                  key={r.role}
                  type="button"
                  onClick={() => quickSwitchRole(r.role)}
                  className={`w-full text-left px-3 py-2 hover:bg-slate-50 flex items-start justify-between transition-colors ${
                    user?.role === r.role ? 'bg-emerald-50 text-emerald-800 font-semibold' : 'text-slate-700'
                  }`}
                >
                  <div>
                    <p className="font-semibold">{r.label}</p>
                    <p className="text-[10px] text-slate-400">{r.desc}</p>
                  </div>
                  {user?.role === r.role && <span className="text-emerald-600 font-bold">✓</span>}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Notifications Icon Button */}
        <button
          type="button"
          onClick={handleOpenAlerts}
          className="relative p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
          title="System Alerts & Expiry Horizon"
        >
          <Bell className="w-5 h-5" />
          {unreadCount > 0 && (
            <span className="absolute 0.5 top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white shadow-xs animate-pulse">
              {unreadCount}
            </span>
          )}
        </button>

        {/* Logout */}
        <button
          type="button"
          onClick={logout}
          className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
          title="Sign Out"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>

      {/* Barcode Scanner Modal */}
      <BarcodeScannerModal
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        onMedicineScanned={() => {
          setIsScannerOpen(false);
          if (onSelectTab) onSelectTab('medicines');
        }}
      />

      {/* AI Advisor Modal */}
      <AiInsightsModal isOpen={isAiOpen} onClose={() => setIsAiOpen(false)} />
    </header>
  );
};
