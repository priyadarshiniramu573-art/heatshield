import React, { useEffect, useState } from 'react';
import API from '../lib/api';
import { StatCard } from '../components/StatCard';
import {
  Database, TrendingUp, Users, MapPin, Download, RefreshCw,
  Table2, BarChart3, Layers, CloudSun, CheckCircle2, Loader2, Sparkles
} from 'lucide-react';
import {
  ResponsiveContainer, LineChart, Line, BarChart, Bar, XAxis, YAxis,
  Tooltip, Legend, CartesianGrid, Cell
} from 'recharts';

type TabKey = 'agri' | 'workforce' | 'states' | 'db';

interface DatasetSummary {
  table_counts: Record<string, number>;
  total_tables: number;
  total_records: number;
  benchmarks: {
    tn_artisan_latest_wage: number;
    tn_artisan_growth_pct: number;
    agri_men_2013_14: number;
    agri_women_2013_14: number;
    agri_gender_gap_pct: number;
  };
}

interface AgriRow {
  financial_year: string;
  men_avg_wage: number;
  women_avg_wage: number;
  children_avg_wage: number;
  gender_gap_pct: number;
  men_ploughing: number;
  men_harvesting: number;
  men_well_digging: number;
  women_harvesting: number;
}

interface AgriResponse {
  rows: AgriRow[];
  latest_year: string;
  latest_tasks: Array<{ task: string; men: number; women: number }>;
  summary: {
    years_covered: number;
    men_growth_pct: number;
    women_growth_pct: number;
    latest_men_avg: number;
    latest_women_avg: number;
    latest_children_avg: number;
    latest_gender_gap_pct: number;
  };
}

interface WorkforceRow {
  id: number;
  type: string;
  area: string;
  gender: string;
  y1978: number;
  y1983: number;
  y1988: number;
  y1994: number;
  y2000: number;
  y2005: number;
  y2010: number;
  y2012: number;
}

interface WorkforceResponse {
  rows: WorkforceRow[];
  types: string[];
  areas: string[];
  genders: string[];
  series: Array<Record<string, string | number | null>>;
}

interface StateWageRow {
  state: string;
  particulars: string;
  gender: string;
  first_wage: number | null;
  latest_wage: number | null;
  growth_pct: number | null;
  m_2013_05: number | null;
  m_2013_09: number | null;
  m_2014_01: number | null;
  m_2014_02: number | null;
}

interface StateWageResponse {
  rows: StateWageRow[];
  monthly_trend: Array<{ month: string; tamil_nadu: number | null; national_avg: number | null }>;
  tamil_nadu: {
    rank: number | null;
    total_states: number;
    first_wage: number;
    latest_wage: number;
    growth_pct: number;
    national_latest_avg: number;
  };
}

interface DbTableInfo {
  name: string;
  row_count: number;
  columns: Array<{ name: string; type: string; pk: boolean }>;
}

interface DbTablesResponse {
  database_file: string;
  engine: string;
  tables: DbTableInfo[];
  active_table: string | null;
  rows: Array<Record<string, unknown>>;
}

const SERIES_COLORS = ['#0d9488', '#2563eb', '#f97316', '#9333ea', '#e11d48', '#16a34a'];

const TABLE_LABELS: Record<string, string> = {
  workers: 'Workers',
  weather_events: 'Weather Events',
  triggers: 'Triggers',
  claims: 'Claims',
  payouts: 'UPI Payouts',
  agri_wage_rates: 'Agri Wages (CSV)',
  workforce_participation: 'Workforce (CSV)',
  state_artisan_wages: 'State Wages (CSV)',
};

