import React, { useState, useEffect } from 'react';
import {
  HeartHandshake,
  MapPin,
  Calendar,
  Building,
  Phone,
  Search,
  Users,
  CheckCircle2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import axiosClient from '../../api/axiosClient.js';
import { useAuth } from '../../context/AuthContext.js';
import { Camp } from '../../types/index.js';

export const PatientCamps: React.FC = () => {
  const { user } = useAuth();
  const [camps, setCamps] = useState<Camp[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCity, setSelectedCity] = useState<string>('ALL');
  const [registeredCampMsg, setRegisteredCampMsg] = useState<string | null>(null);
  const [registeringCampId, setRegisteringCampId] = useState<string | null>(null);

  useEffect(() => {
    fetchCamps();
  }, []);

  const fetchCamps = async () => {
    try {
      setLoading(true);
      const res = await axiosClient.get<{ success: boolean; camps: Camp[] }>('/patient/camps');
      if (res.data?.success) {
        setCamps(res.data.camps || []);
      }
    } catch {
      // Fallback
    } finally {
      setLoading(false);
    }
  };

  const cities = ['ALL', ...Array.from(new Set(camps.map((c) => c.city)))];

  const filteredCamps = camps.filter((camp) => {
    const matchesSearch =
      camp.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      camp.address.toLowerCase().includes(searchQuery.toLowerCase()) ||
      camp.organizer.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCity = selectedCity === 'ALL' || camp.city.toLowerCase() === selectedCity.toLowerCase();
    return matchesSearch && matchesCity;
  });

  const handleRegisterCamp = async (camp: Camp) => {
    try {
      setRegisteringCampId(camp.id);
      const res = await axiosClient.post<{ success: boolean; message: string }>('/patient/donations', {
        blood_group: user?.blood_group || user?.profile?.blood_group || 'O_POS',
        donation_date: camp.date?.slice(0, 10),
        camp_id: camp.id,
      });
      if (res.data?.success) {
        setRegisteredCampMsg(res.data.message || `Registered to donate at ${camp.name}!`);
        toast.success(res.data.message || 'Registered for blood donation camp!');
      }
    } catch (err: any) {
      const msg = err?.response?.data?.message || 'Could not register for this camp.';
      toast.error(msg);
    } finally {
      setRegisteringCampId(null);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header Banner */}
      <div className="bg-white/80 backdrop-blur-md p-6 sm:p-8 rounded-3xl border border-sky-100 shadow-soft flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-100 text-river-700 text-xs font-medium">
            <HeartHandshake className="w-3.5 h-3.5 text-sky-500" />
            <span>Community Health Drives</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-heading font-bold text-ink-900">
            Blood Donation Camps
          </h1>
          <p className="text-xs text-ink-600 max-w-xl">
            Locate authorized voluntary blood donation drives in Pune and neighboring districts.
          </p>
        </div>

        <div className="px-4 py-2 bg-sky-50 rounded-2xl border border-sky-100 text-xs font-medium text-river-700">
          <span>{camps.length} Active Camps Listed</span>
        </div>
      </div>

      {registeredCampMsg && (
        <div role="status" aria-live="polite" className="p-4 rounded-2xl bg-mint-100/80 border border-mint-300 text-river-800 text-xs flex items-center gap-2 font-medium">
          <CheckCircle2 className="w-4 h-4 text-river-600 flex-shrink-0" />
          <span>{registeredCampMsg}</span>
        </div>
      )}

      {/* Filter & Search Bar */}
      <div className="flex flex-col md:flex-row gap-3 items-center justify-between bg-white p-3.5 rounded-2xl border border-sky-100 shadow-soft">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-ink-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search venue or organizer..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto pb-1 md:pb-0 scrollbar-none">
          {cities.map((city) => (
            <button
              key={city}
              onClick={() => setSelectedCity(city)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-calm ${
                selectedCity === city
                  ? 'bg-sky-500 text-white shadow-soft font-semibold'
                  : 'bg-mist-50 text-ink-600 hover:bg-sky-50 hover:text-river-700'
              }`}
            >
              {city}
            </button>
          ))}
        </div>
      </div>

      {/* Camps Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((n) => (
            <div key={n} className="calm-card p-6 animate-pulse space-y-3">
              <div className="h-4 bg-sky-100 rounded w-2/3"></div>
              <div className="h-3 bg-sky-50 rounded w-1/2"></div>
            </div>
          ))}
        </div>
      ) : filteredCamps.length === 0 ? (
        <div className="calm-card p-12 text-center text-xs text-ink-500 space-y-2">
          <HeartHandshake className="w-10 h-10 text-sky-200 mx-auto" />
          <h3 className="font-semibold text-ink-800 text-sm">No Camps Found</h3>
          <p>Try selecting a different city or clearing search filter.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredCamps.map((camp) => (
            <div
              key={camp.id}
              className="calm-card p-5 flex flex-col justify-between space-y-4 hover-lift transition-calm"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-sky-100 text-river-700 mb-1.5">
                      {camp.city}
                    </span>
                    <h3 className="font-heading font-semibold text-sm text-ink-900 leading-tight">
                      {camp.name}
                    </h3>
                  </div>
                  <div className="w-8 h-8 rounded-xl bg-sky-50 text-river-600 flex items-center justify-center flex-shrink-0">
                    <HeartHandshake className="w-4 h-4" />
                  </div>
                </div>

                <div className="space-y-1.5 text-xs text-ink-600 pt-2 border-t border-sky-50">
                  <div className="flex items-start gap-2">
                    <MapPin className="w-3.5 h-3.5 text-sky-500 mt-0.5 flex-shrink-0" />
                    <span>{camp.address}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <Calendar className="w-3.5 h-3.5 text-sky-500 flex-shrink-0" />
                    <span className="font-medium text-ink-800">
                      {camp.date} • {camp.time}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <Building className="w-3.5 h-3.5 text-sky-400 flex-shrink-0" />
                    <span>Organizer: {camp.organizer}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 text-sky-400 flex-shrink-0" />
                    <span>Contact: {camp.contact}</span>
                  </div>
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  disabled={registeringCampId === camp.id}
                  onClick={() => handleRegisterCamp(camp)}
                  className="w-full flex items-center justify-center gap-1.5 py-2 rounded-btn bg-sky-500 hover:bg-sky-600 text-white font-medium text-xs shadow-soft hover-lift transition-calm cursor-pointer disabled:opacity-60"
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>{registeringCampId === camp.id ? 'Registering...' : 'Register to Donate'}</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default PatientCamps;
