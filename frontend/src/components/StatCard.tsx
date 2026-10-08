import React from 'react';
import { LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  color?: 'blue' | 'teal' | 'amber' | 'red' | 'purple' | 'green';
  subtitle?: string;
  prefix?: string;
  suffix?: string;
}

const colorMap = {
  blue:   { bg: 'bg-blue-50',    icon: 'bg-blue-100 text-blue-600',   text: 'text-blue-600' },
  teal:   { bg: 'bg-teal-50',    icon: 'bg-teal-100 text-teal-600',   text: 'text-teal-600' },
  amber:  { bg: 'bg-amber-50',   icon: 'bg-amber-100 text-amber-600', text: 'text-amber-600' },
  red:    { bg: 'bg-red-50',     icon: 'bg-red-100 text-red-600',     text: 'text-red-600' },
  purple: { bg: 'bg-purple-50',  icon: 'bg-purple-100 text-purple-600', text: 'text-purple-600' },
  green:  { bg: 'bg-emerald-50', icon: 'bg-emerald-100 text-emerald-600', text: 'text-emerald-600' },
};

export function StatCard({ title, value, icon: Icon, color = 'teal', subtitle, prefix = '', suffix = '' }: StatCardProps) {
  const c = colorMap[color];
  return (
    <div className={`card ${c.bg} border-0`}>
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-sm font-medium text-gray-500">{title}</p>
          <p className={`text-3xl font-bold mt-1 ${c.text}`}>
            {prefix}{typeof value === 'number' ? value.toLocaleString('en-IN') : value}{suffix}
          </p>
          {subtitle && <p className="text-xs text-gray-400 mt-1">{subtitle}</p>}
        </div>
        <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${c.icon}`}>
          <Icon className="w-6 h-6" />
        </div>
      </div>
    </div>
  );
}

export function LoadingSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="animate-pulse space-y-3">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-4 bg-gray-200 rounded w-full" style={{ width: `${70 + (i % 3) * 10}%` }} />
      ))}
    </div>
  );
}
