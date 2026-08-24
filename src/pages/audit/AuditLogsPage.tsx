import React, { useState, useEffect } from 'react';
import { ShieldCheck, UserCheck, FileText, Lock } from 'lucide-react';
import { AuditLog } from '../../types';
import { api } from '../../services/api';
import { DataTable, Column } from '../../components/common/DataTable';
import { Badge } from '../../components/common/Badge';
import { formatDateTime } from '../../config/appConfig';

export const AuditLogsPage: React.FC = () => {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchLogs = async () => {
    setIsLoading(true);
    const res = await api.getAuditLogs();
    if (res.success && res.data) {
      setLogs(res.data);
    }
    setIsLoading(false);
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  const columns: Column<AuditLog>[] = [
    {
      header: 'Timestamp',
      accessor: 'createdAt',
      sortable: true,
      render: (log) => (
        <span className="font-mono text-xs text-slate-700">{formatDateTime(log.createdAt)}</span>
      ),
    },
    {
      header: 'User / Staff',
      accessor: 'userName',
      sortable: true,
      render: (log) => (
        <div>
          <span className="font-bold text-slate-900 text-xs">{log.userName || 'System'}</span>
          <span className="text-[11px] text-slate-400 block font-mono">IP: {log.ipAddress || '127.0.0.1'}</span>
        </div>
      ),
    },
    {
      header: 'Action Event',
      accessor: 'action',
      sortable: true,
      render: (log) => {
        const isAuth = log.action.includes('AUTH') || log.action.includes('LOGIN');
        const isDelete = log.action.includes('DELETE') || log.action.includes('CANCEL');
        return (
          <Badge
            variant={isDelete ? 'danger' : isAuth ? 'info' : 'neutral'}
            size="sm"
          >
            {log.action}
          </Badge>
        );
      },
    },
    {
      header: 'Entity / Resource',
      accessor: 'entityType',
      render: (log) => (
        <div className="text-xs">
          <span className="font-semibold text-slate-800">{log.entityType}</span>
          {log.entityId && (
            <span className="text-[11px] text-slate-400 font-mono block">ID: {log.entityId.slice(0, 12)}...</span>
          )}
        </div>
      ),
    },
    {
      header: 'Audit Metadata Details',
      render: (log) => (
        <div className="text-xs text-slate-600 font-mono bg-slate-50 p-1.5 rounded max-w-md truncate">
          {JSON.stringify(log.details)}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl font-bold text-slate-900 tracking-tight">
          System Security & Regulatory Audit Trail
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Immutable forensic log of all user logins, dispensing transactions, formulary updates, and security events.
        </p>
      </div>

      {/* Main Table */}
      <DataTable
        data={logs}
        columns={columns}
        searchPlaceholder="Search audit trails by user, action, or entity..."
        searchKeys={['userName', 'action', 'entityType']}
        exportFileName="pharmacy_audit_trail"
        isLoading={isLoading}
      />
    </div>
  );
};
