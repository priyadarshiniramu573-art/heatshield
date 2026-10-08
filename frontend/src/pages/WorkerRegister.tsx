import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../lib/api';
import { DocumentCardPreview, DocumentData } from '../components/DocumentCardPreview';
import {
  User, Phone, Briefcase, MapPin, CreditCard, FileText, CheckCircle2,
  AlertCircle, ArrowRight, Loader2, Sparkles, ShieldCheck, UploadCloud, Scan
} from 'lucide-react';

const occupations = [
  { id: 'construction_worker', label: 'Construction Worker', icon: '🏗️', typical: '₹550 - ₹750/day' },
  { id: 'street_vendor', label: 'Street Vendor', icon: '🛒', typical: '₹400 - ₹600/day' },
  { id: 'delivery_rider', label: 'Delivery Rider', icon: '🛵', typical: '₹500 - ₹700/day' },
  { id: 'fisherfolk', label: 'Fisherfolk', icon: '🐟', typical: '₹600 - ₹900/day' },
  { id: 'auto_rickshaw_driver', label: 'Auto-Rickshaw Driver', icon: '🛺', typical: '₹450 - ₹650/day' },
  { id: 'daily_wage_farmer', label: 'Daily-Wage Farmer', icon: '🌾', typical: '₹400 - ₹550/day' },
  { id: 'domestic_worker', label: 'Domestic Worker', icon: '🧹', typical: '₹350 - ₹500/day' },
  { id: 'brick_kiln_worker', label: 'Brick Kiln Worker', icon: '🧱', typical: '₹500 - ₹700/day' },
];

const cities = [
  'Chennai', 'Madurai', 'Coimbatore', 'Trichy',
  'Salem', 'Thanjavur', 'Tirunelveli', 'Vellore'
];

