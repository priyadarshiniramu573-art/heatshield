import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../lib/api';
import { Worker } from '../types';
import { StatusBadge } from '../components/Badges';
import {
  Users, UserPlus, Search, Trash2, ExternalLink, ShieldCheck,
  CreditCard, MapPin, Briefcase, Phone, Loader2, CheckCircle2,
  AlertCircle, Sparkles, X, RefreshCw
} from 'lucide-react';

const occupations = [
  { id: 'construction_worker', label: 'Construction Worker', icon: '🏗️', defaultIncome: 650 },
  { id: 'street_vendor', label: 'Street Vendor', icon: '🛒', defaultIncome: 500 },
  { id: 'delivery_rider', label: 'Delivery Rider', icon: '🛵', defaultIncome: 600 },
  { id: 'fisherfolk', label: 'Fisherfolk', icon: '🐟', defaultIncome: 750 },
  { id: 'auto_rickshaw_driver', label: 'Auto-Rickshaw Driver', icon: '🛺', defaultIncome: 550 },
  { id: 'daily_wage_farmer', label: 'Daily-Wage Farmer', icon: '🌾', defaultIncome: 480 },
  { id: 'domestic_worker', label: 'Domestic Worker', icon: '🧹', defaultIncome: 420 },
  { id: 'brick_kiln_worker', label: 'Brick Kiln Worker', icon: '🧱', defaultIncome: 600 },
];

const cities = [
  'Chennai', 'Madurai', 'Coimbatore', 'Trichy',
  'Salem', 'Thanjavur', 'Tirunelveli', 'Vellore'
];

