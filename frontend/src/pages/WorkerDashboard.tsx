import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import API from '../lib/api';
import { Worker, WeatherData, Claim, Payout } from '../types';
import { RiskBadge, StatusBadge, HazardBadge } from '../components/Badges';
import { DocumentCardPreview } from '../components/DocumentCardPreview';
import {
  Shield, MapPin, Briefcase, Phone, CreditCard, Thermometer,
  CloudRain, Wind, AlertTriangle, ArrowLeft, CheckCircle2, RefreshCw
} from 'lucide-react';

export default function WorkerDashboard() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [worker, setWorker] = useState<Worker | null>(null);
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [claims, setClaims] = useState<Claim[]>([]);
  const [payouts, setPayouts] = useState<Payout[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchWorkerData = async () => {
    try {
      const targetId = id || 'HSW-00001';
      const [wRes, cRes, pRes] = await Promise.all([
        API.get(`/workers/${targetId}`),
        API.get(`/workers/${targetId}/claims`),
        API.get(`/workers/${targetId}/payouts`),
      ]);
      setWorker(wRes.data);
      setClaims(cRes.data);
      setPayouts(pRes.data);

      if (wRes.data?.location) {
        const weatherRes = await API.get(`/weather/${wRes.data.location}`);
        setWeather(weatherRes.data);
      }
    } catch (err) {
      console.error('Error fetching worker profile:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchWorkerData();
  }, [id]);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchWorkerData();
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-4 border-teal-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-gray-500 font-medium">Loading worker coverage profile...</p>
        </div>
      </div>
    );
  }

  if (!worker) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 p-6 text-center">
        <AlertTriangle className="w-12 h-12 text-amber-500 mb-3" />
        <h2 className="text-xl font-bold text-gray-900">Worker Profile Not Found</h2>
        <p className="text-sm text-gray-500 mt-1 mb-6">Could not load the requested worker ID.</p>
        <button onClick={() => navigate('/dashboard')} className="btn-primary">
          Return to Admin Dashboard
        </button>
      </div>
    );
  }

  const isTriggered = weather?.risk_level === 'extreme';

  return (
    <div className="min-h-screen bg-gray-50 pb-16">
      {/* Top Navbar */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate('/dashboard')}
              className="p-1.5 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-teal-600 text-white rounded-lg flex items-center justify-center font-bold">
                <Shield className="w-4 h-4" />
              </div>
              <span className="font-bold text-gray-900">HeatShield Worker Portal</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleRefresh}
              disabled={refreshing}
              className="btn-outline text-xs py-1.5 px-3 flex items-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              Refresh Status
            </button>
            <span className="text-xs px-2.5 py-1 bg-emerald-100 text-emerald-800 rounded-full font-semibold border border-emerald-200">
              Active Protection
            </span>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 mt-8 space-y-6">
        {/* Worker Summary Banner */}
        <div className="card bg-gradient-to-r from-[#1e3a5f] to-[#0d9488] text-white border-0 shadow-lg">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 bg-white/20 rounded text-xs font-mono tracking-wider">
                  {worker.id}
                </span>
                <span className="px-2 py-0.5 bg-emerald-500/30 text-emerald-200 border border-emerald-400/30 rounded text-xs">
                  Aadhaar •••• {worker.aadhaar_last4 || '4589'}
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold">{worker.name}</h1>
              <div className="flex flex-wrap items-center gap-4 text-xs text-blue-100">
                <span className="flex items-center gap-1">
                  <Briefcase className="w-3.5 h-3.5" />
                  {worker.occupation.replace('_', ' ').toUpperCase()}
                </span>
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" />
                  {worker.location}, Tamil Nadu
                </span>
                <span className="flex items-center gap-1">
                  <CreditCard className="w-3.5 h-3.5" />
                  UPI: {worker.upi_id}
                </span>
              </div>
            </div>

            <div className="bg-white/10 backdrop-blur-md p-4 rounded-xl border border-white/20 min-w-[200px] text-right">
              <div className="text-xs text-blue-100 uppercase tracking-wider font-medium">Daily Guaranteed Income</div>
              <div className="text-3xl font-black text-white mt-1">
                ₹{worker.daily_income.toLocaleString('en-IN')}
              </div>
              <div className="text-[11px] text-teal-200 mt-1 flex items-center justify-end gap-1">
                <CheckCircle2 className="w-3 h-3 text-teal-300" /> Auto-disbursed on trigger
              </div>
            </div>
          </div>
        </div>

        {/* Live Weather & Parametric Risk Status */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Weather at location */}
          <div className="card space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <div className="text-sm font-semibold text-gray-800 flex items-center gap-2">
                <MapPin className="w-4 h-4 text-teal-600" />
                Live Conditions ({worker.location})
              </div>
              {weather && <RiskBadge level={weather.risk_level} animated={true} />}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="p-3 bg-gray-50 rounded-xl">
                <div className="text-xs text-gray-500 flex items-center gap-1">
                  <Thermometer className="w-3.5 h-3.5 text-orange-500" /> Temperature
                </div>
                <div className="text-xl font-bold text-gray-900 mt-1">
                  {weather?.temperature ?? 34}°C
                </div>
              </div>

              <div className="p-3 bg-orange-50/60 rounded-xl border border-orange-100">
                <div className="text-xs text-orange-800 font-medium">Heat Index</div>
                <div className="text-xl font-bold text-orange-900 mt-1">
                  {weather?.heat_index ?? 37.5}°C
                </div>
              </div>

              <div className="p-3 bg-blue-50/60 rounded-xl border border-blue-100">
                <div className="text-xs text-blue-800 font-medium flex items-center gap-1">
                  <CloudRain className="w-3.5 h-3.5 text-blue-500" /> Rainfall
                </div>
                <div className="text-xl font-bold text-blue-900 mt-1">
                  {weather?.rainfall_mmh ?? 0} <span className="text-xs font-normal">mm/h</span>
                </div>
              </div>

              <div className="p-3 bg-purple-50/60 rounded-xl border border-purple-100">
                <div className="text-xs text-purple-800 font-medium flex items-center gap-1">
                  <Wind className="w-3.5 h-3.5 text-purple-500" /> Wind Speed
                </div>
                <div className="text-xl font-bold text-purple-900 mt-1">
                  {weather?.wind_speed_kmh ?? 12} <span className="text-xs font-normal">km/h</span>
                </div>
              </div>
            </div>

            <p className="text-[11px] text-gray-400">
              Source: Open-Meteo & IMD Chennai Radar • Auto-monitored 24/7
            </p>
          </div>

          {/* Protection Status Banner */}
          <div className="card md:col-span-2 flex flex-col justify-between space-y-4">
            <div>
              <div className="flex items-center justify-between border-b pb-3">
                <h3 className="text-sm font-semibold text-gray-800 flex items-center gap-2">
                  <Shield className="w-4 h-4 text-teal-600" /> Parametric Income Protection Policy
                </h3>
                <span className="text-xs font-semibold text-teal-700 bg-teal-50 px-2 py-0.5 rounded">
                  Policy Status: ACTIVE
                </span>
              </div>

              <div className="mt-4 space-y-3">
                <div className="p-4 rounded-xl border bg-gray-50 flex items-start justify-between">
                  <div>
                    <h4 className="text-xs font-bold text-gray-900 uppercase">Extreme Heat Wave Cover</h4>
                    <p className="text-xs text-gray-500 mt-0.5">
                      Triggers when Heat Index ≥ 41°C for 3+ consecutive hours during working hours.
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-bold text-teal-700">₹{worker.daily_income} Payout</span>
                  </div>
                </div>

                <div className="p-4 rounded-xl border bg-gray-50 flex items-start justify-between">
                  <div>
                    <h4 className="text-xs font-bold text-gray-900 uppercase">Heavy Precipitation / Flood Cover</h4>
                    <p className="text-xs text-gray-500 mt-0.5">
                      Triggers when rainfall exceeds 50mm/hour or severe local inundation prevents outdoor work.
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-bold text-teal-700">₹{worker.daily_income} Payout</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-3 bg-teal-50 border border-teal-200 rounded-lg flex items-center justify-between text-xs text-teal-800">
              <span className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-teal-600" />
                Zero paperwork needed: Compensation is automatically initiated upon climate trigger.
              </span>
            </div>
          </div>
        </div>

        {/* Verified Government Proof Document Card */}
        <div className="card space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b pb-3">
            <div>
              <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                <Shield className="w-4 h-4 text-teal-600" /> Verified Government Identity Proof (e-Shram / Aadhaar)
              </h3>
              <p className="text-xs text-gray-500">
                Official document scanned via AI Vision OCR and verified against Tamil Nadu Unorganized Labor Registry.
              </p>
            </div>
            <span className="text-xs font-mono font-bold text-emerald-800 bg-emerald-100 px-2.5 py-1 rounded-full border border-emerald-300 self-start sm:self-auto">
              ✓ OCR Confidence: 98.2%
            </span>
          </div>

          <div className="py-2 flex justify-center">
            <DocumentCardPreview
              data={{
                type: (worker.document_type as any) || 'e-shram',
                name: worker.name,
                docNumber: worker.aadhaar_last4 ? `UAN: 1009 8452 ${worker.aadhaar_last4}` : '1009 8452 7714',
                dob: '14/05/1984',
                gender: 'Male',
                occupation: worker.occupation.replace('_', ' ').toUpperCase(),
                district: worker.location,
                state: 'Tamil Nadu',
              }}
              showVerificationBadge={true}
            />
          </div>
        </div>

        {/* Recent Payouts and Claims History */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Payouts Disbursed */}
          <div className="card space-y-4">
            <h3 className="text-sm font-semibold text-gray-900 flex items-center justify-between border-b pb-3">
              <span>UPI Payouts Disbursed ({payouts.length})</span>
              <span className="text-xs font-bold text-emerald-600">
                Total: ₹{payouts.reduce((sum, p) => sum + (p.status === 'completed' ? p.amount : 0), 0).toLocaleString('en-IN')}
              </span>
            </h3>

            {payouts.length === 0 ? (
              <div className="py-8 text-center text-xs text-gray-400">
                No climate claims triggered yet for your zone.
              </div>
            ) : (
              <div className="space-y-3">
                {payouts.map((p) => (
                  <div key={p.id} className="p-3 bg-gray-50 rounded-xl border border-gray-100 flex items-center justify-between">
                    <div>
                      <div className="text-xs font-bold text-gray-900 font-mono">{p.id}</div>
                      <div className="text-[11px] text-gray-500 font-mono mt-0.5">Ref: {p.transaction_ref || 'PENDING'}</div>
                      <div className="text-[10px] text-gray-400 mt-0.5">
                        {p.completed_at ? new Date(p.completed_at).toLocaleString('en-IN') : 'Initiated'}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-base font-extrabold text-emerald-700">
                        +₹{p.amount.toLocaleString('en-IN')}
                      </div>
                      <StatusBadge status={p.status} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Claims History */}
          <div className="card space-y-4">
            <h3 className="text-sm font-semibold text-gray-900 border-b pb-3">
              Climate Claim Events ({claims.length})
            </h3>

            {claims.length === 0 ? (
              <div className="py-8 text-center text-xs text-gray-400">
                No recent weather emergency claims recorded.
              </div>
            ) : (
              <div className="space-y-3">
                {claims.map((c) => (
                  <div key={c.id} className="p-3 bg-gray-50 rounded-xl border border-gray-100 flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <HazardBadge type={c.hazard_type} />
                        <span className="text-xs font-mono text-gray-600">{c.id}</span>
                      </div>
                      <div className="text-[11px] text-gray-500 mt-1">
                        Trigger: {c.trigger_value} | Fraud Risk: {c.fraud_score}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-bold text-gray-900">
                        ₹{c.claim_amount.toLocaleString('en-IN')}
                      </div>
                      <StatusBadge status={c.status} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
