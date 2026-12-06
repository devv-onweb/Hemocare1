import React, { useEffect, useState } from 'react';
import {
  Droplet,
  Plus,
  RefreshCw,
  PackagePlus,
  Clock,
  ShieldCheck,
} from 'lucide-react';
import toast from 'react-hot-toast';
import axiosClient from '../../api/axiosClient.js';
import { formatBloodGroup } from '../../types/index.js';

interface InventoryItem {
  blood_group: string;
  units_available: number;
  critical_threshold: number;
  status: string;
}

interface FefoUnitItem {
  id: string;
  unit_code: string;
  blood_group: string;
  collected_date: string;
  expiry_date: string;
  days_left: number;
  storage_location: string;
  status: string;
}

const BLOOD_GROUPS = ['A_POS', 'A_NEG', 'B_POS', 'B_NEG', 'AB_POS', 'AB_NEG', 'O_POS', 'O_NEG'];

const addDaysIso = (baseIso: string, days: number) => {
  const d = new Date(baseIso);
  if (Number.isNaN(d.getTime())) return '';
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
};

export const HospitalInventory: React.FC = () => {
  const todayIso = new Date().toISOString().split('T')[0];

  const [hospitalName, setHospitalName] = useState('Hospital Blood Bank');
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [fefoUnits, setFefoUnits] = useState<FefoUnitItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);

  // Add Stock Form
  const [bloodGroup, setBloodGroup] = useState('O_POS');
  const [units, setUnits] = useState('2');
  const [collectedDate, setCollectedDate] = useState(todayIso);
  const [expiryDate, setExpiryDate] = useState(() => addDaysIso(todayIso, 42));
  const [storageLocation, setStorageLocation] = useState('');

  const loadInventory = async () => {
    try {
      setLoading(true);
      const res = await axiosClient.get<{
        success: boolean;
        hospital_name: string;
        inventory: InventoryItem[];
        fefo_units: FefoUnitItem[];
      }>('/hospital/inventory');
      if (res.data?.success) {
        setHospitalName(res.data.hospital_name);
        setInventory(res.data.inventory || []);
        setFefoUnits(res.data.fefo_units || []);
        if (!storageLocation) {
          setStorageLocation(`${res.data.hospital_name} Cold Bay A1`);
        }
      }
    } catch {
      toast.error('Failed to load blood inventory.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInventory();
  }, []);

  const handleAddUnits = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setAdding(true);
      const res = await axiosClient.post<{ success: boolean; message: string }>('/hospital/inventory', {
        blood_group: bloodGroup,
        units: Number(units) || 1,
        collected_date: collectedDate,
        expiry_date: expiryDate,
        storage_location: storageLocation.trim() || undefined,
      });
      if (res.data?.success) {
        toast.success(res.data.message);
        await loadInventory();
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Could not add blood inventory.');
    } finally {
      setAdding(false);
    }
  };

  const badgeTone = (status: string) => {
    const s = (status || '').toUpperCase();
    if (s === 'OUT_OF_STOCK' || s === 'CRITICAL') return 'bg-rose-50 text-rose-700 border-rose-200';
    if (s === 'LOW') return 'bg-amber-50 text-amber-700 border-amber-200';
    return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-heading font-bold text-ink-900 flex items-center gap-2">
            <Droplet className="w-6 h-6 text-rose-500" />
            <span>Blood Inventory & FEFO Cold Storage</span>
          </h1>
          <p className="text-xs text-ink-600 mt-1">
            Add traceable blood bags into cold storage and monitor First-Expiry-First-Out (FEFO) batch queues for {hospitalName}.
          </p>
        </div>

        <button
          type="button"
          onClick={loadInventory}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-btn bg-white border border-sky-200 text-xs font-medium text-ink-700 hover:bg-sky-50 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Stock</span>
        </button>
      </div>

      {/* Add Blood Inventory Form */}
      <form onSubmit={handleAddUnits} className="calm-card p-5 border border-rose-100 space-y-4 text-xs">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-heading font-semibold text-ink-900 flex items-center gap-2">
            <PackagePlus className="w-4 h-4 text-rose-500" />
            <span>Add Blood Inventory Units</span>
          </h2>
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-sky-50 text-river-700 border border-sky-200 text-[10px] font-semibold">
            <ShieldCheck className="w-3 h-3" />
            <span>Auto-Syncs FEFO Units</span>
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div>
            <label htmlFor="inv-bg" className="block text-ink-700 font-medium mb-1">
              Blood Group *
            </label>
            <select
              id="inv-bg"
              value={bloodGroup}
              onChange={(e) => setBloodGroup(e.target.value)}
              className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs font-semibold text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
            >
              {BLOOD_GROUPS.map((bg) => (
                <option key={bg} value={bg}>
                  {formatBloodGroup(bg)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="inv-units" className="block text-ink-700 font-medium mb-1">
              Units to Add (1–50) *
            </label>
            <input
              id="inv-units"
              type="number"
              min="1"
              max="50"
              required
              value={units}
              onChange={(e) => setUnits(e.target.value)}
              className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
            />
          </div>

          <div>
            <label htmlFor="inv-collected" className="block text-ink-700 font-medium mb-1">
              Collection Date
            </label>
            <input
              id="inv-collected"
              type="date"
              value={collectedDate}
              onChange={(e) => {
                setCollectedDate(e.target.value);
                const nextExp = addDaysIso(e.target.value, 42);
                if (nextExp) setExpiryDate(nextExp);
              }}
              className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
            />
          </div>

          <div>
            <label htmlFor="inv-expiry" className="block text-ink-700 font-medium mb-1">
              Expiry Date (+42d)
            </label>
            <input
              id="inv-expiry"
              type="date"
              required
              value={expiryDate}
              onChange={(e) => setExpiryDate(e.target.value)}
              className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
            />
          </div>

          <div>
            <label htmlFor="inv-bay" className="block text-ink-700 font-medium mb-1">
              Storage Bay / Location
            </label>
            <input
              id="inv-bay"
              type="text"
              placeholder="e.g. Cold Unit Bay A1"
              value={storageLocation}
              onChange={(e) => setStorageLocation(e.target.value)}
              className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={adding}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-btn bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs shadow-soft cursor-pointer disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            <span>{adding ? 'Adding Blood Units...' : 'Add Blood Units to Stock'}</span>
          </button>
        </div>
      </form>

      {/* Live 8 Blood Group Matrix */}
      <section className="calm-card p-5 space-y-3">
        <h2 className="text-sm font-heading font-semibold text-ink-900">
          Live Stock Matrix (8 Blood Groups)
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {inventory.map((item) => (
            <div
              key={item.blood_group}
              className="p-3.5 rounded-xl bg-mist-50 border border-sky-100 flex items-center justify-between"
            >
              <div>
                <div className="text-base font-bold text-ink-900">{formatBloodGroup(item.blood_group)}</div>
                <div className="text-xs text-ink-600">
                  <strong className="text-ink-900">{item.units_available}</strong> units
                </div>
              </div>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${badgeTone(item.status)}`}>
                {item.status}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Traceable FEFO Units Table */}
      <section className="calm-card p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-heading font-semibold text-ink-900 flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-sky-500" />
            <span>FEFO Dispatch Queue (Earliest Expiry First)</span>
          </h2>
          <span className="text-[11px] text-ink-500">Showing next {fefoUnits.length} available bags</span>
        </div>

        <div className="overflow-x-auto max-h-72">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="sticky top-0 bg-mist-50 border-b border-sky-100 text-ink-600">
              <tr>
                <th className="py-2 px-3 font-semibold">Bag Code</th>
                <th className="py-2 px-3 font-semibold">Blood Group</th>
                <th className="py-2 px-3 font-semibold">Collected</th>
                <th className="py-2 px-3 font-semibold">Expiry Date</th>
                <th className="py-2 px-3 font-semibold">Days Left</th>
                <th className="py-2 px-3 font-semibold">Storage Location</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {fefoUnits.map((u) => (
                <tr key={u.id} className="hover:bg-sky-50/40">
                  <td className="py-2 px-3 font-mono font-semibold text-ink-900">{u.unit_code}</td>
                  <td className="py-2 px-3 font-semibold">{formatBloodGroup(u.blood_group)}</td>
                  <td className="py-2 px-3 text-ink-600">{u.collected_date}</td>
                  <td className="py-2 px-3 text-ink-800 font-medium">{u.expiry_date}</td>
                  <td className="py-2 px-3">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                        u.days_left <= 7
                          ? 'bg-rose-50 text-rose-700 border-rose-200'
                          : u.days_left <= 14
                          ? 'bg-amber-50 text-amber-700 border-amber-200'
                          : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      }`}
                    >
                      {u.days_left}d
                    </span>
                  </td>
                  <td className="py-2 px-3 text-ink-600">{u.storage_location}</td>
                </tr>
              ))}
              {fefoUnits.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-ink-500">
                    No available blood bags in cold storage yet. Add units above.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};

export default HospitalInventory;
