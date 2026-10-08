import React, { useEffect, useState } from 'react';
import API from '../lib/api';
import { Claim } from '../types';
import { HazardBadge, StatusBadge } from '../components/Badges';
import {
  FileText, Search, Check, X, ShieldAlert,
  CreditCard, Loader2, RefreshCw
} from 'lucide-react';

export default function Claims() {
  const [claims, setClaims] = useState<Claim[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'review' | 'rejected'>('all');
  const [search, setSearch] = useState('');
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const fetchClaims = async () => {
    try {
      const res = await API.get('/claims');
      setClaims(res.data);
    } catch (err) {
      console.error('Error fetching claims:', err);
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
      console.error('Approval error:', err);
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
      console.error('Rejection error:', err);
    } finally {
      setActionLoading(null);
    }
  };

  const filteredClaims = claims.filter((c) => {
    const matchesFilter = filter === 'all' || c.status === filter;
    const matchesSearch =
      c.id.toLowerCase().includes(search.toLowerCase()) ||
      (c.worker_name && c.worker_name.toLowerCase().includes(search.toLowerCase())) ||
      (c.worker_occupation && c.worker_occupation.toLowerCase().includes(search.toLowerCase()));
    return matchesFilter && matchesSearch;
  });

  const totalAmount = claims.reduce((sum, c) => sum + (c.status === 'approved' ? c.claim_amount : 0), 0);
  const approvedCount = claims.filter(c => c.status === 'approved').length;
  const reviewCount = claims.filter(c => c.status === 'review').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <FileText className="w-6 h-6 text-teal-600" />
            Claims & Payouts Engine
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            Real-time parametric claim lifecycle tracking and automated UPI settlement
          </p>
        </div>

        <button
          onClick={() => { setLoading(true); fetchClaims(); }}
          className="btn-outline text-xs py-2 px-3 flex items-center gap-1.5 self-start md:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh Claims
        </button>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="card p-4">
          <div className="text-xs text-gray-500">Total Claims Processed</div>
          <div className="text-2xl font-bold text-gray-900 mt-1">{claims.length}</div>
        </div>
        <div className="card p-4">
          <div className="text-xs text-emerald-600 font-medium">Approved & Paid</div>
          <div className="text-2xl font-bold text-emerald-700 mt-1">{approvedCount}</div>
        </div>
        <div className="card p-4">
          <div className="text-xs text-blue-600 font-medium">Flagged for Human Review</div>
          <div className="text-2xl font-bold text-blue-700 mt-1">{reviewCount}</div>
        </div>
        <div className="card p-4">
          <div className="text-xs text-teal-600 font-medium">Total Payout Disbursed</div>
          <div className="text-2xl font-bold text-teal-700 mt-1">₹{totalAmount.toLocaleString('en-IN')}</div>
        </div>
      </div>

      {/* Table Container */}
      <div className="card space-y-4">
        {/* Filter and Search Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-4">
          <div className="flex items-center gap-1 bg-gray-100 p-1 rounded-xl text-xs font-medium">
            {(['all', 'approved', 'review', 'pending', 'rejected'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setFilter(tab)}
                className={`px-3 py-1.5 rounded-lg capitalize transition-all ${
                  filter === tab ? 'bg-white shadow-sm text-gray-900 font-bold' : 'text-gray-500 hover:text-gray-800'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <div className="relative min-w-[240px]">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by worker name, ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs border border-gray-200 rounded-lg focus:ring-2 focus:ring-teal-500 focus:outline-none"
            />
          </div>
        </div>

        {/* Claims Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50 text-gray-500 uppercase tracking-wider border-b">
              <tr>
                <th className="py-3 px-3">Claim ID</th>
                <th className="py-3 px-3">Worker & Trade</th>
                <th className="py-3 px-3">Hazard</th>
                <th className="py-3 px-3">Trigger Value</th>
                <th className="py-3 px-3">Amount</th>
                <th className="py-3 px-3">Fraud Score</th>
                <th className="py-3 px-3">Claim Status</th>
                <th className="py-3 px-3">Payout Status</th>
                <th className="py-3 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredClaims.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-gray-400">
                    No claims matching selected filters.
                  </td>
                </tr>
              ) : (
                filteredClaims.map((c) => {
                  const fraudRisk = c.fraud_score < 0.25 ? 'low' : c.fraud_score < 0.5 ? 'medium' : 'high';
                  const fraudRiskClass =
                    fraudRisk === 'low'
                      ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
                      : fraudRisk === 'medium'
                      ? 'text-amber-700 bg-amber-50 border-amber-200'
                      : 'text-red-700 bg-red-50 border-red-200 font-bold';

                  return (
                    <tr key={c.id} className="hover:bg-gray-50/80">
                      <td className="py-3 px-3 font-mono font-semibold text-gray-900">{c.id}</td>
                      <td className="py-3 px-3">
                        <div className="font-semibold text-gray-900">{c.worker_name || 'Worker'}</div>
                        <div className="text-[10px] text-gray-400 capitalize">{c.worker_occupation?.replace('_', ' ')}</div>
                      </td>
                      <td className="py-3 px-3"><HazardBadge type={c.hazard_type} /></td>
                      <td className="py-3 px-3 font-mono font-bold text-gray-800">{c.trigger_value}</td>
                      <td className="py-3 px-3 font-bold text-gray-900">₹{c.claim_amount?.toLocaleString('en-IN')}</td>
                      <td className="py-3 px-3">
                        <span className={`px-2 py-0.5 rounded text-[11px] font-mono border ${fraudRiskClass}`}>
                          {c.fraud_score}
                        </span>
                      </td>
                      <td className="py-3 px-3"><StatusBadge status={c.status} /></td>
                      <td className="py-3 px-3"><StatusBadge status={c.payout_status} /></td>
                      <td className="py-3 px-3 text-right">
                        {c.status === 'review' || c.status === 'pending' ? (
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => handleApprove(c.id)}
                              disabled={actionLoading === c.id}
                              title="Approve & Initiate UPI Payout"
                              className="p-1 text-emerald-600 hover:bg-emerald-50 rounded border border-emerald-300 transition-colors"
                            >
                              {actionLoading === c.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                            </button>
                            <button
                              onClick={() => handleReject(c.id)}
                              disabled={actionLoading === c.id}
                              title="Reject Claim"
                              className="p-1 text-red-600 hover:bg-red-50 rounded border border-red-300 transition-colors"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <span className="text-[10px] text-gray-400">Processed</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
