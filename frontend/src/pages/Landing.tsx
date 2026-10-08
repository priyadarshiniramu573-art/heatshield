import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Flame, Shield, Zap, Clock, Users, MapPin, ArrowRight, CheckCircle, ChevronRight } from 'lucide-react';

const features = [
  { icon: Zap, title: 'Real-time Weather Monitoring', desc: 'IMD & Open-Meteo data streams continuously monitor heat index, rainfall, and wind speed across Tamil Nadu.' },
  { icon: Shield, title: 'AI Fraud Detection', desc: 'Multi-signal fraud analysis checks location proximity, claim frequency, and suspicious patterns automatically.' },
  { icon: Clock, title: 'Instant Payouts', desc: 'Once a trigger activates, eligible workers receive compensation via UPI within minutes — no paperwork.' },
  { icon: Users, title: 'Transparent Coverage', desc: 'Parametric rules are predefined and public. Workers know exactly what conditions trigger their protection.' },
];

const steps = [
  { n: '01', title: 'Register', desc: 'Create worker profile with OCR document verification' },
  { n: '02', title: 'Income Assessment', desc: 'AI estimates daily income by occupation & location' },
  { n: '03', title: 'Weather Monitoring', desc: 'Real-time climate data tracked across Tamil Nadu' },
  { n: '04', title: 'Trigger Activated', desc: 'Parametric rules auto-detect qualifying events' },
  { n: '05', title: 'Fraud Check', desc: 'Multi-signal AI validation in under 1 second' },
  { n: '06', title: 'UPI Payout', desc: 'Compensation deposited automatically to UPI' },
];

const stats = [
  { value: '50,000+', label: 'Workers Protected' },
  { value: '₹2.5Cr+', label: 'Total Paid Out' },
  { value: '< 2 min', label: 'Avg Payout Time' },
  { value: '99.2%', label: 'Fraud-Free Claims' },
];

