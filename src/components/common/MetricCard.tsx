import React from 'react';
import { LucideIcon } from 'lucide-react';

interface MetricCardProps {
  id?: string;
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  variant?: 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'purple' | 'amber' | 'rose' | 'neutral';
  trend?: {
    value: string;
    isPositive: boolean;
  };
  onClick?: () => void;
}

export const MetricCard: React.FC<MetricCardProps> = ({
  id,
  title,
  value,
  subtitle,
  icon: Icon,
  variant = 'primary',
  trend,
  onClick,
}) => {
  const colorStyles = {
    primary: {
      card: 'border-emerald-200/80 hover:border-emerald-400 bg-linear-to-br from-white via-white to-emerald-50/30',
      iconBox: 'bg-emerald-600 text-white shadow-emerald-200 shadow-sm',
      title: 'text-slate-500',
      badge: 'bg-emerald-100 text-emerald-800 border border-emerald-200',
    },
    success: {
      card: 'border-teal-200/80 hover:border-teal-400 bg-linear-to-br from-white via-white to-teal-50/30',
      iconBox: 'bg-teal-600 text-white shadow-teal-200 shadow-sm',
      title: 'text-slate-500',
      badge: 'bg-teal-100 text-teal-800 border border-teal-200',
    },
    info: {
      card: 'border-sky-200/80 hover:border-sky-400 bg-linear-to-br from-white via-white to-sky-50/30',
      iconBox: 'bg-sky-600 text-white shadow-sky-200 shadow-sm',
      title: 'text-slate-500',
      badge: 'bg-sky-100 text-sky-800 border border-sky-200',
    },
    purple: {
      card: 'border-indigo-200/80 hover:border-indigo-400 bg-linear-to-br from-white via-white to-indigo-50/30',
      iconBox: 'bg-indigo-600 text-white shadow-indigo-200 shadow-sm',
      title: 'text-slate-500',
      badge: 'bg-indigo-100 text-indigo-800 border border-indigo-200',
    },
    warning: {
      card: 'border-amber-200/80 hover:border-amber-400 bg-linear-to-br from-white via-white to-amber-50/30',
      iconBox: 'bg-amber-500 text-white shadow-amber-200 shadow-sm',
      title: 'text-slate-500',
      badge: 'bg-amber-100 text-amber-800 border border-amber-200',
    },
    amber: {
      card: 'border-amber-200/80 hover:border-amber-400 bg-linear-to-br from-white via-white to-amber-50/30',
      iconBox: 'bg-amber-500 text-white shadow-amber-200 shadow-sm',
      title: 'text-slate-500',
      badge: 'bg-amber-100 text-amber-800 border border-amber-200',
    },
    danger: {
      card: 'border-rose-200/80 hover:border-rose-400 bg-linear-to-br from-white via-white to-rose-50/30',
      iconBox: 'bg-rose-600 text-white shadow-rose-200 shadow-sm',
      title: 'text-slate-500',
      badge: 'bg-rose-100 text-rose-800 border border-rose-200',
    },
    rose: {
      card: 'border-rose-200/80 hover:border-rose-400 bg-linear-to-br from-white via-white to-rose-50/30',
      iconBox: 'bg-rose-600 text-white shadow-rose-200 shadow-sm',
      title: 'text-slate-500',
      badge: 'bg-rose-100 text-rose-800 border border-rose-200',
    },
    neutral: {
      card: 'border-slate-200 hover:border-slate-300 bg-white',
      iconBox: 'bg-slate-700 text-white shadow-slate-200 shadow-sm',
      title: 'text-slate-500',
      badge: 'bg-slate-100 text-slate-700 border border-slate-200',
    },
  };

  const style = colorStyles[variant] || colorStyles.primary;

  return (
    <div
      id={id}
      onClick={onClick}
      className={`rounded-2xl border p-4.5 shadow-xs transition-all relative overflow-hidden ${style.card} ${
        onClick ? 'cursor-pointer hover:shadow-md hover:-translate-y-0.5' : ''
      }`}
    >
      <div className="flex items-start justify-between mb-3">
        <div className="space-y-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
            {title}
          </span>
          <div className="text-2xl font-extrabold text-slate-900 tracking-tight">
            {value}
          </div>
        </div>
        <div className={`p-2.5 rounded-xl flex items-center justify-center shrink-0 ${style.iconBox}`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>

      <div className="pt-2.5 border-t border-slate-100/90 flex items-center justify-between text-xs">
        {subtitle ? (
          <span className="text-slate-500 font-medium truncate">{subtitle}</span>
        ) : (
          <span className="text-slate-400 text-[11px]">Real-time metric</span>
        )}

        {trend ? (
          <span
            className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
              trend.isPositive
                ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                : 'bg-rose-100 text-rose-800 border border-rose-200'
            }`}
          >
            {trend.value}
          </span>
        ) : (
          <span className={`px-2 py-0.5 rounded-md text-[10px] font-semibold ${style.badge}`}>
            Active
          </span>
        )}
      </div>
    </div>
  );
};

