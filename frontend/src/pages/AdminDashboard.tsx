import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../lib/api';
import { AdminStats, Payout, SimulationResult, WeatherData } from '../types';
import { StatCard } from '../components/StatCard';
import { RiskBadge, HazardBadge, StatusBadge } from '../components/Badges';
import {
  Users, UserPlus, Zap, CreditCard, FileText, ShieldAlert, Clock,
  Flame, CloudRain, Wind, Play, CheckCircle2, Loader2, Sparkles,
  ArrowRight, RefreshCw, AlertTriangle
} from 'lucide-react';
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from 'recharts';
import { MapContainer, TileLayer, CircleMarker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';

const TN_CITY_COORDINATES: Record<string, [number, number]> = {
  Chennai:     [13.0827, 80.2707],
  Madurai:     [9.9252,  78.1198],
  Coimbatore:  [11.0168, 76.9558],
  Trichy:      [10.7905, 78.7047],
  Salem:       [11.6643, 78.1460],
  Thanjavur:   [10.7870, 79.1378],
  Tirunelveli: [8.7139,  77.7567],
  Vellore:     [12.9165, 79.1325],
};

const HAZARD_COLORS: Record<string, string> = {
  extreme_heat: '#f97316',
  heavy_rain:   '#3b82f6',
  cyclone:      '#a855f7',
};

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [payouts, setPayouts] = useState<Payout[]>([]);
  const [weatherList, setWeatherList] = useState<WeatherData[]>([]);
  const [loading, setLoading] = useState(true);

  // Simulator state
  const [simType, setSimType] = useState<'extreme_heat' | 'heavy_rain' | 'cyclone'>('extreme_heat');
  const [simCity, setSimCity] = useState('Madurai');
  const [simulating, setSimulating] = useState(false);
  const [simResult, setSimResult] = useState<SimulationResult | null>(null);
  const [activeStep, setActiveStep] = useState<number>(0);

  const fetchDashboardData = async () => {
    try {
      const [sRes, pRes, wRes] = await Promise.all([
        API.get('/admin/stats'),
        API.get('/payouts'),
        API.get('/weather/current'),
      ]);
      setStats(sRes.data);
      setPayouts(pRes.data);
      setWeatherList(wRes.data);
    } catch (err) {
      console.error('Error fetching admin stats:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const runSimulation = async (type: 'extreme_heat' | 'heavy_rain' | 'cyclone', city: string) => {
    setSimulating(true);
    setSimResult(null);
    setActiveStep(1);

    // Visual step progression
    const stepInterval = setInterval(() => {
      setActiveStep((prev) => (prev < 6 ? prev + 1 : prev));
    }, 450);

    try {
      const res = await API.post('/simulate/event', {
        event_type: type,
        location: city,
        intensity: 'extreme',
      });
      clearInterval(stepInterval);
      setActiveStep(6);
      setSimResult(res.data);
      // Immediately refresh stats to reflect claims & payouts
      await fetchDashboardData();
    } catch (err) {
      clearInterval(stepInterval);
      console.error('Simulation execution failed:', err);
    } finally {
      setSimulating(false);
    }
  };

  const hazardPieData = stats?.claims_by_hazard
    ? Object.entries(stats.claims_by_hazard).map(([name, value]) => ({
        name: name.replace('_', ' ').toUpperCase(),
        value,
        color: HAZARD_COLORS[name] || '#0d9488',
      }))
    : [];

  return (
    <div className="space-y-8 pb-12">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Platform Command Center</h1>
          <p className="text-xs text-gray-500 mt-1">
            Real-time parametric insurance monitoring, AI fraud scoring, and instant UPI settlement
          </p>
        </div>

        <div className="flex items-center gap-2 self-start md:self-auto">
          <button
            onClick={() => { setLoading(true); fetchDashboardData(); }}
            className="btn-outline text-xs py-2 px-3 flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh Metrics
          </button>

          <button
            onClick={() => navigate('/workers')}
            className="btn-primary text-xs py-2 px-3.5 flex items-center gap-1.5 shadow-sm"
          >
            <UserPlus className="w-4 h-4" />
            + Enroll / Add Worker
          </button>
        </div>
      </div>

      {/* KPI Cards Row (6 Cards) */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <StatCard
          title="Workers Protected"
          value={stats?.total_workers || 20}
          icon={Users}
          color="blue"
          subtitle="Aadhaar / e-Shram"
        />
        <StatCard
          title="Active Triggers"
          value={stats?.active_triggers || 0}
          icon={Zap}
          color="amber"
          subtitle="Parametric boundaries"
        />
        <StatCard
          title="Total Paid Out"
          value={stats?.total_payout_amount || 0}
          icon={CreditCard}
          color="teal"
          prefix="₹"
          subtitle="Direct UPI transfer"
        />
        <StatCard
          title="Claims Processed"
          value={stats?.total_claims || 0}
          icon={FileText}
          color="purple"
          subtitle="Zero manual filing"
        />
        <StatCard
          title="Fraud Alerts"
          value={stats?.fraud_cases || 0}
          icon={ShieldAlert}
          color="red"
          subtitle="AI flagged"
        />
        <StatCard
          title="Avg Payout Speed"
          value="< 2 min"
          icon={Clock}
          color="green"
          subtitle="Parametric auto-flow"
        />
      </div>

      {/* ======================================================== */}
      {/* ⚡ CLIMATE EVENT SIMULATOR (THE STAR HACKATHON FEATURE) */}
      {/* ======================================================== */}
      <div className="card border-2 border-orange-400 bg-gradient-to-br from-orange-50/50 via-white to-teal-50/30 shadow-md space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-orange-100 pb-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-orange-100 text-orange-800 rounded-full text-xs font-bold uppercase tracking-wider mb-1">
              <Sparkles className="w-3.5 h-3.5 text-orange-600" />
              Live Climate Event Simulator
            </div>
            <h2 className="text-xl font-extrabold text-gray-900">
              Demonstrate Full End-to-End Pipeline in 60 Seconds
            </h2>
            <p className="text-xs text-gray-600 mt-0.5">
              Simulate an extreme weather emergency to trigger the automated AI agent chain: Weather → Parametric Trigger → Geofencing → Fraud Check → Claim → Instant Mock UPI Payout.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <label className="text-xs font-semibold text-gray-700">Target District:</label>
            <select
              value={simCity}
              onChange={(e) => setSimCity(e.target.value)}
              className="px-3 py-1.5 text-xs font-semibold border border-gray-300 rounded-lg bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
            >
              {Object.keys(TN_CITY_COORDINATES).map((city) => (
                <option key={city} value={city}>{city}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <button
            onClick={() => { setSimType('extreme_heat'); runSimulation('extreme_heat', simCity); }}
            disabled={simulating}
            className="p-4 rounded-xl border border-red-200 bg-red-500 hover:bg-red-600 text-white font-semibold flex items-center justify-between shadow-sm transition-all disabled:opacity-50"
          >
            <div className="text-left">
              <div className="text-xs text-red-100 uppercase tracking-wide">Extreme Heat Wave</div>
              <div className="text-base font-bold mt-0.5 flex items-center gap-1.5">
                <Flame className="w-5 h-5" /> Simulate 44.5°C Heat
              </div>
              <div className="text-[11px] text-red-100 mt-1">HI ≥ 41°C • Duration 3.5h</div>
            </div>
            <Play className="w-5 h-5 flex-shrink-0" />
          </button>

          <button
            onClick={() => { setSimType('heavy_rain'); runSimulation('heavy_rain', simCity); }}
            disabled={simulating}
            className="p-4 rounded-xl border border-blue-200 bg-blue-600 hover:bg-blue-700 text-white font-semibold flex items-center justify-between shadow-sm transition-all disabled:opacity-50"
          >
            <div className="text-left">
              <div className="text-xs text-blue-100 uppercase tracking-wide">Monsoon Inundation</div>
              <div className="text-base font-bold mt-0.5 flex items-center gap-1.5">
                <CloudRain className="w-5 h-5" /> Simulate 85mm Downpour
              </div>
              <div className="text-[11px] text-blue-100 mt-1">Precipitation &gt; 50mm/h</div>
            </div>
            <Play className="w-5 h-5 flex-shrink-0" />
          </button>

          <button
            onClick={() => { setSimType('cyclone'); runSimulation('cyclone', simCity); }}
            disabled={simulating}
            className="p-4 rounded-xl border border-purple-200 bg-purple-600 hover:bg-purple-700 text-white font-semibold flex items-center justify-between shadow-sm transition-all disabled:opacity-50"
          >
            <div className="text-left">
              <div className="text-xs text-purple-100 uppercase tracking-wide">Severe Coastal Cyclone</div>
              <div className="text-base font-bold mt-0.5 flex items-center gap-1.5">
                <Wind className="w-5 h-5" /> Simulate 125km/h Gale
              </div>
              <div className="text-[11px] text-purple-100 mt-1">Wind gusts &gt; 90km/h</div>
            </div>
            <Play className="w-5 h-5 flex-shrink-0" />
          </button>
        </div>

        {/* Live Simulation Progress Steps */}
        {simulating && (
          <div className="p-4 bg-white rounded-xl border border-teal-200 space-y-3 animate-fade-in shadow-inner">
            <div className="flex items-center justify-between text-xs font-bold text-teal-800">
              <span className="flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-teal-600" />
                Executing Autonomous Protection Pipeline...
              </span>
              <span>Step {activeStep} of 6</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
              {[
                '1. Weather Feed',
                '2. Parametric Trigger',
                '3. Worker Geofence',
                '4. AI Fraud Check',
                '5. Claim Created',
                '6. UPI Payout',
              ].map((stepName, i) => (
                <div
                  key={i}
                  className={`p-2 rounded-lg text-center text-[11px] font-semibold transition-all ${
                    activeStep > i + 1
                      ? 'bg-emerald-100 text-emerald-800'
                      : activeStep === i + 1
                      ? 'bg-teal-600 text-white animate-pulse'
                      : 'bg-gray-100 text-gray-400'
                  }`}
                >
                  {activeStep > i + 1 ? '✓ ' : ''}{stepName}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Simulation Output Card */}
        {simResult && !simulating && (
          <div className="p-5 bg-emerald-50 border-2 border-emerald-300 rounded-2xl space-y-4 animate-fade-in">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-emerald-200 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold text-sm">
                  ✓
                </div>
                <div>
                  <h3 className="font-extrabold text-sm text-emerald-900">
                    Parametric Event Cycle Executed Successfully!
                  </h3>
                  <p className="text-[11px] text-emerald-700">
                    Target: {simResult.trigger.location} • Event: {simResult.trigger.event_type.replace('_', ' ').toUpperCase()}
                  </p>
                </div>
              </div>

              <span className="text-xs font-mono font-bold text-emerald-800 bg-emerald-100 px-3 py-1 rounded-full border border-emerald-300">
                Disbursed: ₹{simResult.total_payout_amount.toLocaleString('en-IN')}
              </span>
            </div>

            {/* Results Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3 bg-white rounded-xl border border-emerald-100">
                <div className="text-gray-500">Trigger Value</div>
                <div className="text-base font-bold text-red-600 mt-0.5">{simResult.trigger.trigger_value}</div>
                <div className="text-[10px] text-gray-400">Limit: {simResult.trigger.threshold_value}</div>
              </div>
              <div className="p-3 bg-white rounded-xl border border-emerald-100">
                <div className="text-gray-500">Affected Workers</div>
                <div className="text-base font-bold text-gray-900 mt-0.5">{simResult.affected_workers_count}</div>
                <div className="text-[10px] text-gray-400">In perimeter</div>
              </div>
              <div className="p-3 bg-white rounded-xl border border-emerald-100">
                <div className="text-gray-500">Claims Auto-Approved</div>
                <div className="text-base font-bold text-emerald-600 mt-0.5">{simResult.claims_auto_approved}</div>
                <div className="text-[10px] text-gray-400">{simResult.claims_for_review} for review</div>
              </div>
              <div className="p-3 bg-white rounded-xl border border-emerald-100">
                <div className="text-gray-500">UPI Payments Sent</div>
                <div className="text-base font-bold text-teal-600 mt-0.5">{simResult.payouts_initiated}</div>
                <div className="text-[10px] text-emerald-600 font-semibold">100% Successful</div>
              </div>
            </div>

            {/* UPI Transactions Preview */}
            {simResult.payouts.length > 0 && (
              <div className="space-y-1.5 pt-1">
                <div className="text-[11px] font-bold text-emerald-900 uppercase tracking-wider">
                  Direct UPI Transfers Initiated:
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {simResult.payouts.slice(0, 3).map((p, idx) => (
                    <div key={idx} className="p-2.5 bg-white/90 rounded-lg border border-emerald-200 text-[11px] flex items-center justify-between">
                      <div>
                        <div className="font-bold text-gray-900 truncate">{p.worker}</div>
                        <div className="text-[10px] text-gray-500 font-mono">{p.upi_id}</div>
                      </div>
                      <div className="text-right">
                        <div className="font-bold text-emerald-700">₹{p.amount}</div>
                        <div className="text-[9px] text-emerald-600">✓ Sent</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Middle Row: Mini Map & Recent Payouts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Mini Climate Map */}
        <div className="card lg:col-span-2 p-3 space-y-3">
          <div className="flex items-center justify-between px-2 pt-1 border-b pb-2">
            <h3 className="text-sm font-bold text-gray-900 flex items-center gap-1.5">
              <span>Live Climate Risk Perimeter</span>
            </h3>
            <span className="text-xs text-gray-500">Tamil Nadu Monitoring Grid</span>
          </div>

          <div className="h-[280px] rounded-xl overflow-hidden relative">
            <MapContainer
              center={[10.8, 78.7]}
              zoom={7}
              scrollWheelZoom={false}
              className="w-full h-full"
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              {weatherList.map((w) => {
                const coords = TN_CITY_COORDINATES[w.location] || [w.latitude, w.longitude];
                const isExtreme = w.risk_level === 'extreme';
                const isWarning = w.risk_level === 'warning';
                const color = isExtreme ? '#ef4444' : isWarning ? '#f59e0b' : '#10b981';

                return (
                  <CircleMarker
                    key={w.location}
                    center={coords}
                    radius={isExtreme ? 22 : 14}
                    pathOptions={{ color, fillColor: color, fillOpacity: 0.5, weight: 2 }}
                  >
                    <Popup>
                      <div className="text-xs p-1">
                        <div className="font-bold">{w.location}</div>
                        <div>Temp: {w.temperature}°C</div>
                        <div>Heat Index: {w.heat_index}°C</div>
                        <RiskBadge level={w.risk_level} />
                      </div>
                    </Popup>
                  </CircleMarker>
                );
              })}
            </MapContainer>
          </div>
        </div>

        {/* Recent Payouts Feed */}
        <div className="card space-y-4">
          <div className="flex items-center justify-between border-b pb-3">
            <h3 className="text-sm font-semibold text-gray-900">Recent UPI Payouts</h3>
            <span className="text-xs text-teal-600 font-semibold">{payouts.length} Total</span>
          </div>

          <div className="space-y-2.5 max-h-[280px] overflow-y-auto">
            {payouts.slice(0, 5).map((p) => (
              <div key={p.id} className="p-2.5 bg-gray-50 rounded-xl border border-gray-100 flex items-center justify-between">
                <div>
                  <div className="text-xs font-bold text-gray-900">{p.worker_name || 'Worker'}</div>
                  <div className="text-[10px] text-gray-400 font-mono">{p.upi_id}</div>
                </div>
                <div className="text-right">
                  <div className="text-xs font-bold text-emerald-700">+₹{p.amount.toLocaleString('en-IN')}</div>
                  <StatusBadge status={p.status} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Analytics Row: 14-Day Payout Trend & Hazard Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Trend AreaChart */}
        <div className="card lg:col-span-2 space-y-4">
          <h3 className="text-sm font-semibold text-gray-900 border-b pb-3">
            14-Day Payout Velocity (₹ Disbursed)
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats?.daily_payouts || []}>
                <defs>
                  <linearGradient id="payoutColor" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0d9488" stopOpacity={0.8} />
                    <stop offset="95%" stopColor="#0d9488" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip
                  formatter={(value: any) => [`₹${Number(value).toLocaleString('en-IN')}`, 'Disbursed']}
                />
                <Area type="monotone" dataKey="amount" stroke="#0d9488" fillOpacity={1} fill="url(#payoutColor)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Hazard Distribution PieChart */}
        <div className="card space-y-4">
          <h3 className="text-sm font-semibold text-gray-900 border-b pb-3">
            Claims by Hazard Type
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={hazardPieData.length > 0 ? hazardPieData : [{ name: 'HEAT', value: 1, color: '#f97316' }]}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={75}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {hazardPieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend verticalAlign="bottom" height={36} iconSize={10} wrapperStyle={{ fontSize: '11px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
