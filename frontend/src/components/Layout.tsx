import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Users, Map, Zap, FileText, Shield, ChevronRight,
  Flame, Menu, X, ExternalLink, Database
} from 'lucide-react';

const navItems = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Admin Dashboard' },
  { to: '/workers',   icon: Users,           label: 'Workers Directory' },
  { to: '/datasets',  icon: Database,        label: 'Datasets & DB' },
  { to: '/map',       icon: Map,             label: 'Climate Risk Map' },
  { to: '/triggers',  icon: Zap,             label: 'Trigger Engine' },
  { to: '/claims',    icon: FileText,        label: 'Claims & Payouts' },
  { to: '/fraud',     icon: Shield,          label: 'Fraud Monitor' },
];

interface LayoutProps {
  children: React.ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const [collapsed, setCollapsed] = React.useState(false);
  const navigate = useNavigate();

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      {/* Sidebar */}
      <aside className={`flex flex-col bg-[#1e3a5f] text-white transition-all duration-300 ${collapsed ? 'w-16' : 'w-64'} flex-shrink-0`}>
        {/* Logo */}
        <div className="flex items-center gap-3 px-4 py-5 border-b border-blue-800">
          <div className="w-9 h-9 bg-teal-500 rounded-lg flex items-center justify-center flex-shrink-0">
            <Flame className="w-5 h-5 text-white" />
          </div>
          {!collapsed && (
            <div className="overflow-hidden">
              <div className="font-bold text-lg leading-tight">HeatShield</div>
              <div className="text-xs text-blue-300">Climate Protection</div>
            </div>
          )}
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="ml-auto text-blue-300 hover:text-white transition-colors flex-shrink-0"
          >
            {collapsed ? <Menu className="w-4 h-4" /> : <X className="w-4 h-4" />}
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 py-4 space-y-1 px-2 overflow-y-auto">
          {navItems.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${
                  isActive
                    ? 'bg-teal-600 text-white'
                    : 'text-blue-200 hover:bg-blue-800 hover:text-white'
                }`
              }
            >
              <Icon className="w-5 h-5 flex-shrink-0" />
              {!collapsed && <span className="truncate">{label}</span>}
            </NavLink>
          ))}
        </nav>

        {/* Bottom Navigation Links */}
        {!collapsed && (
          <div className="p-3 border-t border-blue-800 space-y-1.5 text-xs">
            <button
              onClick={() => navigate('/worker/HSW-00001')}
              className="w-full flex items-center gap-2 p-2 rounded-lg text-blue-200 hover:bg-blue-800 hover:text-white transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Demo Worker Portal
            </button>
            <button
              onClick={() => navigate('/register')}
              className="w-full flex items-center gap-2 p-2 rounded-lg text-blue-200 hover:bg-blue-800 hover:text-white transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Worker Registration (OCR)
            </button>
            <button
              onClick={() => navigate('/login')}
              className="w-full flex items-center gap-2 p-2 rounded-lg text-teal-300 hover:bg-blue-800 hover:text-white font-semibold transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Sign In / Switch Role
            </button>
          </div>
        )}
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top bar */}
        <header className="bg-white border-b border-gray-200 px-6 py-3.5 flex items-center justify-between flex-shrink-0">
          <div>
            <h1 className="font-bold text-gray-900 text-base">HeatShield Platform Command Center</h1>
            <p className="text-[11px] text-gray-500">Tamil Nadu State Disaster Management & Informal Labor Welfare</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2 text-xs bg-gray-50 px-2.5 py-1.5 rounded-lg border border-gray-200">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-gray-700 font-medium">Logged in: Thiru. S. Ramanathan, IAS</span>
            </div>
            <button
              onClick={() => navigate('/login')}
              className="text-xs text-gray-500 hover:text-gray-900 px-2.5 py-1 border rounded-lg hover:bg-gray-50 transition-colors"
            >
              Switch Account
            </button>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
