import React from 'react';

export type BadgeVariant = 
  | 'success' 
  | 'warning' 
  | 'danger' 
  | 'info' 
  | 'neutral' 
  | 'purple'
  | 'emerald'
  | 'amber'
  | 'rose'
  | 'indigo'
  | 'cyan'
  | 'teal'
  | 'fuchsia'
  | 'orange'
  | 'violet'
  | 'sky'
  | 'blue';

interface BadgeProps {
  children: React.ReactNode;
  variant?: BadgeVariant;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  id?: string;
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'neutral',
  size = 'md',
  className = '',
  id,
}) => {
  const variantStyles: Record<BadgeVariant, string> = {
    success: 'bg-emerald-50 text-emerald-700 border border-emerald-200/80',
    emerald: 'bg-emerald-50 text-emerald-700 border border-emerald-200/80',
    warning: 'bg-amber-50 text-amber-700 border border-amber-200/80',
    amber: 'bg-amber-50 text-amber-700 border border-amber-200/80',
    danger: 'bg-red-50 text-red-700 border border-red-200/80',
    rose: 'bg-rose-50 text-rose-700 border border-rose-200/80',
    info: 'bg-sky-50 text-sky-700 border border-sky-200/80',
    sky: 'bg-sky-50 text-sky-700 border border-sky-200/80',
    blue: 'bg-blue-50 text-blue-700 border border-blue-200/80',
    purple: 'bg-purple-50 text-purple-700 border border-purple-200/80',
    violet: 'bg-violet-50 text-violet-700 border border-violet-200/80',
    indigo: 'bg-indigo-50 text-indigo-700 border border-indigo-200/80',
    cyan: 'bg-cyan-50 text-cyan-700 border border-cyan-200/80',
    teal: 'bg-teal-50 text-teal-700 border border-teal-200/80',
    fuchsia: 'bg-fuchsia-50 text-fuchsia-700 border border-fuchsia-200/80',
    orange: 'bg-orange-50 text-orange-700 border border-orange-200/80',
    neutral: 'bg-slate-100 text-slate-700 border border-slate-200/80',
  };

  const sizeStyles = {
    sm: 'px-2 py-0.5 text-[10px] font-bold',
    md: 'px-2.5 py-0.5 text-xs font-semibold',
    lg: 'px-3 py-1 text-sm font-semibold',
  };

  return (
    <span
      id={id}
      className={`inline-flex items-center gap-1 rounded-full whitespace-nowrap shadow-2xs ${variantStyles[variant]} ${sizeStyles[size]} ${className}`}
    >
      {children}
    </span>
  );
};

export const getCategoryBadgeVariant = (category?: string | null): BadgeVariant => {
  if (!category) return 'purple';
  const cat = String(category).toLowerCase();
  if (cat.includes('antibiotic')) return 'cyan';
  if (cat.includes('analgesic') || cat.includes('pain')) return 'violet';
  if (cat.includes('malaria')) return 'emerald';
  if (cat.includes('cardio') || cat.includes('heart') || cat.includes('blood')) return 'rose';
  if (cat.includes('diabet') || cat.includes('endo')) return 'amber';
  if (cat.includes('gastro') || cat.includes('digest')) return 'teal';
  if (cat.includes('vitamin') || cat.includes('supplement')) return 'orange';
  if (cat.includes('respirat') || cat.includes('cough') || cat.includes('cold')) return 'sky';
  if (cat.includes('derma') || cat.includes('skin')) return 'fuchsia';
  if (cat.includes('ophthalmic') || cat.includes('eye')) return 'indigo';
  return 'purple';
};

