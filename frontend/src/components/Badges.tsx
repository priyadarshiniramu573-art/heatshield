import React from 'react';

interface RiskBadgeProps {
  level: 'safe' | 'warning' | 'extreme';
  size?: 'sm' | 'md' | 'lg';
  animated?: boolean;
}

const labels = { safe: 'SAFE', warning: 'WARNING', extreme: 'EXTREME' };
const colors = {
  safe: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  warning: 'bg-amber-100 text-amber-700 border-amber-200',
  extreme: 'bg-red-100 text-red-700 border-red-200',
};
const dots = { safe: 'bg-emerald-500', warning: 'bg-amber-500', extreme: 'bg-red-500' };

export function RiskBadge({ level, size = 'sm', animated = false }: RiskBadgeProps) {
  const sizeClass = size === 'lg' ? 'px-4 py-2 text-sm' : size === 'md' ? 'px-3 py-1.5 text-xs' : 'px-2 py-1 text-xs';
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full font-semibold border ${colors[level]} ${sizeClass} ${animated && level === 'extreme' ? 'animate-pulse' : ''}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${dots[level]}`} />
      {labels[level]}
    </span>
  );
}

export function HazardBadge({ type }: { type: string }) {
  const map: Record<string, { label: string; cls: string }> = {
    extreme_heat: { label: '🌡️ Extreme Heat', cls: 'bg-orange-100 text-orange-700 border-orange-200' },
    heavy_rain:   { label: '🌧️ Heavy Rain',   cls: 'bg-blue-100 text-blue-700 border-blue-200' },
    cyclone:      { label: '🌀 Cyclone',       cls: 'bg-purple-100 text-purple-700 border-purple-200' },
  };
  const info = map[type] || { label: type, cls: 'bg-gray-100 text-gray-700 border-gray-200' };
  return (
    <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-semibold border ${info.cls}`}>
      {info.label}
    </span>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    approved: 'bg-emerald-100 text-emerald-700 border-emerald-200',
    pending:  'bg-amber-100 text-amber-700 border-amber-200',
    review:   'bg-blue-100 text-blue-700 border-blue-200',
    rejected: 'bg-red-100 text-red-700 border-red-200',
    completed:'bg-emerald-100 text-emerald-700 border-emerald-200',
    failed:   'bg-red-100 text-red-700 border-red-200',
    cancelled:'bg-gray-100 text-gray-500 border-gray-200',
    verified: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  };
  const cls = map[status] || 'bg-gray-100 text-gray-700 border-gray-200';
  return (
    <span className={`inline-flex px-2 py-1 rounded-full text-xs font-semibold border capitalize ${cls}`}>
      {status}
    </span>
  );
}
