import React from 'react';
import { Bell, AlertTriangle, AlertCircle, Info, CheckCircle2, Trash2 } from 'lucide-react';
import { useNotifications } from '../../context/NotificationContext';
import { Badge } from '../../components/common/Badge';
import { formatDateTime } from '../../config/appConfig';

export const NotificationsPage: React.FC = () => {
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            Safety & System Notifications Center
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time regulatory alerts, FEFO expiration warnings, low-stock triggers, and debt reminders.
          </p>
        </div>

        {unreadCount > 0 && (
          <button
            type="button"
            onClick={markAllAsRead}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-teal-700 bg-teal-50 hover:bg-teal-100 rounded-xl border border-teal-200 transition-colors"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Mark All as Read ({unreadCount})</span>
          </button>
        )}
      </div>

      {/* Notifications List */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs divide-y divide-slate-100 overflow-hidden">
        {notifications.length === 0 ? (
          <div className="p-12 text-center text-slate-400">
            <Bell className="w-8 h-8 mx-auto mb-2 text-slate-300" />
            <p className="text-sm font-semibold">No active notifications</p>
            <p className="text-xs mt-1">All pharmacy inventory and batch alerts are in normal state.</p>
          </div>
        ) : (
          notifications.map((n) => {
            const isUnread = !n.read;
            return (
              <div
                key={n.id}
                onClick={() => markAsRead(n.id)}
                className={`p-4.5 flex items-start gap-4 transition-colors cursor-pointer ${
                  isUnread ? 'bg-teal-50/30 hover:bg-teal-50/50' : 'hover:bg-slate-50/70'
                }`}
              >
                <div className="mt-0.5 shrink-0">
                  {n.type === 'EXPIRY_ALERT' && (
                    <div className="p-2 bg-rose-100 text-rose-700 rounded-xl">
                      <AlertCircle className="w-5 h-5" />
                    </div>
                  )}
                  {n.type === 'LOW_STOCK' && (
                    <div className="p-2 bg-amber-100 text-amber-700 rounded-xl">
                      <AlertTriangle className="w-5 h-5" />
                    </div>
                  )}
                  {n.type === 'OVERDUE_DEBT' && (
                    <div className="p-2 bg-purple-100 text-purple-700 rounded-xl">
                      <Info className="w-5 h-5" />
                    </div>
                  )}
                  {n.type === 'SYSTEM' && (
                    <div className="p-2 bg-teal-100 text-teal-700 rounded-xl">
                      <Bell className="w-5 h-5" />
                    </div>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className={`text-xs ${isUnread ? 'font-bold text-slate-900' : 'font-semibold text-slate-700'}`}>
                      {n.title}
                    </h4>
                    <span className="text-[11px] text-slate-400 shrink-0 font-mono">
                      {formatDateTime(n.createdAt)}
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 mt-1">{n.message}</p>

                  <div className="flex items-center gap-2 mt-2">
                    <Badge
                      variant={
                        n.type === 'EXPIRY_ALERT'
                          ? 'danger'
                          : n.type === 'LOW_STOCK'
                          ? 'warning'
                          : 'info'
                      }
                      size="sm"
                    >
                      {n.type.replace(/_/g, ' ')}
                    </Badge>
                    {isUnread && (
                      <span className="w-2 h-2 rounded-full bg-teal-600 inline-block" />
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
