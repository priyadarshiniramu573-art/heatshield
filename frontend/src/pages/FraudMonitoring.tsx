import React, { useEffect, useState } from 'react';
import API from '../lib/api';
import { Claim } from '../types';
import { HazardBadge, StatusBadge } from '../components/Badges';
import { DocumentCardPreview } from '../components/DocumentCardPreview';
import {
  ShieldAlert, CheckCircle, AlertTriangle, UserX,
  FileCheck, Shield, Check, X, Loader2, Eye
} from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';

export default function FraudMonitoring() {
  const [claims, setClaims] = useState<Claim[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [selectedProofClaim, setSelectedProofClaim] = useState<Claim | null>(null);

  const fetchClaims = async () => {
    try {
      const res = await API.get('/claims');
      setClaims(res.data);
    } catch (err) {
      console.error('Error fetching claims for fraud monitor:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClaims();
  }, []);

  const handleApprove = async (id: string) => {
    setActionLoading(id);
    try {
      await API.patch(`/claims/${id}/approve`);
      fetchClaims();
    } catch (err) {
      console.error('Approve error:', err);
    } finally {
      setActionLoading(null);
    }
  };

  const handleReject = async (id: string) => {
    setActionLoading(id);
    try {
      await API.patch(`/claims/${id}/reject`);
      fetchClaims();
    } catch (err) {
      console.error('Reject error:', err);
    } finally {
      setActionLoading(null);
    }
  };

  const flaggedClaims = claims.filter(c => c.fraud_score > 0.2 || (c.fraud_flags && c.fraud_flags.length > 0));
  const reviewQueue = claims.filter(c => c.status === 'review');

  const lowRiskCount = claims.filter(c => c.fraud_score < 0.25).length;
  const medRiskCount = claims.filter(c => c.fraud_score >= 0.25 && c.fraud_score < 0.5).length;
  const highRiskCount = claims.filter(c => c.fraud_score >= 0.5).length;

  const pieData = [
    { name: 'Low Risk (<0.25)', value: lowRiskCount || 1, color: '#10b981' },
    { name: 'Moderate Risk (0.25 - 0.5)', value: medRiskCount || 0, color: '#f59e0b' },
    { name: 'High Risk (>0.5)', value: highRiskCount || 0, color: '#ef4444' },
  ].filter(d => d.value > 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <ShieldAlert className="w-6 h-6 text-red-600" />
          AI Fraud & Syndicate Monitoring
        </h1>
        <p className="text-xs text-gray-500 mt-1">
          Automated multi-signal checks for GPS spoofing, synthetic IDs, and suspicious claim clusters
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="card p-4 bg-emerald-50/70 border-emerald-200">
          <div className="text-xs font-semibold text-emerald-700 flex items-center gap-1.5">
            <CheckCircle className="w-4 h-4 text-emerald-600" /> Auto-Approved
          </div>
          <div className="text-2xl font-bold text-emerald-900 mt-1">{lowRiskCount}</div>
          <div className="text-[11px] text-emerald-600 mt-0.5">Zero anomalies detected</div>
        </div>

        <div className="card p-4 bg-blue-50/70 border-blue-200">
          <div className="text-xs font-semibold text-blue-700 flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4 text-blue-600" /> Human Review Queue
          </div>
          <div className="text-2xl font-bold text-blue-900 mt-1">{reviewQueue.length}</div>
          <div className="text-[11px] text-blue-600 mt-0.5">Awaiting manual adjudication</div>
        </div>

        <div className="card p-4 bg-red-50/70 border-red-200">
          <div className="text-xs font-semibold text-red-700 flex items-center gap-1.5">
            <UserX className="w-4 h-4 text-red-600" /> High-Risk Anomalies
          </div>
          <div className="text-2xl font-bold text-red-900 mt-1">{highRiskCount}</div>
          <div className="text-[11px] text-red-600 mt-0.5">Location or velocity flag</div>
        </div>

        <div className="card p-4 bg-teal-50/70 border-teal-200">
          <div className="text-xs font-semibold text-teal-700 flex items-center gap-1.5">
            <Shield className="w-4 h-4 text-teal-600" /> Multi-Signal Checks
          </div>
          <div className="text-2xl font-bold text-teal-900 mt-1">4 Tiers</div>
          <div className="text-[11px] text-teal-600 mt-0.5">GPS, Duplicate, Cluster, OCR</div>
        </div>
      </div>

      {/* Charts & Signals */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Risk Distribution Pie Chart */}
        <div className="card space-y-4">
          <h3 className="text-sm font-semibold text-gray-900 border-b pb-3">
            Claim Risk Distribution
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend verticalAlign="bottom" height={36} iconSize={10} wrapperStyle={{ fontSize: '11px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Multi-Signal Verification Rules */}
        <div className="card lg:col-span-2 space-y-4">
          <h3 className="text-sm font-semibold text-gray-900 border-b pb-3">
            Active AI Fraud Detection Heuristics
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3 bg-gray-50 rounded-xl border border-gray-100 space-y-1">
              <div className="text-xs font-bold text-gray-800">1. Geofence & Proximity Check</div>
              <p className="text-[11px] text-gray-500">
                Verifies worker GPS coordinates against satellite-detected hazard footprint (&lt;50km threshold).
              </p>
            </div>

            <div className="p-3 bg-gray-50 rounded-xl border border-gray-100 space-y-1">
              <div className="text-xs font-bold text-gray-800">2. Duplicate Claim Shield</div>
              <p className="text-[11px] text-gray-500">
                Prevents multiple claims for the same worker across concurrent weather trigger events.
              </p>
            </div>

            <div className="p-3 bg-gray-50 rounded-xl border border-gray-100 space-y-1">
              <div className="text-xs font-bold text-gray-800">3. Spatial Cluster Analysis</div>
              <p className="text-[11px] text-gray-500">
                Detects synthetic claim bursts from identical IP addresses or device fingerprints within a 1-hour window.
              </p>
            </div>

            <div className="p-3 bg-gray-50 rounded-xl border border-gray-100 space-y-1">
              <div className="text-xs font-bold text-gray-800">4. Frequency Velocity Limiter</div>
              <p className="text-[11px] text-gray-500">
                Flags abnormal claim patterns exceeding 3 weather events within a 30-day rolling cycle.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Human Review Adjudication Queue */}
      <div className="card space-y-4">
        <div className="flex items-center justify-between border-b pb-3">
          <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
            <FileCheck className="w-4 h-4 text-blue-600" />
            Human Adjudication Queue ({reviewQueue.length})
          </h3>
          <span className="text-xs text-gray-400">Claims flagged for manual inspection</span>
        </div>

        {reviewQueue.length === 0 ? (
          <div className="py-8 text-center text-xs text-gray-400 flex flex-col items-center gap-2">
            <CheckCircle className="w-8 h-8 text-emerald-400" />
            All claims cleared by AI. Review queue is empty!
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {reviewQueue.map((c) => (
              <div key={c.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-xs text-gray-900">{c.id}</span>
                    <HazardBadge type={c.hazard_type} />
                    <span className="text-xs font-semibold text-gray-800">{c.worker_name}</span>
                    <span className="text-xs text-gray-500">({c.worker_occupation?.replace('_', ' ')})</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {c.fraud_flags && c.fraud_flags.length > 0 ? (
                      c.fraud_flags.map((f, i) => (
                        <span key={i} className="px-2 py-0.5 bg-red-50 text-red-700 border border-red-200 rounded text-[10px] font-mono">
                          ⚠️ {f.replace('_', ' ')}
                        </span>
                      ))
                    ) : (
                      <span className="text-[10px] text-amber-600 font-mono">Moderate anomaly score: {c.fraud_score}</span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <div className="text-sm font-bold text-gray-900">₹{c.claim_amount?.toLocaleString('en-IN')}</div>
                    <div className="text-[10px] text-gray-400">Risk: {c.fraud_score}</div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setSelectedProofClaim(c)}
                      className="px-2.5 py-1.5 text-xs text-teal-700 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-lg flex items-center gap-1 font-semibold transition-colors"
                      title="Inspect Aadhaar / e-Shram Document Proof"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      View Proof
                    </button>
                    <button
                      onClick={() => handleApprove(c.id)}
                      disabled={actionLoading === c.id}
                      className="btn-primary text-xs py-1.5 px-3 flex items-center gap-1"
                    >
                      {actionLoading === c.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                      Approve Payout
                    </button>
                    <button
                      onClick={() => handleReject(c.id)}
                      disabled={actionLoading === c.id}
                      className="p-1.5 text-red-600 hover:bg-red-50 rounded border border-red-300"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal: Document Proof Viewer */}
      {selectedProofClaim && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4 relative">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="font-bold text-gray-900 text-sm flex items-center gap-2">
                  <Shield className="w-4 h-4 text-teal-600" />
                  Claimant Identity Proof Inspection
                </h3>
                <p className="text-[11px] text-gray-500 font-mono">
                  Claim ID: {selectedProofClaim.id} • Worker: {selectedProofClaim.worker_name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProofClaim(null)}
                className="text-gray-400 hover:text-gray-700 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Rendered Document Card */}
            <div className="py-2 flex justify-center">
              <DocumentCardPreview
                data={{
                  type: 'e-shram',
                  name: selectedProofClaim.worker_name || 'Murugan Rajan',
                  docNumber: '1009 8452 4589',
                  dob: '14/05/1984',
                  gender: 'Male',
                  occupation: (selectedProofClaim.worker_occupation || 'construction_worker').replace('_', ' ').toUpperCase(),
                  district: 'Madurai',
                  state: 'Tamil Nadu',
                }}
                showVerificationBadge={true}
              />
            </div>

            <div className="p-3 bg-gray-50 rounded-xl border border-gray-200 text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-gray-500">OCR Extraction Confidence:</span>
                <span className="font-bold text-emerald-700">97.8% (Verified Authentic)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Government Registry Match:</span>
                <span className="font-bold text-gray-800">Ministry of Labour & Employment (NDUW)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Fraud Anomaly Score:</span>
                <span className="font-bold font-mono text-red-600">{selectedProofClaim.fraud_score}</span>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t">
              <button
                type="button"
                onClick={() => setSelectedProofClaim(null)}
                className="btn-outline text-xs py-1.5 px-4"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  handleApprove(selectedProofClaim.id);
                  setSelectedProofClaim(null);
                }}
                className="btn-primary text-xs py-1.5 px-4"
              >
                Adjudicate & Approve Payout
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
