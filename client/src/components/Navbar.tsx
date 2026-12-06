import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.js';
import { formatBloodGroup } from '../types/index.js';
import {
  Heart,
  LogOut,
  Menu,
  X,
  LayoutDashboard,
  User as UserIcon,
  Droplet,
} from 'lucide-react';
import Logo from './Logo.js';

export const Navbar: React.FC = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const dashboardPath = user?.is_superuser
    ? '/superuser/dashboard'
    : user?.role === 'DOCTOR'
    ? '/doctor/dashboard'
    : user?.role === 'HOSPITAL' || user?.role === 'ADMIN'
    ? '/hospital/dashboard'
    : '/patient/dashboard';

  const roleLabel = user?.is_superuser
    ? 'Super User'
    : user?.role === 'DOCTOR'
    ? 'Doctor'
    : user?.role === 'HOSPITAL'
    ? 'Hospital'
    : user?.role === 'ADMIN'
    ? 'Admin'
    : 'Patient';

  return (
    <nav className="bg-white/85 backdrop-blur-md border-b border-sky-100/80 sticky top-0 z-50 transition-calm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo & Brand */}
          <Link
            to={isAuthenticated ? dashboardPath : '/login'}
            className="flex items-center group transition-transform duration-200 hover:scale-[1.02]"
          >
            <Logo size={36} />
          </Link>

          {/* Desktop Right Nav */}
          <div className="hidden md:flex md:items-center md:gap-3">
            {isAuthenticated && user ? (
              <div className="flex items-center gap-3">
                <Link
                  to={dashboardPath}
                  className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-ink-600 hover:text-sky-600 hover:bg-sky-50 rounded-btn transition-calm"
                >
                  <LayoutDashboard className="w-4 h-4" />
                  <span>
                    {user.is_superuser
                      ? 'Super User Console'
                      : user.role === 'DOCTOR'
                      ? 'Doctor Portal'
                      : user.role === 'HOSPITAL' || user.role === 'ADMIN'
                      ? 'Hospital Portal'
                      : 'Dashboard'}
                  </span>
                </Link>

                <div className="h-4 w-px bg-sky-100" />

                {/* User Info Capsule */}
                <div className="flex items-center gap-2.5 bg-sky-50/80 border border-sky-100 px-3 py-1.5 rounded-full">
                  {(user.blood_group || user.profile?.blood_group) && (
                    <span className="flex items-center gap-1 text-[11px] font-semibold text-sky-700 bg-white px-2 py-0.5 rounded-full shadow-xs">
                      <Heart className="w-3 h-3 fill-sky-500 text-sky-500" />
                      {formatBloodGroup(user.blood_group || user.profile?.blood_group)}
                    </span>
                  )}

                  <span className="text-xs font-medium text-ink-900">
                    {user.name}
                  </span>

                  <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-mint-100 text-river-700">
                    {roleLabel}
                  </span>
                </div>

                {/* Logout Button */}
                <button
                  onClick={handleLogout}
                  title="Logout"
                  className="flex items-center gap-1 text-xs font-medium text-ink-600 hover:text-danger hover:bg-mist-100 px-2.5 py-1.5 rounded-btn transition-calm cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Logout</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="text-xs font-medium text-ink-600 hover:text-sky-600 px-3 py-2 rounded-btn transition-calm"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center justify-center px-4 py-2 text-xs font-semibold rounded-btn text-white bg-sky-500 hover:bg-sky-600 shadow-soft hover-lift transition-calm"
                >
                  Create Account
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Menu Button */}
          <div className="flex items-center md:hidden">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-btn text-ink-600 hover:bg-sky-50 transition-calm"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-sky-100 bg-white px-4 py-3 space-y-2">
          {isAuthenticated && user ? (
            <div className="space-y-2">
              <div className="p-3 bg-sky-50/70 rounded-card flex items-center justify-between">
                <div>
                  <div className="font-medium text-xs text-ink-900">{user.name}</div>
                  <div className="text-[11px] text-ink-600">{user.email}</div>
                </div>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white text-sky-700">
                  Patient
                </span>
              </div>

              <Link
                to="/patient/dashboard"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 p-2 text-xs font-medium text-ink-700 hover:bg-sky-50 rounded-btn"
              >
                <LayoutDashboard className="w-4 h-4 text-sky-500" />
                <span>Dashboard</span>
              </Link>

              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  handleLogout();
                }}
                className="w-full flex items-center gap-2 p-2 text-xs font-medium text-danger hover:bg-rose-50 rounded-btn text-left"
              >
                <LogOut className="w-4 h-4" />
                <span>Logout</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2 pt-1">
              <Link
                to="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 text-center text-xs font-medium text-ink-700 bg-mist-100 rounded-btn"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 text-center text-xs font-semibold text-white bg-sky-500 rounded-btn"
              >
                Create Account
              </Link>
            </div>
          )}
        </div>
      )}
    </nav>
  );
};

export default Navbar;