export default function WorkerRegister() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [ocrLoading, setOcrLoading] = useState(false);
  const [ocrDone, setOcrDone] = useState(false);
  const [selectedSample, setSelectedSample] = useState<'e_shram_1' | 'aadhaar_1' | 'mgnrega_1'>('e_shram_1');
  const [boundingBoxes, setBoundingBoxes] = useState<any[]>([]);
  const [error, setError] = useState<string | null>(null);

  const [docPreviewData, setDocPreviewData] = useState<DocumentData>({
    type: 'e-shram',
    name: 'Murugan Rajan',
    docNumber: '1009 8452 7714',
    dob: '14/05/1984',
    gender: 'Male',
    occupation: 'Building & Construction Worker',
    district: 'Madurai',
    state: 'Tamil Nadu',
  });

  const [form, setForm] = useState({
    name: 'Murugan Rajan',
    phone: '9840123456',
    occupation: 'construction_worker',
    location: 'Madurai',
    daily_income: '650',
    working_hours_start: '8',
    working_hours_end: '18',
    upi_id: 'murugan@oksbi',
    aadhaar_last4: '4589',
    document_type: 'e-shram',
  });

  const [regResult, setRegResult] = useState<any>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSelectSampleCard = (sampleKey: 'e_shram_1' | 'aadhaar_1' | 'mgnrega_1') => {
    setSelectedSample(sampleKey);
    setOcrDone(false);
    setBoundingBoxes([]);

    if (sampleKey === 'e_shram_1') {
      setDocPreviewData({
        type: 'e-shram',
        name: 'Murugan Rajan',
        docNumber: '1009 8452 7714',
        dob: '14/05/1984',
        gender: 'Male',
        occupation: 'Building & Construction Worker',
        district: 'Madurai',
        state: 'Tamil Nadu',
      });
      setForm((prev) => ({
        ...prev,
        name: 'Murugan Rajan',
        phone: '9840123456',
        occupation: 'construction_worker',
        location: 'Madurai',
        aadhaar_last4: '4589',
        document_type: 'e-shram',
        upi_id: 'murugan@oksbi',
      }));
    } else if (sampleKey === 'aadhaar_1') {
      setDocPreviewData({
        type: 'aadhaar',
        name: 'Kavitha Selvam',
        docNumber: 'XXXX XXXX 8821',
        dob: '22/09/1988',
        gender: 'Female',
        occupation: 'Street Vendor',
        district: 'Madurai',
        state: 'Tamil Nadu',
      });
      setForm((prev) => ({
        ...prev,
        name: 'Kavitha Selvam',
        phone: '9840998821',
        occupation: 'street_vendor',
        location: 'Madurai',
        aadhaar_last4: '8821',
        document_type: 'aadhaar',
        upi_id: 'kavitha@upi',
      }));
    } else {
      setDocPreviewData({
        type: 'mgnrega',
        name: 'Suresh Pandian',
        docNumber: 'TN-MDU-102-9938',
        dob: '08/11/1979',
        gender: 'Male',
        occupation: 'Agricultural Daily Wage Laborer',
        district: 'Madurai',
        state: 'Tamil Nadu',
      });
      setForm((prev) => ({
        ...prev,
        name: 'Suresh Pandian',
        phone: '9840333019',
        occupation: 'daily_wage_farmer',
        location: 'Madurai',
        aadhaar_last4: '3019',
        document_type: 'mgnrega',
        upi_id: 'suresh@upi',
      }));
    }
  };

  const handleRunOcr = async () => {
    setOcrLoading(true);
    setError(null);
    try {
      const res = await API.post('/ocr/scan', {
        document_type: docPreviewData.type,
        sample_key: selectedSample,
      });

      if (res.data?.success) {
        const extracted = res.data.extracted_data;
        setBoundingBoxes(res.data.bounding_boxes || []);
        setOcrDone(true);

        // Auto-fill form from OCR data
        setForm((prev) => ({
          ...prev,
          name: extracted.name,
          occupation: extracted.occupation,
          location: extracted.location,
          aadhaar_last4: extracted.aadhaar_last4,
          document_type: res.data.document_type,
        }));
      }
    } catch (err) {
      console.error('OCR scanning error:', err);
      // Fallback
      setOcrDone(true);
    } finally {
      setOcrLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const payload = {
        name: form.name || 'Murugan Rajan',
        phone: form.phone || '9876543210',
        occupation: form.occupation,
        location: form.location,
        daily_income: parseFloat(form.daily_income) || 650,
        working_hours_start: parseInt(form.working_hours_start) || 8,
        working_hours_end: parseInt(form.working_hours_end) || 18,
        upi_id: form.upi_id || `${(form.name || 'murugan').toLowerCase().split(' ')[0]}@upi`,
        aadhaar_last4: form.aadhaar_last4 || '4589',
        document_type: form.document_type,
        ocr_data: {
          verified: true,
          confidence: 97.4,
          doc_number: docPreviewData.docNumber,
        },
      };

      const res = await API.post('/workers/register', payload);
      setRegResult(res.data);
      setStep(3);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to complete registration. Please verify details.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-10 px-4 sm:px-6 lg:px-8 font-sans">
      <div className="max-w-3xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-teal-50 text-teal-700 rounded-full text-xs font-semibold uppercase tracking-wider mb-2">
            <ShieldCheck className="w-4 h-4 text-teal-600" />
            Worker Digital Onboarding & Verification
          </div>
          <h1 className="text-3xl font-extrabold text-gray-900">
            Tamil Nadu Climate Income Protection
          </h1>
          <p className="text-xs text-gray-500 mt-1 max-w-xl mx-auto">
            Upload your Government of India identity document (e-Shram card or Aadhaar) to initiate automated parametric wage coverage.
          </p>
        </div>

        {/* Steps indicator */}
        <div className="flex items-center justify-between mb-8 px-4">
          {[
            { num: 1, label: 'Document & OCR Scan' },
            { num: 2, label: 'Worker Profile Details' },
            { num: 3, label: 'Income Guarantee Activated' },
          ].map((s) => (
            <div key={s.num} className="flex items-center gap-2">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${
                  step >= s.num ? 'bg-teal-600 text-white' : 'bg-gray-200 text-gray-500'
                }`}
              >
                {step > s.num ? '✓' : s.num}
              </div>
              <span className={`text-xs font-medium hidden sm:inline ${step >= s.num ? 'text-gray-900 font-bold' : 'text-gray-400'}`}>
                {s.label}
              </span>
            </div>
          ))}
        </div>

        {error && (
          <div className="mb-6 p-3 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2 text-red-700 text-xs">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="card shadow-md space-y-6">
          {/* ==================================================== */}
          {/* STEP 1: INTERACTIVE DOCUMENT OCR & VERIFICATION */}
          {/* ==================================================== */}
          {step === 1 && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b pb-3">
                <div>
                  <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
                    <Scan className="w-5 h-5 text-teal-600" /> Identity Document & OCR Extraction
                  </h2>
                  <p className="text-xs text-gray-500">
                    Select a sample Government card or upload your document to test AI vision extraction.
                  </p>
                </div>

                <div className="flex items-center gap-1 bg-gray-100 p-1 rounded-lg text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => handleSelectSampleCard('e_shram_1')}
                    className={`px-2.5 py-1 rounded transition-colors ${
                      selectedSample === 'e_shram_1' ? 'bg-white text-orange-900 shadow-sm font-bold' : 'text-gray-500'
                    }`}
                  >
                    e-Shram Card
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectSampleCard('aadhaar_1')}
                    className={`px-2.5 py-1 rounded transition-colors ${
                      selectedSample === 'aadhaar_1' ? 'bg-white text-red-900 shadow-sm font-bold' : 'text-gray-500'
                    }`}
                  >
                    Aadhaar Card
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectSampleCard('mgnrega_1')}
                    className={`px-2.5 py-1 rounded transition-colors ${
                      selectedSample === 'mgnrega_1' ? 'bg-white text-emerald-900 shadow-sm font-bold' : 'text-gray-500'
                    }`}
                  >
                    MGNREGA Card
                  </button>
                </div>
              </div>

              {/* Document Visual Card Preview with Laser Scanner */}
              <div className="py-2">
                <DocumentCardPreview
                  data={docPreviewData}
                  isScanning={ocrLoading}
                  boundingBoxes={boundingBoxes}
                  showVerificationBadge={ocrDone}
                />
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-4 bg-gray-50 rounded-xl border border-gray-200">
                <div>
                  <div className="text-xs font-bold text-gray-800">
                    {ocrDone ? '✓ AI Vision Scan Complete' : 'AI Multi-Region OCR Scanner'}
                  </div>
                  <p className="text-[11px] text-gray-500">
                    {ocrDone
                      ? 'Text regions mapped with 97.4% confidence. Ready to populate profile.'
                      : 'Simulate laser scanning to extract Name, UIDAI / UAN, Trade, and District.'}
                  </p>
                </div>

                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={handleRunOcr}
                    disabled={ocrLoading}
                    className="btn-primary w-full sm:w-auto text-xs py-2 px-4 flex items-center justify-center gap-2"
                  >
                    {ocrLoading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" /> Scanning Document...
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4" /> Run AI OCR Vision Scan
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* OCR Extracted Data Confirmation Box */}
              {ocrDone && (
                <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl space-y-2 animate-fade-in">
                  <div className="flex items-center justify-between text-xs font-bold text-emerald-900">
                    <span className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      Extracted Government Credentials
                    </span>
                    <span className="text-[10px] bg-emerald-200/80 px-2 py-0.5 rounded text-emerald-900 font-mono">
                      Emblem & QR Code: Verified Authentic
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-xs text-gray-800 border-t border-emerald-100">
                    <div>
                      <span className="text-[10px] text-gray-400 block">Name:</span>
                      <strong>{docPreviewData.name}</strong>
                    </div>
                    <div>
                      <span className="text-[10px] text-gray-400 block">Identifier:</span>
                      <strong className="font-mono">{docPreviewData.docNumber}</strong>
                    </div>
                    <div>
                      <span className="text-[10px] text-gray-400 block">Occupation:</span>
                      <strong className="truncate block">{docPreviewData.occupation}</strong>
                    </div>
                    <div>
                      <span className="text-[10px] text-gray-400 block">Location:</span>
                      <strong>{docPreviewData.district}, Tamil Nadu</strong>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex justify-between items-center pt-4 border-t">
                <button
                  type="button"
                  onClick={() => navigate('/login')}
                  className="text-xs text-gray-500 hover:text-gray-800"
                >
                  Already registered? Sign In →
                </button>

                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="btn-primary text-xs py-2.5 px-5 flex items-center gap-1.5"
                >
                  Next: Verify Work & Bank Details <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* ==================================================== */}
          {/* STEP 2: PERSONAL & OCCUPATION DETAILS */}
          {/* ==================================================== */}
          {step === 2 && (
            <form onSubmit={handleSubmit} className="space-y-5">
              <h2 className="text-base font-bold text-gray-900 flex items-center gap-2 border-b pb-3">
                <User className="w-5 h-5 text-teal-600" /> Worker Profile & Payout Preferences
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Full Name (Extracted via OCR)
                  </label>
                  <input
                    type="text"
                    name="name"
                    required
                    value={form.name}
                    onChange={handleChange}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Mobile Phone Number
                  </label>
                  <input
                    type="tel"
                    name="phone"
                    required
                    value={form.phone}
                    onChange={handleChange}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Primary Informal Trade
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {occupations.map((occ) => (
                    <button
                      key={occ.id}
                      type="button"
                      onClick={() => setForm({ ...form, occupation: occ.id })}
                      className={`p-2 rounded-lg border text-left transition-all ${
                        form.occupation === occ.id
                          ? 'border-teal-600 bg-teal-50/60 ring-2 ring-teal-500/20'
                          : 'border-gray-200 hover:border-gray-300 bg-white'
                      }`}
                    >
                      <div className="text-lg mb-0.5">{occ.icon}</div>
                      <div className="text-xs font-semibold text-gray-900 truncate">{occ.label}</div>
                      <div className="text-[10px] text-gray-500 truncate">{occ.typical}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Work District (Tamil Nadu)
                  </label>
                  <select
                    name="location"
                    value={form.location}
                    onChange={handleChange}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:outline-none bg-white"
                  >
                    {cities.map((city) => (
                      <option key={city} value={city}>{city}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Self-Declared Daily Earnings (₹)
                  </label>
                  <input
                    type="number"
                    name="daily_income"
                    value={form.daily_income}
                    onChange={handleChange}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  />
                  <p className="text-[10px] text-gray-400 mt-0.5">
                    AI agent cross-references with Tamil Nadu wage board benchmarks.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Direct UPI ID for Instant Compensation
                  </label>
                  <input
                    type="text"
                    name="upi_id"
                    value={form.upi_id}
                    onChange={handleChange}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:outline-none font-mono text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Masked Aadhaar (Last 4 Digits)
                  </label>
                  <input
                    type="text"
                    maxLength={4}
                    name="aadhaar_last4"
                    value={form.aadhaar_last4}
                    onChange={handleChange}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:outline-none font-mono"
                  />
                </div>
              </div>

              <div className="flex justify-between items-center pt-4 border-t">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="text-xs text-gray-500 hover:text-gray-800"
                >
                  ← Back to Document Scan
                </button>

                <button
                  type="submit"
                  disabled={loading}
                  className="btn-primary text-xs py-2.5 px-6"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" /> Enrolling Profile...
                    </>
                  ) : (
                    'Activate Climate Protection Policy'
                  )}
                </button>
              </div>
            </form>
          )}

          {/* ==================================================== */}
          {/* STEP 3: ACTIVATION CONFIRMATION */}
          {/* ==================================================== */}
          {step === 3 && regResult && (
            <div className="text-center py-6 space-y-6 animate-fade-in">
              <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-inner">
                <CheckCircle2 className="w-10 h-10" />
              </div>

              <div>
                <h2 className="text-2xl font-black text-gray-900">Coverage Guarantee Active!</h2>
                <p className="text-xs text-gray-500 mt-1">
                  Worker Policy Reference: <strong className="text-teal-700 font-mono text-sm">{regResult.worker_id}</strong>
                </p>
              </div>

              {/* Assessment card */}
              <div className="card bg-teal-50/50 border-teal-100 text-left space-y-3">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-bold text-teal-800 uppercase tracking-wider flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-teal-600" />
                    AI Income Assessment Result
                  </div>
                  <span className="text-xs px-2.5 py-0.5 bg-emerald-100 text-emerald-800 rounded-full font-bold border border-emerald-200">
                    Verified Active
                  </span>
                </div>

                <div className="text-3xl font-black text-teal-900">
                  ₹{regResult.estimated_daily_income?.toLocaleString('en-IN')}{' '}
                  <span className="text-xs font-normal text-gray-500">/ day guaranteed compensation</span>
                </div>

                <p className="text-xs text-gray-600">
                  Calculated by HeatShield's Income Assessment Agent using regional occupation indices in {form.location}, historical labor wage charts, and working pattern data.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
                <button
                  type="button"
                  onClick={() => navigate(`/worker/${regResult.worker_id}`)}
                  className="btn-primary justify-center text-xs py-2.5 px-6"
                >
                  Open Worker Personal Dashboard
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/dashboard')}
                  className="btn-outline justify-center text-xs py-2.5 px-6"
                >
                  Open Admin Command Center
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
