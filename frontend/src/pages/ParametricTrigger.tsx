import React, { useEffect, useState } from 'react';
import API from '../lib/api';
import { Trigger } from '../types';
import { HazardBadge, StatusBadge } from '../components/Badges';
import {
  Zap, ArrowRight, ShieldCheck, CheckCircle2, AlertTriangle,
  Play, RefreshCw, Thermometer, CloudRain, Wind, Clock
} from 'lucide-react';

const pipelineSteps = [
  { id: 1, title: 'Weather Stream', desc: 'Continuous satellite & IMD radar sync' },
  { id: 2, title: 'Threshold Evaluation', desc: 'Parametric boundary comparison' },
  { id: 3, title: 'Worker Geofencing', desc: 'Identify informal workers in zone' },
  { id: 4, title: 'Eligibility Check', desc: 'Verify active digital status' },
  { id: 5, title: 'AI Fraud Scoring', desc: 'Multi-signal anomaly & cluster checks' },
  { id: 6, title: 'UPI Payout', desc: 'Automated direct wage disbursal' },
];

export default function ParametricTrigger() {
  const [triggers, setTriggers] = useState<Trigger[]>([]);
  const [thresholds, setThresholds] = useState<any>(null);
  const [evaluating, setEvaluating] = useState(false);
  const [evalResult, setEvalResult] = useState<any>(null);

  const fetchData = async () => {
    try {
      const [tRes, thRes] = await Promise.all([
        API.get('/triggers'),
        API.get('/triggers/thresholds'),
      ]);
      setTriggers(tRes.data);
      setThresholds(thRes.data);
    } catch (err) {
      console.error('Error fetching triggers:', err);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleEvaluate = async () => {
    setEvaluating(true);
    setEvalResult(null);
    try {
      const res = await API.post('/triggers/evaluate');
      setEvalResult(res.data);
      fetchData();
    } catch (err) {
      console.error('Evaluation error:', err);
    } finally {
      setEvaluating(false);
    }
  };

  const activeTriggers = triggers.filter(t => t.status === 'active');

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Zap className="w-6 h-6 text-amber-500" />
            Parametric Trigger Engine
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            Zero-human-touch trigger logic executing automated parametric climate insurance
          </p>
        </div>

        <button
          onClick={handleEvaluate}
          disabled={evaluating}
          className="btn-primary text-xs py-2 px-4 flex items-center gap-2"
        >
          <Play className={`w-3.5 h-3.5 ${evaluating ? 'animate-spin' : ''}`} />
          {evaluating ? 'Evaluating Atmospheric Feeds...' : 'Evaluate Live Conditions'}
        </button>
      </div>

      {/* Visual Pipeline Flow */}
      <div className="card space-y-4 shadow-sm border-teal-100">
        <div className="flex items-center justify-between border-b pb-3">
          <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wider flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-teal-600" />
            Autonomous End-to-End Pipeline
          </h2>
          <span className="text-xs text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full font-semibold border border-emerald-200">
            Engine Armed & Listening
          </span>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 pt-2">
          {pipelineSteps.map((s, idx) => (
            <div key={s.id} className="relative">
              <div className="p-3 bg-gradient-to-b from-teal-50/70 to-white rounded-xl border border-teal-100 h-full flex flex-col justify-between">
                <div>
                  <div className="w-6 h-6 rounded-full bg-teal-600 text-white text-xs font-bold flex items-center justify-center mb-2">
                    {s.id}
                  </div>
                  <div className="text-xs font-bold text-gray-900">{s.title}</div>
                  <p className="text-[10px] text-gray-500 mt-1">{s.desc}</p>
                </div>
                <div className="mt-2 pt-2 border-t border-teal-50 flex items-center gap-1 text-[10px] text-emerald-600 font-medium">
                  <CheckCircle2 className="w-3 h-3 text-emerald-500" /> Automated
                </div>
              </div>

              {idx < pipelineSteps.length - 1 && (
                <div className="hidden lg:block absolute top-1/2 -right-2 transform -translate-y-1/2 text-teal-400 z-10">
                  <ArrowRight className="w-4 h-4" />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Active Trigger Card Banner (if any active triggers) */}
      {activeTriggers.length > 0 && (
        <div className="p-5 bg-red-50 border-2 border-red-300 rounded-2xl space-y-3 animate-pulse-slow">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 px-3 py-1 bg-red-600 text-white rounded-full text-xs font-black uppercase tracking-wider">
              ⚡ ACTIVE CLIMATE TRIGGER IN PROGRESS
            </span>
            <span className="text-xs text-red-700 font-mono">Real-time Auto-disbursal</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
            {activeTriggers.map((t) => (
              <div key={t.id} className="p-3.5 bg-white rounded-xl border border-red-200 shadow-sm space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm text-gray-900">{t.location}</span>
                  <HazardBadge type={t.event_type} />
                </div>
                <div className="text-xs text-gray-600">
                  Value Recorded: <strong className="text-red-600 text-sm">{t.trigger_value}</strong> (Threshold: {t.threshold_value})
                </div>
                <div className="text-xs text-gray-600">
                  Duration: <strong>{t.duration_hours} hrs</strong> | Affected: <strong>{t.affected_worker_count} workers</strong>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Trigger Rules vs History */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Predefined Rules */}
        <div className="card space-y-4">
          <h3 className="text-sm font-semibold text-gray-900 border-b pb-3">
            Predefined Parametric Rules
          </h3>

          <div className="space-y-3">
            <div className="p-3.5 bg-orange-50/70 border border-orange-200 rounded-xl space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-xs text-orange-900 flex items-center gap-1.5">
                  <Thermometer className="w-4 h-4 text-orange-600" /> Extreme Heat
                </span>
                <span className="text-xs font-extrabold text-orange-700">≥ 41.0°C</span>
              </div>
              <p className="text-[11px] text-orange-800">
                Heat Index (Rothfusz equation) exceeding 41°C for ≥ 3.0 consecutive hours between 08:00 - 18:00 IST.
              </p>
            </div>

            <div className="p-3.5 bg-blue-50/70 border border-blue-200 rounded-xl space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-xs text-blue-900 flex items-center gap-1.5">
                  <CloudRain className="w-4 h-4 text-blue-600" /> Heavy Rainfall
                </span>
                <span className="text-xs font-extrabold text-blue-700">≥ 50.0 mm/h</span>
              </div>
              <p className="text-[11px] text-blue-800">
                Precipitation intensity exceeding 50 mm/hour or sustained waterlogging alerts for informal hubs.
              </p>
            </div>

            <div className="p-3.5 bg-purple-50/70 border border-purple-200 rounded-xl space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-xs text-purple-900 flex items-center gap-1.5">
                  <Wind className="w-4 h-4 text-purple-600" /> Cyclone / Wind Storm
                </span>
                <span className="text-xs font-extrabold text-purple-700">≥ 90.0 km/h</span>
              </div>
              <p className="text-[11px] text-purple-800">
                Wind gust speeds exceeding 90 km/h or IMD Red Alert sea-venturing bans for coastal fisherfolk.
              </p>
            </div>
          </div>
        </div>

        {/* Trigger Event Log */}
        <div className="card lg:col-span-2 space-y-4">
          <h3 className="text-sm font-semibold text-gray-900 border-b pb-3 flex items-center justify-between">
            <span>Historical & Simulated Trigger Events</span>
            <span className="text-xs text-gray-400 font-normal">{triggers.length} events logged</span>
          </h3>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 text-gray-500 uppercase tracking-wider border-b">
                <tr>
                  <th className="py-2.5 px-3">Hazard</th>
                  <th className="py-2.5 px-3">District</th>
                  <th className="py-2.5 px-3">Trigger Value</th>
                  <th className="py-2.5 px-3">Duration</th>
                  <th className="py-2.5 px-3">Workers</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {triggers.map((t) => (
                  <tr key={t.id} className="hover:bg-gray-50/80">
                    <td className="py-3 px-3"><HazardBadge type={t.event_type} /></td>
                    <td className="py-3 px-3 font-semibold text-gray-900">{t.location}</td>
                    <td className="py-3 px-3 font-mono font-bold text-red-600">{t.trigger_value}</td>
                    <td className="py-3 px-3 text-gray-500">{t.duration_hours}h</td>
                    <td className="py-3 px-3 font-medium text-gray-800">{t.affected_worker_count}</td>
                    <td className="py-3 px-3"><StatusBadge status={t.status} /></td>
                    <td className="py-3 px-3 text-gray-400 text-[11px]">
                      {t.triggered_at ? new Date(t.triggered_at).toLocaleString('en-IN') : 'N/A'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
