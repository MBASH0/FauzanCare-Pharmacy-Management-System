import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SettingsProvider } from './context/SettingsContext';
import { NotificationProvider } from './context/NotificationContext';
import { Sidebar, NavTab } from './components/layout/Sidebar';
import { Header } from './components/layout/Header';
import { LoginPage } from './pages/auth/LoginPage';
import { DashboardPage } from './pages/dashboard/DashboardPage';
import { PosPage } from './pages/pos/PosPage';
import { MedicinesPage } from './pages/medicines/MedicinesPage';
import { BatchesPage } from './pages/batches/BatchesPage';
import { InventoryPage } from './pages/inventory/InventoryPage';
import { PrescriptionsPage } from './pages/prescriptions/PrescriptionsPage';
import { CustomersPage } from './pages/customers/CustomersPage';
import { SuppliersPage } from './pages/suppliers/SuppliersPage';
import { PurchaseOrdersPage } from './pages/purchasing/PurchaseOrdersPage';
import { ReturnsPage } from './pages/returns/ReturnsPage';
import { FinancePage } from './pages/finance/FinancePage';
import { ReportsPage } from './pages/reports/ReportsPage';
import { NotificationsPage } from './pages/notifications/NotificationsPage';
import { AuditLogsPage } from './pages/audit/AuditLogsPage';
import { SettingsPage as SettingsView } from './pages/settings/SettingsPage';

const MainLayout: React.FC = () => {
  const { user, isAuthenticated, isLoading } = useAuth();
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-3 border-teal-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-bold text-slate-700 uppercase tracking-widest">
            Initializing FauzanCare PMS...
          </p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <LoginPage />;
  }

  return (
    <div className="min-h-screen bg-slate-50 flex overflow-hidden">
      {/* Sidebar Navigation */}
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        isCollapsed={isSidebarCollapsed}
        setIsCollapsed={setIsSidebarCollapsed}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        <Header
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          onToggleSidebar={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
        />

        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <div className="max-w-7xl mx-auto">
            {activeTab === 'dashboard' && (
              <DashboardPage onNavigate={(tab) => setActiveTab(tab)} />
            )}
            {activeTab === 'pos' && <PosPage />}
            {activeTab === 'medicines' && <MedicinesPage />}
            {activeTab === 'batches' && <BatchesPage />}
            {activeTab === 'inventory' && <InventoryPage />}
            {activeTab === 'prescriptions' && (
              <PrescriptionsPage onNavigateToPos={() => setActiveTab('pos')} />
            )}
            {activeTab === 'customers' && <CustomersPage />}
            {activeTab === 'suppliers' && <SuppliersPage />}
            {activeTab === 'purchasing' && <PurchaseOrdersPage />}
            {activeTab === 'returns' && <ReturnsPage />}
            {activeTab === 'finance' && <FinancePage />}
            {activeTab === 'reports' && <ReportsPage />}
            {activeTab === 'notifications' && <NotificationsPage />}
            {activeTab === 'audit' && <AuditLogsPage />}
            {activeTab === 'settings' && <SettingsView />}
          </div>
        </main>
      </div>
    </div>
  );
};

export default function App() {
  return (
    <SettingsProvider>
      <AuthProvider>
        <NotificationProvider>
          <MainLayout />
        </NotificationProvider>
      </AuthProvider>
    </SettingsProvider>
  );
}