export default function Landing() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen font-sans">
      {/* Hero */}
      <div className="relative bg-[#1e3a5f] text-white overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-[#1e3a5f] via-[#0d4a7f] to-[#0d9488] opacity-90" />
        <div className="absolute inset-0 opacity-5">
          <div className="absolute top-10 left-10 w-64 h-64 rounded-full bg-white blur-3xl" />
          <div className="absolute bottom-10 right-10 w-96 h-96 rounded-full bg-teal-400 blur-3xl" />
        </div>
        <div className="relative max-w-6xl mx-auto px-6 py-20">
          {/* Nav */}
          <nav className="flex items-center justify-between mb-16">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-teal-500 rounded-xl flex items-center justify-center">
                <Flame className="w-6 h-6 text-white" />
              </div>
              <span className="text-xl font-bold">HeatShield</span>
            </div>
            <div className="flex items-center gap-3">
              <button onClick={() => navigate('/login')} className="text-sm text-teal-200 hover:text-white font-medium transition-colors">Sign In</button>
              <button onClick={() => navigate('/register')} className="text-sm bg-white/10 hover:bg-white/20 px-3.5 py-1.5 rounded-lg text-white font-medium transition-colors">Register</button>
              <button onClick={() => navigate('/dashboard')} className="bg-teal-500 hover:bg-teal-400 text-white px-4 py-1.5 rounded-lg text-sm font-semibold shadow-md transition-colors">Command Center</button>
            </div>
          </nav>

          {/* Hero content */}
          <div className="text-center max-w-4xl mx-auto">
            <div className="inline-flex items-center gap-2 bg-teal-500/20 border border-teal-400/30 rounded-full px-4 py-1.5 text-sm text-teal-300 mb-6">
              <span className="w-2 h-2 rounded-full bg-teal-400 animate-pulse" />
              AI-powered climate income protection
            </div>
            <h1 className="text-5xl md:text-6xl font-bold leading-tight mb-6">
              Protecting Income<br />
              <span className="text-teal-400">Against Climate Risk</span>
            </h1>
            <p className="text-xl text-blue-200 mb-10 max-w-2xl mx-auto">
              HeatShield automatically compensates daily-wage workers when extreme heat, heavy rainfall, or cyclones prevent them from earning their livelihood.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <button
                onClick={() => navigate('/register')}
                className="flex items-center justify-center gap-2 bg-teal-500 hover:bg-teal-400 text-white px-8 py-4 rounded-xl font-semibold text-lg transition-colors"
              >
                Register as Worker <ArrowRight className="w-5 h-5" />
              </button>
              <button
                onClick={() => navigate('/dashboard')}
                className="flex items-center justify-center gap-2 border border-white/30 hover:bg-white/10 text-white px-8 py-4 rounded-xl font-semibold text-lg transition-colors"
              >
                View Dashboard <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Climate visual */}
          <div className="mt-16 grid grid-cols-3 gap-4 max-w-2xl mx-auto">
            {[
              { label: 'Heat Index', value: '43.2°C', color: 'bg-red-500/20 border-red-400/30', text: 'text-red-300' },
              { label: 'Rainfall', value: '85mm/hr', color: 'bg-blue-500/20 border-blue-400/30', text: 'text-blue-300' },
              { label: 'Wind Speed', value: '120 km/h', color: 'bg-purple-500/20 border-purple-400/30', text: 'text-purple-300' },
            ].map(item => (
              <div key={item.label} className={`${item.color} border rounded-xl p-4 text-center`}>
                <div className={`text-2xl font-bold ${item.text}`}>{item.value}</div>
                <div className="text-xs text-white/60 mt-1">{item.label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="bg-teal-600 text-white py-8">
        <div className="max-w-6xl mx-auto px-6 grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
          {stats.map(s => (
            <div key={s.label}>
              <div className="text-2xl font-bold">{s.value}</div>
              <div className="text-sm text-teal-100 mt-1">{s.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Features */}
      <div className="max-w-6xl mx-auto px-6 py-20">
        <h2 className="text-3xl font-bold text-center text-gray-900 mb-4">Why HeatShield?</h2>
        <p className="text-center text-gray-500 mb-12">Built for the 450 million informal workers whose livelihoods are at the mercy of climate change.</p>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map(f => (
            <div key={f.title} className="card hover:shadow-md transition-shadow">
              <div className="w-12 h-12 bg-teal-100 rounded-xl flex items-center justify-center mb-4">
                <f.icon className="w-6 h-6 text-teal-600" />
              </div>
              <h3 className="font-semibold text-gray-900 mb-2">{f.title}</h3>
              <p className="text-sm text-gray-500">{f.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* How it works */}
      <div className="bg-gray-100 py-20">
        <div className="max-w-6xl mx-auto px-6">
          <h2 className="text-3xl font-bold text-center text-gray-900 mb-4">How It Works</h2>
          <p className="text-center text-gray-500 mb-12">From registration to payout in minutes — fully automated.</p>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {steps.map((step, i) => (
              <div key={step.n} className="relative">
                <div className="card text-center">
                  <div className="text-teal-600 font-bold text-lg mb-2">{step.n}</div>
                  <h3 className="font-semibold text-gray-900 text-sm mb-1">{step.title}</h3>
                  <p className="text-xs text-gray-500">{step.desc}</p>
                </div>
                {i < steps.length - 1 && (
                  <div className="hidden lg:block absolute top-1/2 -right-2 transform -translate-y-1/2 text-gray-300">
                    <ChevronRight className="w-4 h-4" />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Workers covered */}
      <div className="max-w-6xl mx-auto px-6 py-20">
        <h2 className="text-3xl font-bold text-center text-gray-900 mb-4">Who We Protect</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { emoji: '🏗️', title: 'Construction Workers', desc: 'Exposed to extreme heat for 8-10 hours daily' },
            { emoji: '🛵', title: 'Delivery Riders', desc: 'Dependent on roads that flood in heavy rain' },
            { emoji: '🐟', title: 'Fisherfolk', desc: 'Cannot venture to sea during cyclones' },
            { emoji: '🛒', title: 'Street Vendors', desc: 'Lose entire daily income in extreme weather' },
          ].map(w => (
            <div key={w.title} className="card text-center hover:shadow-md transition-shadow">
              <div className="text-4xl mb-3">{w.emoji}</div>
              <h3 className="font-semibold text-gray-900 mb-1">{w.title}</h3>
              <p className="text-xs text-gray-500">{w.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* CTA */}
      <div className="bg-[#1e3a5f] text-white py-16 text-center">
        <div className="max-w-2xl mx-auto px-6">
          <Flame className="w-12 h-12 text-teal-400 mx-auto mb-4" />
          <h2 className="text-3xl font-bold mb-4">Start Protecting Your Income Today</h2>
          <p className="text-blue-200 mb-8">Register in under 2 minutes. No paperwork. No waiting. Just protection.</p>
          <button
            onClick={() => navigate('/register')}
            className="bg-teal-500 hover:bg-teal-400 text-white px-10 py-4 rounded-xl font-semibold text-lg transition-colors"
          >
            Register as Worker →
          </button>
        </div>
      </div>

      {/* Footer */}
      <footer className="bg-gray-900 text-gray-400 py-8 text-center text-sm">
        <p>© 2025 HeatShield · AI-powered Climate Income Protection · Tamil Nadu, India</p>
        <p className="text-xs mt-1 text-gray-600">Built for daily-wage workers whose livelihoods are at risk from climate change.</p>
      </footer>
    </div>
  );
}