export default function DatasetsAndDB() {
  const [activeTab, setActiveTab] = useState<TabKey>('agri');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [summary, setSummary] = useState<DatasetSummary | null>(null);
  const [agriData, setAgriData] = useState<AgriResponse | null>(null);
  const [workforceData, setWorkforceData] = useState<WorkforceResponse | null>(null);
  const [stateData, setStateData] = useState<StateWageResponse | null>(null);
  const [dbData, setDbData] = useState<DbTablesResponse | null>(null);
  const [weatherCount, setWeatherCount] = useState(8);

  // Workforce filters
  const [wfType, setWfType] = useState('Usual Status');
  const [wfArea, setWfArea] = useState('');
  const [wfGender, setWfGender] = useState('');

  // DB Explorer state
  const [selectedTable, setSelectedTable] = useState('workers');
  const [loadingTable, setLoadingTable] = useState(false);

  const loadAll = async () => {
    try {
      const [sumRes, agriRes, wfRes, stRes, dbRes, wRes] = await Promise.all([
        API.get('/datasets/summary'),
        API.get('/datasets/agri-wages'),
        API.get(`/datasets/workforce?type=${encodeURIComponent(wfType)}&area=${encodeURIComponent(wfArea)}&gender=${encodeURIComponent(wfGender)}`),
        API.get('/datasets/state-wages'),
        API.get(`/datasets/db-tables?table=${encodeURIComponent(selectedTable)}&limit=50`),
        API.get('/weather/current'),
      ]);
      setSummary(sumRes.data);
      setAgriData(agriRes.data);
      setWorkforceData(wfRes.data);
      setStateData(stRes.data);
      setDbData(dbRes.data);
      if (Array.isArray(wRes.data)) {
        setWeatherCount(wRes.data.length);
      }
    } catch (err) {
      console.error('Error loading datasets:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleWorkforceFilter = async (nextType: string, nextArea: string, nextGender: string) => {
    setWfType(nextType);
    setWfArea(nextArea);
    setWfGender(nextGender);
    try {
      const res = await API.get(
        `/datasets/workforce?type=${encodeURIComponent(nextType)}&area=${encodeURIComponent(nextArea)}&gender=${encodeURIComponent(nextGender)}`
      );
      setWorkforceData(res.data);
    } catch (err) {
      console.error('Workforce filter error:', err);
    }
  };

  const handleSelectDbTable = async (tableName: string) => {
    setSelectedTable(tableName);
    setLoadingTable(true);
    try {
      const res = await API.get(`/datasets/db-tables?table=${encodeURIComponent(tableName)}&limit=100`);
      setDbData(res.data);
    } catch (err) {
      console.error('DB table load error:', err);
    } finally {
      setLoadingTable(false);
    }
  };

  const handleRefresh = () => {
    setRefreshing(true);
    loadAll();
  };

  const workforceSeriesKeys: string[] = React.useMemo(() => {
    if (!workforceData || !workforceData.series || workforceData.series.length === 0) return [];
    return Object.keys(workforceData.series[0]).filter((k) => k !== 'year');
  }, [workforceData]);

  const activeTableMeta = dbData?.tables.find((t) => t.name === selectedTable) || dbData?.tables[0];

  const formatCellValue = (val: unknown): string => {
    if (val === null || val === undefined || val === '') return '—';
    const str = typeof val === 'object' ? JSON.stringify(val) : String(val);
    return str.length > 60 ? str.slice(0, 57) + '…' : str;
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-80 gap-3 text-gray-500">
        <Loader2 className="w-8 h-8 animate-spin text-teal-600" />
        <p className="text-sm font-medium">Loading government datasets & SQLite tables…</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-[#1e3a5f] to-teal-700 rounded-2xl p-6 text-white shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 bg-white/15 px-3 py-1 rounded-full text-xs font-medium mb-3">
              <Sparkles className="w-3.5 h-3.5 text-teal-300" />
              Real Datasets + Live SQLite 3 Database + Open-Meteo Feed
            </div>
            <h2 className="text-2xl font-bold">Real-Time Datasets & Database Explorer</h2>
            <p className="text-blue-100 text-sm mt-1 max-w-2xl">
              Official Government of India agricultural wages (1998–2014), workforce participation (1978–2012),
              and Tamil Nadu artisan wage benchmarks powering HeatShield&apos;s AI Income Assessment Agent —
              plus live inspection of all SQLite database tables.
            </p>
          </div>
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="inline-flex items-center gap-2 bg-white text-[#1e3a5f] hover:bg-blue-50 font-semibold px-4 py-2.5 rounded-xl text-sm transition-colors self-start md:self-center cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh Live DB
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Live Database Records"
          value={summary?.total_records ?? 0}
          icon={Database}
          color="teal"
          subtitle={`Across ${summary?.total_tables ?? 8} SQLite tables`}
        />
        <StatCard
          title="TN Artisan Daily Wage"
          value={stateData?.tamil_nadu.latest_wage ?? 408.91}
          prefix="₹"
          icon={MapPin}
          color="blue"
          subtitle={`Rank #${stateData?.tamil_nadu.rank ?? 3} of ${stateData?.tamil_nadu.total_states ?? 18} states (Feb 2014)`}
        />
        <StatCard
          title="Agri Wage Growth (Men)"
          value={agriData?.summary.men_growth_pct ?? 255.6}
          suffix="%"
          icon={TrendingUp}
          color="green"
          subtitle={`1998-99 → 2013-14 (₹${agriData?.summary.latest_men_avg ?? 187.77}/day)`}
        />
        <StatCard
          title="Live Weather Stations"
          value={weatherCount}
          icon={CloudSun}
          color="amber"
          subtitle="Real-time Open-Meteo TN feed"
        />
      </div>

      {/* Tab Navigation */}
      <div className="flex flex-wrap gap-2 bg-white p-1.5 rounded-xl border border-gray-200 shadow-xs">
        {[
          { id: 'agri' as TabKey, label: 'Agri Wages (1998–2014)', icon: TrendingUp },
          { id: 'workforce' as TabKey, label: 'Workforce (1978–2012)', icon: Users },
          { id: 'states' as TabKey, label: 'State Wages & Tamil Nadu', icon: BarChart3 },
          { id: 'db' as TabKey, label: 'Live SQLite Database', icon: Table2 },
        ].map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
              activeTab === id
                ? 'bg-teal-600 text-white shadow-xs'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            <Icon className="w-4 h-4" />
            {label}
          </button>
        ))}
      </div>

      {/* TAB 1: AGRICULTURAL WAGES */}
      {activeTab === 'agri' && agriData && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="card">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-bold text-gray-900">Average Daily Wage Trend (₹/day)</h3>
                  <p className="text-xs text-gray-500">Men vs Women vs Children across India (1998–99 to 2013–14)</p>
                </div>
                <span className="text-xs bg-amber-50 text-amber-700 border border-amber-200 px-2.5 py-1 rounded-full font-medium">
                  Gender Gap: {agriData.summary.latest_gender_gap_pct}%
                </span>
              </div>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={agriData.rows}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="financial_year" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `₹${v}`} />
                    <Tooltip formatter={(value) => `₹${Number(value).toFixed(2)}`} />
                    <Legend />
                    <Line type="monotone" dataKey="men_avg_wage" name="Men Avg" stroke="#0d9488" strokeWidth={2.5} dot={{ r: 3 }} />
                    <Line type="monotone" dataKey="women_avg_wage" name="Women Avg" stroke="#2563eb" strokeWidth={2.5} dot={{ r: 3 }} />
                    <Line type="monotone" dataKey="children_avg_wage" name="Children Avg" stroke="#f97316" strokeWidth={2} dot={{ r: 2 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card">
              <div className="mb-4">
                <h3 className="font-bold text-gray-900">Task-wise Daily Wages ({agriData.latest_year})</h3>
                <p className="text-xs text-gray-500">Men vs Women wages across 11 agricultural operations</p>
              </div>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={agriData.latest_tasks}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="task" tick={{ fontSize: 10 }} angle={-25} textAnchor="end" height={55} />
                    <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `₹${v}`} />
                    <Tooltip formatter={(value) => `₹${Number(value).toFixed(2)}`} />
                    <Legend />
                    <Bar dataKey="men" name="Men" fill="#0d9488" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="women" name="Women" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-bold text-gray-900">SQLite Table: `agri_wage_rates`</h3>
                <p className="text-xs text-gray-500">16 financial years loaded from `backend/datasets/agricultural_wage_rates_1998_2014.csv`</p>
              </div>
              <a
                href="/api/datasets/export/agri_wage_rates"
                className="btn-outline text-xs py-1.5 px-3"
              >
                <Download className="w-3.5 h-3.5" /> Export CSV
              </a>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-gray-50 text-left text-xs font-semibold text-gray-500 uppercase">
                    <th className="py-2.5 px-3">Financial Year</th>
                    <th className="py-2.5 px-3">Men Avg (₹)</th>
                    <th className="py-2.5 px-3">Women Avg (₹)</th>
                    <th className="py-2.5 px-3">Children Avg (₹)</th>
                    <th className="py-2.5 px-3">Men Ploughing</th>
                    <th className="py-2.5 px-3">Men Harvesting</th>
                    <th className="py-2.5 px-3">Men Well Digging</th>
                    <th className="py-2.5 px-3">Gender Gap</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {agriData.rows.map((r) => (
                    <tr key={r.financial_year} className="hover:bg-gray-50">
                      <td className="py-2 px-3 font-semibold text-gray-900">{r.financial_year}</td>
                      <td className="py-2 px-3 text-teal-700 font-medium">₹{r.men_avg_wage?.toFixed(2)}</td>
                      <td className="py-2 px-3 text-blue-700 font-medium">₹{r.women_avg_wage?.toFixed(2)}</td>
                      <td className="py-2 px-3 text-orange-600">₹{r.children_avg_wage?.toFixed(2)}</td>
                      <td className="py-2 px-3 text-gray-600">₹{r.men_ploughing?.toFixed(2)}</td>
                      <td className="py-2 px-3 text-gray-600">₹{r.men_harvesting?.toFixed(2)}</td>
                      <td className="py-2 px-3 text-gray-600">₹{r.men_well_digging?.toFixed(2)}</td>
                      <td className="py-2 px-3">
                        <span className="text-xs px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 font-medium">
                          {r.gender_gap_pct}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: WORKFORCE PARTICIPATION */}
      {activeTab === 'workforce' && workforceData && (
        <div className="space-y-6">
          <div className="card">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-5">
              <div>
                <h3 className="font-bold text-gray-900">Workforce Participation Rate (per 1,000 persons)</h3>
                <p className="text-xs text-gray-500">Filter by Activity Type, Rural/Urban Area, and Gender (1978–2012)</p>
              </div>
              <div className="flex flex-wrap gap-3">
                <select
                  value={wfType}
                  onChange={(e) => handleWorkforceFilter(e.target.value, wfArea, wfGender)}
                  className="text-xs border border-gray-300 rounded-lg px-3 py-2 bg-white"
                >
                  <option value="">All Activity Types</option>
                  {workforceData.types.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
                <select
                  value={wfArea}
                  onChange={(e) => handleWorkforceFilter(wfType, e.target.value, wfGender)}
                  className="text-xs border border-gray-300 rounded-lg px-3 py-2 bg-white"
                >
                  <option value="">All Areas</option>
                  {workforceData.areas.map((a) => (
                    <option key={a} value={a}>{a}</option>
                  ))}
                </select>
                <select
                  value={wfGender}
                  onChange={(e) => handleWorkforceFilter(wfType, wfArea, e.target.value)}
                  className="text-xs border border-gray-300 rounded-lg px-3 py-2 bg-white"
                >
                  <option value="">All Genders</option>
                  {workforceData.genders.map((g) => (
                    <option key={g} value={g}>{g}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={workforceData.series}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="year" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  {workforceSeriesKeys.map((key, idx) => (
                    <Line
                      key={key}
                      type="monotone"
                      dataKey={key}
                      stroke={SERIES_COLORS[idx % SERIES_COLORS.length]}
                      strokeWidth={2.3}
                      dot={{ r: 3 }}
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-bold text-gray-900">SQLite Table: `workforce_participation`</h3>
                <p className="text-xs text-gray-500">Showing {workforceData.rows.length} matching records from `backend/datasets/workforce_participation_1978_2012.csv`</p>
              </div>
              <a
                href="/api/datasets/export/workforce_participation"
                className="btn-outline text-xs py-1.5 px-3"
              >
                <Download className="w-3.5 h-3.5" /> Export CSV
              </a>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-gray-50 text-left text-xs font-semibold text-gray-500 uppercase">
                    <th className="py-2.5 px-3">Type</th>
                    <th className="py-2.5 px-3">Area</th>
                    <th className="py-2.5 px-3">Gender</th>
                    <th className="py-2.5 px-3">1978</th>
                    <th className="py-2.5 px-3">1983</th>
                    <th className="py-2.5 px-3">1988</th>
                    <th className="py-2.5 px-3">1994</th>
                    <th className="py-2.5 px-3">2000</th>
                    <th className="py-2.5 px-3">2005</th>
                    <th className="py-2.5 px-3">2010</th>
                    <th className="py-2.5 px-3">2012</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {workforceData.rows.map((r) => (
                    <tr key={r.id} className="hover:bg-gray-50">
                      <td className="py-2 px-3 font-medium text-gray-900">{r.type}</td>
                      <td className="py-2 px-3 text-gray-600">{r.area}</td>
                      <td className="py-2 px-3">
                        <span className="text-xs px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 font-medium">
                          {r.gender}
                        </span>
                      </td>
                      <td className="py-2 px-3 text-gray-700">{r.y1978}</td>
                      <td className="py-2 px-3 text-gray-700">{r.y1983}</td>
                      <td className="py-2 px-3 text-gray-700">{r.y1988}</td>
                      <td className="py-2 px-3 text-gray-700">{r.y1994}</td>
                      <td className="py-2 px-3 text-gray-700">{r.y2000}</td>
                      <td className="py-2 px-3 text-gray-700">{r.y2005}</td>
                      <td className="py-2 px-3 text-gray-700">{r.y2010}</td>
                      <td className="py-2 px-3 font-semibold text-teal-700">{r.y2012}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: STATE WAGES & TAMIL NADU BENCHMARK */}
      {activeTab === 'states' && stateData && (
        <div className="space-y-6">
          {/* Tamil Nadu Spotlight */}
          <div className="bg-teal-50 border border-teal-200 rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 bg-teal-600 text-white rounded-xl flex items-center justify-center flex-shrink-0">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-teal-900">Tamil Nadu Benchmark Integrated into AI Income Agent</h3>
                <p className="text-sm text-teal-700 mt-0.5">
                  Tamil Nadu skilled artisan wages rose from <strong>₹{stateData.tamil_nadu.first_wage}</strong> (May 2013)
                  to <strong>₹{stateData.tamil_nadu.latest_wage}</strong> (Feb 2014) — a <strong>+{stateData.tamil_nadu.growth_pct}%</strong> surge,
                  well above the national average of <strong>₹{stateData.tamil_nadu.national_latest_avg}</strong>/day.
                </p>
              </div>
            </div>
            <div className="bg-white rounded-xl px-4 py-2 border border-teal-200 text-center flex-shrink-0">
              <div className="text-xs text-gray-500">State Rank</div>
              <div className="text-2xl font-bold text-teal-700">#{stateData.tamil_nadu.rank} <span className="text-xs text-gray-400">/ {stateData.tamil_nadu.total_states}</span></div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="card">
              <div className="mb-4">
                <h3 className="font-bold text-gray-900">State-wise Daily Wage Ranking (Blacksmith)</h3>
                <p className="text-xs text-gray-500">Tamil Nadu highlighted in teal (Latest available month, ₹/day)</p>
              </div>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stateData.rows} layout="vertical" margin={{ left: 30 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis type="number" tick={{ fontSize: 11 }} tickFormatter={(v) => `₹${v}`} />
                    <YAxis type="category" dataKey="state" tick={{ fontSize: 10 }} width={110} />
                    <Tooltip formatter={(value) => `₹${Number(value).toFixed(2)}`} />
                    <Bar dataKey="latest_wage" name="Daily Wage (₹)" radius={[0, 4, 4, 0]}>
                      {stateData.rows.map((entry) => (
                        <Cell
                          key={entry.state}
                          fill={entry.state.toLowerCase() === 'tamil nadu' ? '#0d9488' : '#94a3b8'}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card">
              <div className="mb-4">
                <h3 className="font-bold text-gray-900">Tamil Nadu vs National Average (Monthly)</h3>
                <p className="text-xs text-gray-500">Feb 2013 to Feb 2014 trajectory (₹/day)</p>
              </div>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={stateData.monthly_trend}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="month" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `₹${v}`} />
                    <Tooltip formatter={(value) => value ? `₹${Number(value).toFixed(2)}` : 'N/A'} />
                    <Legend />
                    <Line type="monotone" dataKey="tamil_nadu" name="Tamil Nadu" stroke="#0d9488" strokeWidth={3} dot={{ r: 3 }} connectNulls />
                    <Line type="monotone" dataKey="national_avg" name="National Avg" stroke="#64748b" strokeWidth={2} strokeDasharray="5 5" dot={{ r: 2 }} connectNulls />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-bold text-gray-900">SQLite Table: `state_artisan_wages`</h3>
                <p className="text-xs text-gray-500">18 Indian states loaded from `backend/datasets/state_blacksmith_wages_2013_2014.csv`</p>
              </div>
              <a
                href="/api/datasets/export/state_artisan_wages"
                className="btn-outline text-xs py-1.5 px-3"
              >
                <Download className="w-3.5 h-3.5" /> Export CSV
              </a>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-gray-50 text-left text-xs font-semibold text-gray-500 uppercase">
                    <th className="py-2.5 px-3">State</th>
                    <th className="py-2.5 px-3">May 2013</th>
                    <th className="py-2.5 px-3">Sep 2013</th>
                    <th className="py-2.5 px-3">Jan 2014</th>
                    <th className="py-2.5 px-3">Feb 2014</th>
                    <th className="py-2.5 px-3">Latest (₹)</th>
                    <th className="py-2.5 px-3">Growth</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {stateData.rows.map((r) => {
                    const isTN = r.state.toLowerCase() === 'tamil nadu';
                    return (
                      <tr key={r.state} className={isTN ? 'bg-teal-50/70 font-semibold' : 'hover:bg-gray-50'}>
                        <td className="py-2 px-3 text-gray-900">
                          {r.state} {isTN && <span className="ml-2 text-[10px] bg-teal-600 text-white px-1.5 py-0.5 rounded">TARGET STATE</span>}
                        </td>
                        <td className="py-2 px-3 text-gray-600">{r.m_2013_05 ? `₹${r.m_2013_05}` : '—'}</td>
                        <td className="py-2 px-3 text-gray-600">{r.m_2013_09 ? `₹${r.m_2013_09}` : '—'}</td>
                        <td className="py-2 px-3 text-gray-600">{r.m_2014_01 ? `₹${r.m_2014_01}` : '—'}</td>
                        <td className="py-2 px-3 text-gray-600">{r.m_2014_02 ? `₹${r.m_2014_02}` : '—'}</td>
                        <td className="py-2 px-3 text-teal-700 font-semibold">{r.latest_wage ? `₹${r.latest_wage}` : '—'}</td>
                        <td className="py-2 px-3">
                          <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-medium">
                            {r.growth_pct !== null ? `+${r.growth_pct}%` : '—'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: LIVE SQLITE DATABASE EXPLORER */}
      {activeTab === 'db' && dbData && (
        <div className="space-y-6">
          <div className="card">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-5">
              <div>
                <h3 className="font-bold text-gray-900 flex items-center gap-2">
                  <Database className="w-5 h-5 text-teal-600" />
                  Live Database Browser — {dbData.database_file}
                </h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  Engine: {dbData.engine} • Inspect tables, schemas, and rows live right inside your browser (no extra software needed!)
                </p>
              </div>
              {activeTableMeta && (
                <a
                  href={`/api/datasets/export/${activeTableMeta.name}`}
                  className="btn-primary text-xs py-2 px-3.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download `{activeTableMeta.name}.csv`
                </a>
              )}
            </div>

            {/* Table selector pills */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-6">
              {dbData.tables.map((t) => {
                const isSelected = t.name === selectedTable;
                return (
                  <button
                    key={t.name}
                    onClick={() => handleSelectDbTable(t.name)}
                    className={`text-left p-3 rounded-xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-teal-50 border-teal-500 shadow-xs'
                        : 'bg-gray-50 border-gray-200 hover:bg-white hover:border-gray-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className={`text-xs font-bold ${isSelected ? 'text-teal-800' : 'text-gray-800'}`}>
                        {TABLE_LABELS[t.name] || t.name}
                      </span>
                      <Layers className={`w-3.5 h-3.5 ${isSelected ? 'text-teal-600' : 'text-gray-400'}`} />
                    </div>
                    <div className="text-[11px] font-mono text-gray-500 mt-1 truncate">{t.name}</div>
                    <div className="text-xs font-semibold text-gray-700 mt-1.5">{t.row_count} rows • {t.columns.length} cols</div>
                  </button>
                );
              })}
            </div>

            {/* Schema pills */}
            {activeTableMeta && (
              <div className="mb-5 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-xs font-semibold text-slate-600 mb-2">
                  Table Schema: <span className="font-mono text-slate-900">{activeTableMeta.name}</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {activeTableMeta.columns.map((c) => (
                    <span
                      key={c.name}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white border border-slate-200 text-[11px] font-mono"
                    >
                      {c.pk && <span className="text-[9px] bg-amber-100 text-amber-800 px-1 rounded font-bold">PK</span>}
                      <span className="text-slate-900 font-semibold">{c.name}</span>
                      <span className="text-slate-400">{c.type}</span>
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Data grid */}
            {loadingTable ? (
              <div className="py-12 flex items-center justify-center gap-2 text-gray-500 text-sm">
                <Loader2 className="w-5 h-5 animate-spin text-teal-600" />
                Querying SQLite table…
              </div>
            ) : dbData.rows.length === 0 ? (
              <div className="py-10 text-center text-gray-400 text-sm">
                No rows in this table yet. Try registering a worker or running the Climate Event Simulator!
              </div>
            ) : (
              <div className="overflow-x-auto border border-gray-200 rounded-xl">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-slate-800 text-white text-left font-mono">
                      {Object.keys(dbData.rows[0]).map((col) => (
                        <th key={col} className="py-2.5 px-3 whitespace-nowrap font-medium">
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {dbData.rows.map((row, idx) => (
                      <tr key={idx} className="hover:bg-teal-50/40">
                        {Object.keys(dbData.rows[0]).map((col) => (
                          <td key={col} className="py-2 px-3 whitespace-nowrap text-gray-700 font-mono">
                            {formatCellValue(row[col])}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
