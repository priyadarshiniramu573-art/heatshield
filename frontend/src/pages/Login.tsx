import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../lib/api';
import {
  Flame, Shield, Lock, Phone, User, ArrowRight, CheckCircle2,
  Building2, Sparkles, Loader2, KeyRound, AlertCircle
} from 'lucide-react';

export default function Login() {
  const navigate = useNavigate();
  const [role, setRole] = useState<'worker' | 'admin'>('worker');

  // Worker Form State
  const [workerIdentifier, setWorkerIdentifier] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');

  // Admin Form State
  const [adminEmail, setAdminEmail] = useState('admin@heatshield.gov.in');
  const [adminPassword, setAdminPassword] = useState('••••••••••••');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSendOtp = () => {
    if (!workerIdentifier.trim()) {
      setError('Please enter your mobile phone number, Aadhaar, or Worker ID.');
      return;
    }
    setError(null);
    setOtpSent(true);
    setOtp('4821'); // Simulated OTP auto-fill for frictionless demo
  };

  const handleWorkerLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await API.post('/auth/login', {
        role: 'worker',
        identifier: workerIdentifier || 'HSW-00001',
      });
      if (res.data?.success) {
        localStorage.setItem('heatshield_auth', JSON.stringify(res.data));
        const workerId = res.data?.worker?.id || 'HSW-00001';
        navigate(`/worker/${workerId}`);
      }
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Login failed. Please verify credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await API.post('/auth/login', {
        role: 'admin',
        email: adminEmail,
      });
      if (res.data?.success) {
        localStorage.setItem('heatshield_auth', JSON.stringify(res.data));
        navigate('/dashboard');
      }
    } catch (err: any) {
      setError('Admin verification failed. Please check credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemoWorker = async (workerId = 'HSW-00001') => {
    setLoading(true);
    setError(null);
    try {
      const res = await API.post('/auth/login', {
        role: 'worker',
        identifier: workerId,
      });
      if (res.data?.success) {
        localStorage.setItem('heatshield_auth', JSON.stringify(res.data));
        navigate(`/worker/${workerId}`);
      }
    } catch (err) {
      navigate('/worker/HSW-00001');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemoAdmin = async () => {
    setLoading(true);
    try {
      const res = await API.post('/auth/login', {
        role: 'admin',
        email: 'admin@heatshield.gov.in',
      });
      localStorage.setItem('heatshield_auth', JSON.stringify(res.data));
      navigate('/dashboard');
    } catch (err) {
      navigate('/dashboard');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8 font-sans">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div
          onClick={() => navigate('/')}
          className="inline-flex items-center gap-2.5 cursor-pointer mb-3"
        >
          <div className="w-10 h-10 bg-teal-600 rounded-xl flex items-center justify-center text-white shadow-md">
            <Flame className="w-6 h-6" />
          </div>
          <span className="text-2xl font-black text-gray-900 tracking-tight">HeatShield</span>
        </div>
        <h2 className="text-xl font-extrabold text-gray-900">
          Climate Protection Platform Portal
        </h2>
        <p className="text-xs text-gray-500 mt-1">
          Sign in to access your worker income protection or administration command center
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-lg px-4">
        <div className="card shadow-lg border-gray-200">
          {/* Role Tabs */}
          <div className="flex border-b border-gray-200 -mx-6 -mt-6 mb-6 bg-gray-50/70 rounded-t-xl overflow-hidden p-1 gap-1">
            <button
              type="button"
              onClick={() => { setRole('worker'); setError(null); }}
              className={`flex-1 py-3 text-xs font-bold flex items-center justify-center gap-2 rounded-lg transition-all ${
                role === 'worker'
                  ? 'bg-white text-teal-800 shadow-sm'
                  : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              <User className="w-4 h-4 text-teal-600" />
              Informal Worker Login
            </button>

            <button
              type="button"
              onClick={() => { setRole('admin'); setError(null); }}
              className={`flex-1 py-3 text-xs font-bold flex items-center justify-center gap-2 rounded-lg transition-all ${
                role === 'admin'
                  ? 'bg-white text-teal-800 shadow-sm'
                  : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              <Building2 className="w-4 h-4 text-blue-600" />
              Officer / Admin Portal
            </button>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2 text-red-700 text-xs">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* ---------------------------------------------------- */}
          {/* WORKER LOGIN FORM */}
          {/* ---------------------------------------------------- */}
          {role === 'worker' && (
            <form onSubmit={handleWorkerLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Registered Mobile / e-Shram / Worker ID
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    placeholder="e.g. 9840123456 or HSW-00001"
                    value={workerIdentifier}
                    onChange={(e) => setWorkerIdentifier(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  />
                </div>
                <p className="text-[10px] text-gray-400 mt-1">
                  Enter your mobile number linked with Aadhaar or e-Shram database.
                </p>
              </div>

              {!otpSent ? (
                <button
                  type="button"
                  onClick={handleSendOtp}
                  className="w-full py-2.5 px-4 bg-teal-50 hover:bg-teal-100 text-teal-700 font-bold rounded-lg text-xs border border-teal-200 transition-colors flex items-center justify-center gap-1.5"
                >
                  <KeyRound className="w-4 h-4" />
                  Request Verification OTP
                </button>
              ) : (
                <div className="space-y-3 p-3 bg-teal-50/50 rounded-xl border border-teal-200 animate-fade-in">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-teal-900">Enter OTP Code</span>
                    <span className="text-[10px] text-emerald-600 font-bold">Auto-filled: 4821</span>
                  </div>
                  <input
                    type="text"
                    maxLength={6}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    className="w-full text-center tracking-widest font-mono font-bold text-lg py-1.5 border border-teal-300 rounded-lg bg-white"
                  />
                  <button
                    type="submit"
                    disabled={loading}
                    className="btn-primary w-full justify-center text-xs py-2.5"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" /> Verifying...
                      </>
                    ) : (
                      'Verify & Open Worker Portal'
                    )}
                  </button>
                </div>
              )}

              {/* 1-Click Demo Worker Login Buttons */}
              <div className="pt-4 border-t border-gray-100 space-y-2">
                <div className="text-[11px] font-bold text-gray-500 uppercase tracking-wider text-center">
                  Instant Hackathon Demo Login
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleQuickDemoWorker('HSW-00001')}
                    className="p-2 bg-gray-50 hover:bg-teal-50 border rounded-lg text-left transition-colors text-xs"
                  >
                    <div className="font-bold text-gray-900">Murugan Rajan</div>
                    <div className="text-[10px] text-gray-500">Construction • Madurai</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickDemoWorker('HSW-00002')}
                    className="p-2 bg-gray-50 hover:bg-teal-50 border rounded-lg text-left transition-colors text-xs"
                  >
                    <div className="font-bold text-gray-900">Kavitha Selvam</div>
                    <div className="text-[10px] text-gray-500">Street Vendor • Chennai</div>
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* ---------------------------------------------------- */}
          {/* ADMIN LOGIN FORM */}
          {/* ---------------------------------------------------- */}
          {role === 'admin' && (
            <form onSubmit={handleAdminLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Official Email Address
                </label>
                <input
                  type="email"
                  required
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Officer Security Token
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn-primary w-full justify-center text-xs py-2.5"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Authenticating...
                  </>
                ) : (
                  'Sign In to Admin Command Center'
                )}
              </button>

              <div className="pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={handleQuickDemoAdmin}
                  className="w-full p-2.5 bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-900 font-bold rounded-lg text-xs flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Sparkles className="w-4 h-4 text-blue-600" />
                  1-Click Demo Climate Officer Login
                </button>
              </div>
            </form>
          )}

          <div className="mt-6 text-center text-xs text-gray-500 space-y-2">
            <div>
              Don't have an informal worker account yet?{' '}
              <button
                type="button"
                onClick={() => navigate('/register')}
                className="text-teal-600 font-bold hover:underline"
              >
                Register with e-Shram / Aadhaar →
              </button>
            </div>
            <div>
              <button
                type="button"
                onClick={() => navigate('/landing')}
                className="text-gray-400 hover:text-gray-700 font-medium hover:underline text-[11px]"
              >
                Explore Public Landing Page →
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
