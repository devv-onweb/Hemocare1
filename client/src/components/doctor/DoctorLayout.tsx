import React, { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  CalendarCheck,
  MessageSquare,
  Users,
  UserCog,
  LogOut,
  Menu,
  X,
  Stethoscope,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import Logo from '../Logo.js';
import { useAuth } from '../../context/AuthContext.js';
import axiosClient from '../../api/axiosClient.js';

export const DoctorLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [doctorName, setDoctorName] = useState(user?.name || 'Doctor');
  const [specialty, setSpecialty] = useState('Specialist Physician');
  const [isAvailable, setIsAvailable] = useState(true);
  const [toggling, setToggling] = useState(false);

  useEffect(() => {
    const loadDoctorHeader = async () => {
      try {
        const res = await axiosClient.get<{
          success: boolean;
          doctor: { name: string; specialty: string; is_available: boolean };
        }>('/doctor/profile');
        if (res.data?.success && res.data.doctor) {
          setDoctorName(res.data.doctor.name);
          setSpecialty(res.data.doctor.specialty);
          setIsAvailable(res.data.doctor.is_available);
        }
      } catch {
        // fallback to user context
      }
    };
    loadDoctorHeader();
  }, []);

  const handleToggleAvailability = async () => {
    try {
      setToggling(true);
      const next = !isAvailable;
      const res = await axiosClient.patch<{ success: boolean; doctor: { is_available: boolean } }>('/doctor/profile', {
        is_available: next,
      });
      if (res.data?.success) {
        setIsAvailable(res.data.doctor.is_available);
        toast.success(`Status set to ${res.data.doctor.is_available ? 'Available' : 'Unavailable'}`);
      }
    } catch {
      toast.error('Could not update availability.');
    } finally {
      setToggling(false);
    }
  };

  const navItems = [
    { label: 'Appointments', path: '/doctor/dashboard', icon: CalendarCheck },
    { label: 'Patient Chats', path: '/doctor/chats', icon: MessageSquare },
    { label: 'Patients', path: '/doctor/patients', icon: Users },
    { label: 'Profile & Settings', path: '/doctor/profile', icon: UserCog },
  ];

  return (
    <div className="min-h-[calc(100vh-4rem)] flex flex-col md:flex-row bg-gradient-to-b from-sky-50/40 via-mist-50 to-white text-ink-900">
      {/* Mobile Top Bar */}
      <div className="md:hidden flex items-center justify-between px-4 py-3 bg-white border-b border-sky-100">
        <Logo size={32} />
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={toggling}
            onClick={handleToggleAvailability}
            className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border cursor-pointer ${
              isAvailable
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-rose-50 text-rose-700 border-rose-200'
            }`}
          >
            {isAvailable ? 'Available' : 'Unavailable'}
          </button>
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

      {/* Doctor Sidebar */}
      <aside
        className={`${
          mobileOpen ? 'block' : 'hidden'
        } md:flex md:flex-col md:w-64 bg-white border-r border-sky-100 shrink-0 justify-between p-4 space-y-6`}
      >
        <div className="space-y-5">
          {/* Doctor Identity Card */}
          <div className="p-3.5 rounded-2xl bg-gradient-to-br from-sky-50 to-mint-50 border border-sky-100 space-y-2.5">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-sky-500 text-white flex items-center justify-center shrink-0">
                <Stethoscope className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-ink-900 truncate">{doctorName}</p>
                <p className="text-[11px] text-river-700 truncate">{specialty}</p>
              </div>
            </div>

            <button
              type="button"
              disabled={toggling}
              onClick={handleToggleAvailability}
              className={`w-full py-1.5 px-3 rounded-xl text-xs font-semibold border flex items-center justify-center gap-1.5 transition-calm cursor-pointer ${
                isAvailable
                  ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200'
                  : 'bg-rose-50 hover:bg-rose-100 text-rose-700 border-rose-200'
              }`}
            >
              {isAvailable ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
              <span>{isAvailable ? 'Available for Consults' : 'Currently Unavailable'}</span>
            </button>
          </div>

          {/* Nav Links */}
          <nav aria-label="Doctor portal navigation" className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-medium transition-calm ${
                      isActive
                        ? 'bg-sky-500 text-white shadow-soft font-semibold'
                        : 'text-ink-600 hover:bg-sky-50 hover:text-river-700'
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

        <div className="pt-4 border-t border-sky-100">
          <button
            type="button"
            onClick={() => {
              logout();
              navigate('/login');
            }}
            className="w-full flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-medium text-rose-600 hover:bg-rose-50 transition-calm cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto">
        <Outlet />
      </main>
    </div>
  );
};

export default DoctorLayout;
