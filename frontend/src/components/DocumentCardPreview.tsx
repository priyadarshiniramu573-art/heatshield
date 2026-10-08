import React from 'react';
import { ShieldCheck, QrCode, CheckCircle2, Sparkles, Building2 } from 'lucide-react';

export interface DocumentData {
  type: 'e-shram' | 'aadhaar' | 'mgnrega';
  name: string;
  docNumber: string;
  dob: string;
  gender: string;
  occupation: string;
  district: string;
  state: string;
  photoUrl?: string;
}

interface DocumentCardPreviewProps {
  data: DocumentData;
  isScanning?: boolean;
  boundingBoxes?: Array<{ x: number; y: number; w: number; h: number; label: string; text: string }>;
  showVerificationBadge?: boolean;
}

export function DocumentCardPreview({
  data,
  isScanning = false,
  boundingBoxes = [],
  showVerificationBadge = true,
}: DocumentCardPreviewProps) {
  return (
    <div className="relative w-full max-w-md mx-auto aspect-[1.58/1] rounded-2xl shadow-xl overflow-hidden border border-gray-300 font-sans select-none transition-all duration-300">
      {/* Laser Scanning Line Animation */}
      {isScanning && (
        <div className="absolute inset-0 pointer-events-none z-30 overflow-hidden">
          <div className="w-full h-1 bg-gradient-to-r from-transparent via-cyan-400 to-transparent shadow-[0_0_15px_#22d3ee] animate-[scan_2s_ease-in-out_infinite]" />
          <div className="absolute inset-0 bg-cyan-400/5 backdrop-brightness-110" />
        </div>
      )}

      {/* OCR Detected Bounding Boxes */}
      {boundingBoxes.map((box, idx) => (
        <div
          key={idx}
          className="absolute border-2 border-cyan-400 bg-cyan-400/20 rounded z-20 pointer-events-none transition-all duration-300"
          style={{
            left: `${box.x}%`,
            top: `${box.y}%`,
            width: `${box.w}%`,
            height: `${box.h}%`,
          }}
        >
          <span className="absolute -top-4 left-0 bg-cyan-600 text-white text-[8px] font-bold px-1 rounded shadow-sm whitespace-nowrap">
            {box.label}: {box.text}
          </span>
        </div>
      ))}

      {/* ---------------------------------------------------- */}
      {/* 1. E-SHRAM CARD TEMPLATE */}
      {/* ---------------------------------------------------- */}
      {data.type === 'e-shram' && (
        <div className="w-full h-full bg-gradient-to-br from-[#fff7ed] via-[#ffedd5] to-[#fed7aa] p-3 flex flex-col justify-between text-gray-900 border-4 border-amber-500/80">
          {/* Header */}
          <div className="flex items-center justify-between border-b-2 border-orange-500 pb-1">
            <div className="flex items-center gap-1.5">
              <div className="w-6 h-6 rounded-full bg-amber-600 text-white flex items-center justify-center font-bold text-[10px] shadow-sm">
                🇮🇳
              </div>
              <div>
                <div className="text-[10px] font-black uppercase tracking-wider text-orange-950 leading-tight">
                  Ministry of Labour & Employment
                </div>
                <div className="text-[8px] font-bold text-orange-800">
                  Government of India • e-SHRAM Card
                </div>
              </div>
            </div>

            <div className="text-right">
              <span className="text-[9px] font-black text-amber-900 bg-amber-200/80 px-1.5 py-0.5 rounded border border-amber-300">
                TAMIL NADU
              </span>
            </div>
          </div>

          {/* Body Content */}
          <div className="flex items-center gap-3 my-auto pt-1">
            {/* Worker Photo */}
            <div className="w-20 h-24 rounded-lg bg-white border-2 border-amber-400 shadow-md overflow-hidden flex flex-col items-center justify-center flex-shrink-0 relative">
              <div className="w-12 h-12 rounded-full bg-amber-200 flex items-center justify-center text-xl">
                👷🏽‍♂️
              </div>
              <div className="text-[8px] font-black text-gray-600 mt-1">VERIFIED</div>
              <div className="absolute bottom-0 inset-x-0 bg-emerald-600 text-white text-[7px] text-center font-bold py-0.5">
                ACTIVE
              </div>
            </div>

            {/* Extracted Details */}
            <div className="flex-1 space-y-1 text-[11px] leading-tight">
              <div>
                <div className="text-[8px] text-gray-500 font-semibold uppercase">Name / பெயர்</div>
                <div className="font-extrabold text-sm text-gray-900">{data.name}</div>
              </div>

              <div className="grid grid-cols-2 gap-1 text-[10px]">
                <div>
                  <span className="text-gray-500 text-[8px] block">DOB / பிறந்த தேதி</span>
                  <span className="font-bold">{data.dob}</span>
                </div>
                <div>
                  <span className="text-gray-500 text-[8px] block">Gender / பாலினம்</span>
                  <span className="font-bold">{data.gender}</span>
                </div>
              </div>

              <div>
                <span className="text-gray-500 text-[8px] block">Primary Occupation / தொழில்</span>
                <span className="font-bold text-orange-950 truncate block text-[10px]">
                  {data.occupation}
                </span>
              </div>
            </div>

            {/* QR Code Matrix */}
            <div className="w-16 h-16 bg-white p-1 rounded-lg border border-amber-300 flex flex-col items-center justify-center flex-shrink-0 shadow-sm">
              <QrCode className="w-12 h-12 text-gray-900" />
              <span className="text-[6px] font-mono text-gray-500 mt-0.5">e-Gov Secure</span>
            </div>
          </div>

          {/* Footer with Universal Account Number (UAN) */}
          <div className="border-t-2 border-orange-400 pt-1 flex items-center justify-between bg-orange-500/10 -mx-3 -mb-3 px-3 py-1.5">
            <div>
              <span className="text-[8px] text-gray-600 uppercase font-semibold">Universal Account Number (UAN)</span>
              <div className="text-xs font-mono font-black tracking-widest text-orange-950">
                {data.docNumber || '1009 8452 7714'}
              </div>
            </div>

            {showVerificationBadge && (
              <div className="flex items-center gap-1 text-[9px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full border border-emerald-300">
                <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                OCR Match 98.4%
              </div>
            )}
          </div>
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* 2. AADHAAR CARD TEMPLATE */}
      {/* ---------------------------------------------------- */}
      {data.type === 'aadhaar' && (
        <div className="w-full h-full bg-white p-3 flex flex-col justify-between text-gray-900 border-4 border-gray-200">
          {/* Header Tricolor */}
          <div>
            <div className="flex items-center justify-between border-b pb-1">
              <div className="flex items-center gap-1.5">
                <span className="text-base">🏛️</span>
                <div>
                  <div className="text-[10px] font-bold text-red-600 uppercase leading-none">
                    Government of India
                  </div>
                  <div className="text-[8px] font-bold text-gray-700 leading-tight">
                    Unique Identification Authority of India
                  </div>
                </div>
              </div>
              <div className="text-right">
                <div className="text-[10px] font-bold text-red-600 uppercase">ஆதார்</div>
                <div className="text-[8px] font-bold text-gray-600">Aadhaar</div>
              </div>
            </div>
            <div className="h-0.5 bg-gradient-to-r from-orange-500 via-white to-green-600 mt-0.5" />
          </div>

          {/* Body */}
          <div className="flex items-center gap-3 my-auto">
            {/* Photo */}
            <div className="w-20 h-24 rounded bg-gray-100 border border-gray-300 shadow-inner overflow-hidden flex flex-col items-center justify-center flex-shrink-0">
              <div className="w-12 h-12 rounded-full bg-gray-200 flex items-center justify-center text-xl">
                👩🏽
              </div>
              <div className="text-[7px] text-gray-400 mt-2 font-mono">ENROLLED</div>
            </div>

            {/* Info */}
            <div className="flex-1 space-y-1 text-xs">
              <div>
                <div className="font-extrabold text-sm text-gray-900">{data.name}</div>
                <div className="text-[9px] text-gray-500">{data.name} (தமிழ்)</div>
              </div>
              <div className="text-[10px] text-gray-700">
                <strong>பிறந்த தேதி / DOB:</strong> {data.dob}
              </div>
              <div className="text-[10px] text-gray-700">
                <strong>பாலினம் / Gender:</strong> {data.gender}
              </div>
              <div className="text-[9px] text-gray-500 truncate">
                Address: {data.district}, Tamil Nadu - 625001
              </div>
            </div>

            {/* QR */}
            <div className="w-16 h-16 border border-gray-300 p-1 rounded flex items-center justify-center flex-shrink-0">
              <QrCode className="w-12 h-12 text-gray-800" />
            </div>
          </div>

          {/* Aadhaar Number Bar */}
          <div className="border-t border-gray-200 pt-1 text-center bg-gray-50 -mx-3 -mb-3 py-1.5">
            <div className="text-sm font-mono font-black tracking-widest text-red-700">
              XXXX XXXX {data.docNumber?.slice(-4) || '8821'}
            </div>
            <div className="text-[8px] text-gray-500">
              ஆதார் - சாமானிய மனிதனின் அடையாளம் / Aadhaar - Proof of Identity
            </div>
          </div>
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* 3. MGNREGA JOB CARD TEMPLATE */}
      {/* ---------------------------------------------------- */}
      {data.type === 'mgnrega' && (
        <div className="w-full h-full bg-gradient-to-br from-emerald-50 via-green-50 to-emerald-100 p-3 flex flex-col justify-between text-gray-900 border-4 border-emerald-600">
          <div className="flex items-center justify-between border-b-2 border-emerald-600 pb-1">
            <div className="flex items-center gap-1.5">
              <Building2 className="w-5 h-5 text-emerald-800" />
              <div>
                <div className="text-[10px] font-black uppercase text-emerald-950">
                  MGNREGA Rural Employment Scheme
                </div>
                <div className="text-[8px] text-emerald-700 font-bold">
                  Department of Rural Development, Tamil Nadu
                </div>
              </div>
            </div>
            <span className="text-[9px] font-bold bg-emerald-200 text-emerald-900 px-1.5 py-0.5 rounded">
              JOB CARD
            </span>
          </div>

          <div className="flex items-center gap-3 my-auto">
            <div className="w-20 h-24 rounded bg-white border border-emerald-300 shadow-sm flex flex-col items-center justify-center flex-shrink-0">
              <div className="w-12 h-12 rounded-full bg-emerald-100 flex items-center justify-center text-xl">
                👨🏽‍🌾
              </div>
              <span className="text-[7px] text-emerald-800 font-bold mt-1">REGISTERED</span>
            </div>

            <div className="flex-1 space-y-1 text-xs">
              <div className="font-extrabold text-sm text-emerald-950">{data.name}</div>
              <div className="text-[10px] text-gray-600">
                <strong>Card No:</strong> {data.docNumber || 'TN-MDU-102-9938'}
              </div>
              <div className="text-[10px] text-gray-600">
                <strong>Gram Panchayat:</strong> {data.district} Rural Block
              </div>
              <div className="text-[10px] text-gray-600">
                <strong>Category:</strong> Unskilled Informal Wage Worker
              </div>
            </div>

            <QrCode className="w-14 h-14 text-emerald-900 flex-shrink-0" />
          </div>

          <div className="border-t border-emerald-300 pt-1 flex items-center justify-between -mx-3 -mb-3 bg-emerald-600/10 px-3 py-1.5">
            <span className="text-[9px] font-mono font-bold text-emerald-900">
              {data.docNumber || 'TN-MDU-102-9938'}
            </span>
            <span className="text-[9px] font-bold text-emerald-800 flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Tamper-Proof Hash Verified
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
