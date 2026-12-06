import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  Building2,
  Users,
  Database,
  LogOut,
  Menu,
  X,
  Activity,
  PackagePlus,
  Droplet,
  Stethoscope,
  HeartHandshake,
} from 'lucide-react';
import Logo from '../Logo.js';
import { useAuth } from '../../context/AuthContext.js';

export const AdminLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { label: 'System Overview', path: '/admin/dashboard', icon: Activity },
    { label: 'Listed Hospitals', path: '/admin/hospitals', icon: Building2 },
    { label: 'Registered Users', path: '/admin/users', icon: Users },
    { label: 'Blood Inventory', path: '/admin/inventory', icon: PackagePlus },
    { label: 'Blood Requests', path: '/admin/requests', icon: Droplet },
    { label: 'Doctors Directory', path: '/admin/doctors', icon: Stethoscope },
    { label: 'Donors & Camps', path: '/admin/operations', icon: HeartHandshake },
    { label: 'Backend & Logs', path: '/admin/backend', icon: Database },
  ];

  return (
    <div className="min-h-[calc(100vh-4rem)] flex flex-col md:flex-row bg-gradient-to-b from-sky-50/40 via-mist-50 to-white text-ink-900">
      {/* Mobile Top Bar */}
      <div className="md:hidden flex items-center justify-between px-4 py-3 bg-white border-b border-sky-100">
        <Logo size={32} />
        <div className="flex items-center gap-2">
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-sky-50 text-river-700 border border-sky-200">
            Admin
          </span>
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle navigation"
            className="p-2 rounded-btn bg-sky-50 text-ink-700"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Unified Admin Sidebar */}
      <aside
        className={`${
          mobileOpen ? 'block' : 'hidden'
        } md:flex md:flex-col md:w-64 bg-white border-r border-sky-100 shrink-0 justify-between p-4 space-y-6`}
      >
        <div className="space-y-5">
          <div className="p-3.5 rounded-2xl bg-gradient-to-br from-sky-50 to-mint-100/40 border border-sky-100 space-y-2">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-full bg-river-700 text-white flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-ink-900 truncate">{user?.name || 'System Administrator'}</div>
                <div className="text-[11px] text-ink-600 truncate">{user?.email || 'admin@bloodbank.org'}</div>
              </div>
            </div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-white text-river-700 border border-sky-200">
              <span>System Admin Console</span>
            </div>
          </div>

          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 px-3 py-2.5 rounded-btn text-xs font-medium transition-calm ${
                      isActive
                        ? 'bg-sky-500 text-white shadow-soft'
                        : 'text-ink-700 hover:bg-sky-50 hover:text-river-700'
                    }`
                  }
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>

        <button
          type="button"
          onClick={() => {
            logout();
            navigate('/staff-login');
          }}
          className="flex items-center gap-2 px-3 py-2.5 rounded-btn text-xs font-medium text-ink-600 hover:text-danger hover:bg-rose-50 transition-calm cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </aside>

      {/* Main Viewport */}
      <div className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
        <Outlet />
      </div>
    </div>
  );
};

export default AdminLayout;