export default function WorkersDirectory() {
  const navigate = useNavigate();
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCity, setSelectedCity] = useState<string>('all');
  const [selectedOccupation, setSelectedOccupation] = useState<string>('all');

  // Modal State
  const [showAddModal, setShowAddModal] = useState(false);
  const [addingWorker, setAddingWorker] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState<string | null>(null);
  const [notification, setNotification] = useState<string | null>(null);

  // Form State
  const [form, setForm] = useState({
    name: '',
    phone: '',
    occupation: 'construction_worker',
    location: 'Madurai',
    daily_income: '650',
    upi_id: '',
    aadhaar_last4: '',
    document_type: 'e-shram',
  });

  const fetchWorkers = async () => {
    try {
      const res = await API.get('/workers');
      setWorkers(res.data);
    } catch (err) {
      console.error('Error fetching workers directory:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWorkers();
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    if (name === 'occupation') {
      const occ = occupations.find((o) => o.id === value);
      setForm((prev) => ({
        ...prev,
        occupation: value,
        daily_income: occ ? String(occ.defaultIncome) : prev.daily_income,
      }));
    } else {
      setForm((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleQuickFill = (sample: 'delivery' | 'fisher' | 'vendor') => {
    if (sample === 'delivery') {
      setForm({
        name: 'Mani Arumugam',
        phone: '9840881234',
        occupation: 'delivery_rider',
        location: 'Coimbatore',
        daily_income: '600',
        upi_id: 'mani.arumugam@oksbi',
        aadhaar_last4: '7721',
        document_type: 'e-shram',
      });
    } else if (sample === 'fisher') {
      setForm({
        name: 'Deepa Murugan',
        phone: '9840554321',
        occupation: 'fisherfolk',
        location: 'Chennai',
        daily_income: '750',
        upi_id: 'deepa.murugan@upi',
        aadhaar_last4: '9902',
        document_type: 'e-shram',
      });
    } else {
      setForm({
        name: 'Ravi Shanmugam',
        phone: '9840112233',
        occupation: 'street_vendor',
        location: 'Madurai',
        daily_income: '500',
        upi_id: 'ravi.veg@upi',
        aadhaar_last4: '5543',
        document_type: 'aadhaar',
      });
    }
  };

  const handleAddWorkerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddingWorker(true);
    try {
      const payload = {
        name: form.name.trim(),
        phone: form.phone.trim() || `9840${Math.floor(100000 + Math.random() * 900000)}`,
        occupation: form.occupation,
        location: form.location,
        daily_income: parseFloat(form.daily_income) || 600,
        upi_id: form.upi_id.trim() || `${form.name.toLowerCase().split(' ')[0]}@upi`,
        aadhaar_last4: form.aadhaar_last4.trim() || String(Math.floor(1000 + Math.random() * 9000)),
        document_type: form.document_type,
      };

      const res = await API.post('/workers/register', payload);
      setNotification(`Worker "${form.name}" enrolled successfully with ID ${res.data.worker_id}!`);
      setShowAddModal(false);
      setForm({
        name: '',
        phone: '',
        occupation: 'construction_worker',
        location: 'Madurai',
        daily_income: '650',
        upi_id: '',
        aadhaar_last4: '',
        document_type: 'e-shram',
      });
      await fetchWorkers();
      setTimeout(() => setNotification(null), 5000);
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Failed to add worker profile.');
    } finally {
      setAddingWorker(false);
    }
  };

  const handleDeleteWorker = async (id: string, name: string) => {
    if (!window.confirm(`Are you sure you want to remove worker "${name}" (${id})?`)) {
      return;
    }
    setDeleteLoading(id);
    try {
      await API.delete(`/workers/${id}`);
      setNotification(`Worker ${id} removed.`);
      await fetchWorkers();
      setTimeout(() => setNotification(null), 3000);
    } catch (err) {
      console.error('Delete error:', err);
    } finally {
      setDeleteLoading(null);
    }
  };

  const filteredWorkers = workers.filter((w) => {
    const matchesSearch =
      w.name.toLowerCase().includes(search.toLowerCase()) ||
      w.id.toLowerCase().includes(search.toLowerCase()) ||
      w.location.toLowerCase().includes(search.toLowerCase()) ||
      w.occupation.toLowerCase().includes(search.toLowerCase());
    const matchesCity = selectedCity === 'all' || w.location === selectedCity;
    const matchesOcc = selectedOccupation === 'all' || w.occupation === selectedOccupation;
    return matchesSearch && matchesCity && matchesOcc;
  });

  return (
    <div className="space-y-6 font-sans">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Users className="w-6 h-6 text-teal-600" />
            Protected Workers Directory ({workers.length})
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            Manage enrolled informal workers, verify daily guaranteed income, and register new participants
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => { setLoading(true); fetchWorkers(); }}
            className="btn-outline text-xs py-2 px-3 flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>

          <button
            onClick={() => setShowAddModal(true)}
            className="btn-primary text-xs py-2 px-4 flex items-center gap-1.5 shadow-md"
          >
            <UserPlus className="w-4 h-4" />
            + Enroll New Person / Worker
          </button>
        </div>
      </div>

      {/* Success Notification Alert */}
      {notification && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-300 rounded-xl flex items-center justify-between text-xs text-emerald-800 animate-fade-in shadow-sm">
          <span className="flex items-center gap-2 font-semibold">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            {notification}
          </span>
          <button onClick={() => setNotification(null)} className="text-emerald-700 hover:text-emerald-900">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Filters and Search Bar */}
      <div className="card space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by worker name, ID, phone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs border border-gray-200 rounded-lg focus:ring-2 focus:ring-teal-500 focus:outline-none"
            />
          </div>

          <div>
            <select
              value={selectedCity}
              onChange={(e) => setSelectedCity(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-gray-200 rounded-lg focus:ring-2 focus:ring-teal-500 focus:outline-none bg-white font-medium"
            >
              <option value="all">All Tamil Nadu Districts</option>
              {cities.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div>
            <select
              value={selectedOccupation}
              onChange={(e) => setSelectedOccupation(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-gray-200 rounded-lg focus:ring-2 focus:ring-teal-500 focus:outline-none bg-white font-medium"
            >
              <option value="all">All Informal Trades</option>
              {occupations.map((o) => (
                <option key={o.id} value={o.id}>{o.icon} {o.label}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Workers Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50 text-gray-500 uppercase tracking-wider border-b">
              <tr>
                <th className="py-3 px-3">Worker ID</th>
                <th className="py-3 px-3">Full Name & Phone</th>
                <th className="py-3 px-3">Informal Trade</th>
                <th className="py-3 px-3">District</th>
                <th className="py-3 px-3">Guaranteed Wage (₹/day)</th>
                <th className="py-3 px-3">UPI ID</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredWorkers.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-gray-400">
                    No workers matching current search criteria.
                  </td>
                </tr>
              ) : (
                filteredWorkers.map((w) => (
                  <tr key={w.id} className="hover:bg-gray-50/80 transition-colors">
                    <td className="py-3 px-3 font-mono font-bold text-gray-900">{w.id}</td>
                    <td className="py-3 px-3">
                      <div className="font-bold text-gray-900">{w.name}</div>
                      <div className="text-[10px] text-gray-400 font-mono">{w.phone}</div>
                    </td>
                    <td className="py-3 px-3">
                      <span className="capitalize font-medium text-gray-800">
                        {w.occupation.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-semibold text-gray-900">{w.location}</td>
                    <td className="py-3 px-3">
                      <span className="font-extrabold text-teal-700 text-sm">
                        ₹{w.daily_income.toLocaleString('en-IN')}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-mono text-gray-500 text-[11px]">{w.upi_id}</td>
                    <td className="py-3 px-3">
                      <StatusBadge status={w.verification_status} />
                    </td>
                    <td className="py-3 px-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => navigate(`/worker/${w.id}`)}
                          className="text-xs text-teal-600 hover:text-teal-800 font-semibold flex items-center gap-1"
                          title="Open Personal Dashboard"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          Portal
                        </button>

                        <button
                          onClick={() => handleDeleteWorker(w.id, w.name)}
                          disabled={deleteLoading === w.id}
                          className="p-1 text-red-500 hover:text-red-700 hover:bg-red-50 rounded"
                          title="Remove Worker"
                        >
                          {deleteLoading === w.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ======================================================== */}
      {/* MODAL: + ENROLL NEW WORKER / PERSON */}
      {/* ======================================================== */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="font-bold text-gray-900 text-base flex items-center gap-2">
                  <UserPlus className="w-5 h-5 text-teal-600" />
                  Enroll New Person / Informal Worker
                </h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  The newly added person will immediately participate in parametric climate simulations and direct UPI payouts.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="text-gray-400 hover:text-gray-700 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Quick Fill Buttons for Fast Testing */}
            <div className="p-3 bg-teal-50/70 border border-teal-200 rounded-xl space-y-2">
              <div className="text-[11px] font-bold text-teal-900 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-teal-600" />
                Quick-Fill Test Person:
              </div>
              <div className="flex flex-wrap gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => handleQuickFill('delivery')}
                  className="px-2.5 py-1 bg-white hover:bg-teal-100 border border-teal-300 rounded text-teal-800 font-medium"
                >
                  🛵 Mani Arumugam (Delivery, Coimbatore)
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickFill('fisher')}
                  className="px-2.5 py-1 bg-white hover:bg-teal-100 border border-teal-300 rounded text-teal-800 font-medium"
                >
                  🐟 Deepa Murugan (Fisherfolk, Chennai)
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickFill('vendor')}
                  className="px-2.5 py-1 bg-white hover:bg-teal-100 border border-teal-300 rounded text-teal-800 font-medium"
                >
                  🛒 Ravi Shanmugam (Vendor, Madurai)
                </button>
              </div>
            </div>

            <form onSubmit={handleAddWorkerSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    name="name"
                    placeholder="e.g. Ramesh Palanisamy"
                    value={form.name}
                    onChange={handleChange}
                    className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Mobile Phone *
                  </label>
                  <input
                    type="tel"
                    required
                    name="phone"
                    placeholder="e.g. 9840123456"
                    value={form.phone}
                    onChange={handleChange}
                    className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Informal Trade / Occupation *
                  </label>
                  <select
                    name="occupation"
                    value={form.occupation}
                    onChange={handleChange}
                    className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:outline-none bg-white font-medium"
                  >
                    {occupations.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.icon} {o.label} (Base ₹{o.defaultIncome})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    District / Town (Tamil Nadu) *
                  </label>
                  <select
                    name="location"
                    value={form.location}
                    onChange={handleChange}
                    className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:outline-none bg-white font-medium"
                  >
                    {cities.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Daily Wage Guaranteed (₹) *
                  </label>
                  <input
                    type="number"
                    required
                    name="daily_income"
                    value={form.daily_income}
                    onChange={handleChange}
                    className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:outline-none font-bold text-teal-800"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    UPI ID for Instant Payouts *
                  </label>
                  <input
                    type="text"
                    required
                    name="upi_id"
                    placeholder="e.g. name@oksbi"
                    value={form.upi_id}
                    onChange={handleChange}
                    className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:outline-none font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Document Type
                  </label>
                  <select
                    name="document_type"
                    value={form.document_type}
                    onChange={handleChange}
                    className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg bg-white"
                  >
                    <option value="e-shram">e-Shram Universal Card</option>
                    <option value="aadhaar">Aadhaar Identity Card</option>
                    <option value="mgnrega">MGNREGA Rural Job Card</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Masked Aadhaar (Last 4 Digits)
                  </label>
                  <input
                    type="text"
                    maxLength={4}
                    name="aadhaar_last4"
                    placeholder="e.g. 8841"
                    value={form.aadhaar_last4}
                    onChange={handleChange}
                    className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg font-mono"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="btn-outline text-xs py-2 px-4"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addingWorker}
                  className="btn-primary text-xs py-2 px-5 flex items-center gap-1.5"
                >
                  {addingWorker ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" /> Enrolling...
                    </>
                  ) : (
                    'Enroll & Activate Protection'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
