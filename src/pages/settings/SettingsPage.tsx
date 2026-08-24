import React, { useState, useEffect } from 'react';
import { Settings as SettingsIcon, Users, Database, Shield, Download, Upload, Plus, CheckCircle2 } from 'lucide-react';
import { useSettings } from '../../context/SettingsContext';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import { User, UserRole } from '../../types';
import { Badge } from '../../components/common/Badge';
import { Modal } from '../../components/common/Modal';

export const SettingsPage: React.FC = () => {
  const { settings, updateSettings, formatMoney } = useSettings();
  const { user: currentUser, hasRole } = useAuth();

  const [activeTab, setActiveTab] = useState<'GENERAL' | 'USERS' | 'DATABASE'>('GENERAL');
  const [users, setUsers] = useState<User[]>([]);
  const [isLoadingUsers, setIsLoadingUsers] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // General Settings Form
  const [formData, setFormData] = useState({
    pharmacyName: settings.pharmacyName,
    address: settings.address,
    phone: settings.phone,
    email: settings.email,
    currency: settings.currency,
    currencySymbol: settings.currencySymbol,
    taxRate: settings.taxRate,
    expiryAlertDays: settings.expiryAlertDays,
    lowStockThreshold: settings.lowStockThreshold,
    receiptFooter: settings.receiptFooter,
  });

  // New User Modal
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [userData, setUserData] = useState({
    username: '',
    fullName: '',
    email: '',
    password: '',
    role: 'CASHIER' as UserRole,
  });

  const fetchUsers = async () => {
    setIsLoadingUsers(true);
    const res = await api.getUsers();
    if (res.success && res.data) {
      setUsers(res.data);
    }
    setIsLoadingUsers(false);
  };

  useEffect(() => {
    if (activeTab === 'USERS') {
      fetchUsers();
    }
  }, [activeTab]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const success = await updateSettings(formData);
    if (success) {
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userData.username || !userData.password) return;

    const res = await api.createUser(userData);
    if (res.success && res.data) {
      setUsers((prev) => [...prev, res.data]);
      setIsUserModalOpen(false);
      setUserData({
        username: '',
        fullName: '',
        email: '',
        password: '',
        role: 'CASHIER',
      });
    }
  };

  const handleDownloadBackup = async () => {
    const res = await api.exportDatabaseBackup();
    if (res.success && res.data) {
      const blob = new Blob([JSON.stringify(res.data, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `medicare_pms_backup_${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl font-bold text-slate-900 tracking-tight">
          System Administration & Configuration
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Manage pharmacy branding, staff access controls, clinical thresholds, and secure backups.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200 gap-6 text-xs font-bold">
        <button
          type="button"
          onClick={() => setActiveTab('GENERAL')}
          className={`pb-3 border-b-2 transition-colors flex items-center gap-2 ${
            activeTab === 'GENERAL'
              ? 'border-teal-600 text-teal-700'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <SettingsIcon className="w-4 h-4" />
          <span>Pharmacy & Tax Profile</span>
        </button>

        {hasRole(['ADMIN', 'MANAGER']) && (
          <button
            type="button"
            onClick={() => setActiveTab('USERS')}
            className={`pb-3 border-b-2 transition-colors flex items-center gap-2 ${
              activeTab === 'USERS'
                ? 'border-teal-600 text-teal-700'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Staff User Roles ({users.length || '•'})</span>
          </button>
        )}

        {hasRole(['ADMIN']) && (
          <button
            type="button"
            onClick={() => setActiveTab('DATABASE')}
            className={`pb-3 border-b-2 transition-colors flex items-center gap-2 ${
              activeTab === 'DATABASE'
                ? 'border-teal-600 text-teal-700'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            <Database className="w-4 h-4" />
            <span>Database Backup & Restore</span>
          </button>
        )}
      </div>

      {/* General Settings */}
      {activeTab === 'GENERAL' && (
        <form onSubmit={handleSaveSettings} className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-xs space-y-6 max-w-3xl">
          {saveSuccess && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-2 text-xs text-emerald-800 font-semibold">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Settings updated and synced successfully!</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Pharmacy Trade Name</label>
              <input
                type="text"
                value={formData.pharmacyName}
                onChange={(e) => setFormData({ ...formData, pharmacyName: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Primary Phone Number</label>
              <input
                type="text"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Contact Email</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Physical Dispensary Address</label>
              <input
                type="text"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-100">
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Currency Symbol</label>
              <input
                type="text"
                value={formData.currencySymbol}
                onChange={(e) => setFormData({ ...formData, currencySymbol: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">VAT / Sales Tax (%)</label>
              <input
                type="number"
                step="0.1"
                value={formData.taxRate}
                onChange={(e) => setFormData({ ...formData, taxRate: Number(e.target.value) })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Expiry Alert Horizon (Days)</label>
              <input
                type="number"
                value={formData.expiryAlertDays}
                onChange={(e) => setFormData({ ...formData, expiryAlertDays: Number(e.target.value) })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="space-y-1 pt-2">
            <label className="block text-xs font-semibold text-slate-700">Thermal POS Receipt Footer Notice</label>
            <input
              type="text"
              value={formData.receiptFooter}
              onChange={(e) => setFormData({ ...formData, receiptFooter: e.target.value })}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
            />
          </div>

          <div className="pt-4 border-t border-slate-100 flex justify-end">
            <button
              type="submit"
              className="px-6 py-2 bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold rounded-xl shadow-xs"
            >
              Save Configuration
            </button>
          </div>
        </form>
      )}

      {/* Staff User Management */}
      {activeTab === 'USERS' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="font-bold text-sm text-slate-900">Staff Accounts & Access Controls</h3>
            <button
              type="button"
              onClick={() => setIsUserModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold rounded-xl shadow-xs"
            >
              <Plus className="w-4 h-4" />
              <span>Add Staff Member</span>
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs divide-y divide-slate-100 overflow-hidden">
            {users.map((u) => (
              <div key={u.id} className="p-4 flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-xs text-slate-900">{u.fullName}</span>
                    <Badge variant={u.role === 'ADMIN' ? 'danger' : 'info'} size="sm">
                      {u.role}
                    </Badge>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Username: @{u.username} • Email: {u.email}
                  </p>
                </div>
                <Badge variant={u.isActive ? 'success' : 'neutral'} size="sm">
                  {u.isActive ? 'Active' : 'Disabled'}
                </Badge>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Database Backup & Restore */}
      {activeTab === 'DATABASE' && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-xs space-y-6 max-w-2xl">
          <div className="space-y-1">
            <h3 className="font-bold text-sm text-slate-900">Cold-Storage Database Backup</h3>
            <p className="text-xs text-slate-500">
              Download a complete JSON snapshot of all inventory batches, customer accounts, sales transactions, and audit logs.
            </p>
          </div>

          <button
            type="button"
            onClick={handleDownloadBackup}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold rounded-xl shadow-xs"
          >
            <Download className="w-4 h-4" />
            <span>Download Full JSON Database Snapshot</span>
          </button>
        </div>
      )}

      {/* Add User Modal */}
      <Modal
        isOpen={isUserModalOpen}
        onClose={() => setIsUserModalOpen(false)}
        title="Add Staff Member"
        maxWidth="md"
      >
        <form onSubmit={handleCreateUser} className="space-y-4">
          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-700">Full Name *</label>
            <input
              type="text"
              required
              value={userData.fullName}
              onChange={(e) => setUserData({ ...userData, fullName: e.target.value })}
              placeholder="e.g. Dr. Michael Roberts"
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Username *</label>
              <input
                type="text"
                required
                value={userData.username}
                onChange={(e) => setUserData({ ...userData, username: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Password *</label>
              <input
                type="password"
                required
                value={userData.password}
                onChange={(e) => setUserData({ ...userData, password: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Email Address</label>
              <input
                type="email"
                value={userData.email}
                onChange={(e) => setUserData({ ...userData, email: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Role</label>
              <select
                value={userData.role}
                onChange={(e) => setUserData({ ...userData, role: e.target.value as UserRole })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              >
                <option value="ADMIN">ADMIN (Full Access)</option>
                <option value="MANAGER">MANAGER</option>
                <option value="PHARMACIST">PHARMACIST (Rx & Dispense)</option>
                <option value="CASHIER">CASHIER (POS Only)</option>
                <option value="INVENTORY_MANAGER">INVENTORY_MANAGER</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsUserModalOpen(false)}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold rounded-xl shadow-xs"
            >
              Create Staff User
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
