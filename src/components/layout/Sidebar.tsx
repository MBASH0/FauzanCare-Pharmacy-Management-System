import React from 'react';
import {
  LayoutDashboard,
  ShoppingCart,
  Pill,
  Layers,
  FileText,
  Users,
  Truck,
  RotateCcw,
  DollarSign,
  BarChart3,
  Sliders,
  History,
  Bell,
  ShieldCheck,
  Package,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationContext';
import { useSettings } from '../../context/SettingsContext';
import { Role } from '../../types';

export type NavTab =
  | 'dashboard'
  | 'pos'
  | 'medicines'
  | 'batches'
  | 'inventory'
  | 'prescriptions'
  | 'customers'
  | 'suppliers'
  | 'purchasing'
  | 'returns'
  | 'finance'
  | 'reports'
  | 'audit'
  | 'notifications'
  | 'settings';

interface SidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  isCollapsed?: boolean;
  setIsCollapsed?: (collapsed: boolean) => void;
}

interface NavItem {
  id: NavTab;
  label: string;
  icon: React.ElementType;
  colorClass: string;
  activeClass: string;
  roles?: Role[];
  badgeCount?: number;
  highlight?: boolean;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  isCollapsed = false,
  setIsCollapsed,
}) => {
  const { user, hasRole } = useAuth();
  const { unreadCount } = useNotifications();
  const { settings } = useSettings();

  const navSections: { title?: string; items: NavItem[] }[] = [
    {
      items: [
        {
          id: 'dashboard',
          label: 'Dashboard',
          icon: LayoutDashboard,
          colorClass: 'text-sky-500 bg-sky-50',
          activeClass: 'bg-sky-50 text-sky-700 border-sky-200',
        },
        {
          id: 'pos',
          label: 'Point of Sale (POS)',
          icon: ShoppingCart,
          colorClass: 'text-emerald-600 bg-emerald-50',
          activeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
          highlight: true,
        },
      ],
    },
    {
      title: 'Pharmaceutical Stock',
      items: [
        {
          id: 'medicines',
          label: 'Medicines Formulary',
          icon: Pill,
          colorClass: 'text-purple-600 bg-purple-50',
          activeClass: 'bg-purple-50 text-purple-700 border-purple-200',
        },
        {
          id: 'batches',
          label: 'FEFO Batch Tracker',
          icon: Layers,
          colorClass: 'text-amber-600 bg-amber-50',
          activeClass: 'bg-amber-50 text-amber-700 border-amber-200',
        },
        {
          id: 'inventory',
          label: 'Stock Adjustments',
          icon: Package,
          colorClass: 'text-indigo-600 bg-indigo-50',
          activeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
        },
      ],
    },
    {
      title: 'Clinical & Sales',
      items: [
        {
          id: 'prescriptions',
          label: 'Prescriptions (Rx)',
          icon: FileText,
          colorClass: 'text-rose-600 bg-rose-50',
          activeClass: 'bg-rose-50 text-rose-700 border-rose-200',
        },
        {
          id: 'customers',
          label: 'Patients & Debtors',
          icon: Users,
          colorClass: 'text-teal-600 bg-teal-50',
          activeClass: 'bg-teal-50 text-teal-700 border-teal-200',
        },
        {
          id: 'returns',
          label: 'Returns & Refunds',
          icon: RotateCcw,
          colorClass: 'text-orange-600 bg-orange-50',
          activeClass: 'bg-orange-50 text-orange-700 border-orange-200',
        },
      ],
    },
    {
      title: 'Supply Chain & Finance',
      items: [
        {
          id: 'suppliers',
          label: 'Suppliers Directory',
          icon: Truck,
          colorClass: 'text-fuchsia-600 bg-fuchsia-50',
          activeClass: 'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200',
        },
        {
          id: 'purchasing',
          label: 'Purchase Orders',
          icon: Package,
          colorClass: 'text-blue-600 bg-blue-50',
          activeClass: 'bg-blue-50 text-blue-700 border-blue-200',
        },
        {
          id: 'finance',
          label: 'Finance & Expenses',
          icon: DollarSign,
          colorClass: 'text-emerald-600 bg-emerald-50',
          activeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
          roles: ['ADMIN', 'MANAGER'],
        },
        {
          id: 'reports',
          label: 'Reports & Analytics',
          icon: BarChart3,
          colorClass: 'text-amber-600 bg-amber-50',
          activeClass: 'bg-amber-50 text-amber-700 border-amber-200',
          roles: ['ADMIN', 'MANAGER'],
        },
      ],
    },
    {
      title: 'Management & System',
      items: [
        {
          id: 'notifications',
          label: 'Alerts & Expiry',
          icon: Bell,
          colorClass: 'text-red-500 bg-red-50',
          activeClass: 'bg-red-50 text-red-700 border-red-200',
          badgeCount: unreadCount,
        },
        {
          id: 'audit',
          label: 'Audit Trail',
          icon: History,
          colorClass: 'text-slate-600 bg-slate-100',
          activeClass: 'bg-slate-100 text-slate-800 border-slate-300',
          roles: ['ADMIN', 'MANAGER'],
        },
        {
          id: 'settings',
          label: 'System Settings',
          icon: Sliders,
          colorClass: 'text-indigo-600 bg-indigo-50',
          activeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
          roles: ['ADMIN'],
        },
      ],
    },
  ];

  const handleItemClick = (id: NavTab) => {
    onSelectTab(id);
    if (setIsCollapsed) {
      setIsCollapsed(true);
    }
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {!isCollapsed && (
        <div
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-40 md:hidden"
          onClick={() => setIsCollapsed && setIsCollapsed(true)}
        />
      )}

      <aside
        className={`fixed md:static inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-slate-200 bg-white h-screen shrink-0 font-sans select-none shadow-xs transition-transform duration-200 ease-in-out ${
          isCollapsed ? '-translate-x-full md:translate-x-0' : 'translate-x-0'
        }`}
      >
        {/* Brand Header */}
        <div className="flex h-16 items-center gap-3 border-b border-slate-100 px-5 bg-linear-to-r from-emerald-50/40 via-white to-teal-50/30">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-linear-to-br from-emerald-500 to-teal-600 text-white shadow-sm shadow-emerald-200">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div className="overflow-hidden">
            <span className="text-sm font-extrabold tracking-tight text-slate-900 block truncate">
              {settings.pharmacyName || 'FauzanCare PMS'}
            </span>
            <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider block">
              Pharmacy ERP System
            </span>
          </div>
        </div>

        {/* Navigation List */}
        <nav className="flex-1 space-y-1 p-3 overflow-y-auto">
          {navSections.map((section, sIdx) => {
            const visibleItems = section.items.filter(
              (item) => !item.roles || hasRole(item.roles)
            );

            if (visibleItems.length === 0) return null;

            return (
              <div key={sIdx} className="space-y-1">
                {section.title && (
                  <div className="px-3 pt-3 pb-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                    {section.title}
                  </div>
                )}

                {visibleItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleItemClick(item.id)}
                      className={`w-full flex items-center justify-between gap-3 rounded-xl px-2.5 py-2 text-xs transition-all text-left border cursor-pointer ${
                        isActive
                          ? `${item.activeClass} font-bold shadow-xs`
                          : 'border-transparent text-slate-600 font-medium hover:bg-slate-50 hover:text-slate-900'
                      }`}
                    >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                          isActive ? 'bg-white shadow-2xs' : item.colorClass
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </div>
                      <span className="truncate">{item.label}</span>
                    </div>

                    {item.badgeCount !== undefined && item.badgeCount > 0 && (
                      <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1.5 text-[10px] font-extrabold text-white shadow-xs">
                        {item.badgeCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          );
        })}
      </nav>

      {/* User Profile Footer */}
      <div className="border-t border-slate-100 p-3.5 bg-slate-50/50">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 overflow-hidden rounded-xl bg-linear-to-tr from-emerald-600 to-teal-500 flex items-center justify-center text-white font-extrabold text-xs shadow-xs">
            {user?.fullName ? user.fullName.slice(0, 2).toUpperCase() : 'FC'}
          </div>
          <div className="flex-1 overflow-hidden">
            <p className="truncate text-xs font-bold text-slate-900">{user?.fullName || 'Active Staff'}</p>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <p className="text-[10px] font-semibold text-emerald-700 truncate">{user?.role || 'Administrator'}</p>
            </div>
          </div>
        </div>
      </div>
    </aside>
    </>
  );
};

