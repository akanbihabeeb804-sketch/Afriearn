import React, { useState } from 'react';
import { ArrowRight, Eye, EyeOff, Lock, ShieldCheck, Store } from 'lucide-react';
import { useAfriEarn } from '../context/AfriEarnContext';
import { BrandLogo } from './BrandLogo';

export function VendorLogin() {
  const { loginVendor, navigate } = useAfriEarn();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const res = loginVendor(identifier, password);
    if (!res.ok) {
      setError(res.error ?? 'Could not sign in.');
      return;
    }
    navigate('/vendor');
  };

  return (
    <div className="min-h-screen bg-[#132238] flex flex-col justify-center items-center px-5 py-12 relative overflow-hidden">
      <div
        className="absolute -top-32 -right-32 w-[480px] h-[480px] rounded-full opacity-20 blur-3xl pointer-events-none"
        style={{ background: 'linear-gradient(135deg, #00A651 0%, #FFD400 55%, #FF8A00 100%)' }}
      />
      <div
        className="absolute -bottom-32 -left-32 w-[400px] h-[400px] rounded-full opacity-15 blur-3xl pointer-events-none"
        style={{ background: '#00A651' }}
      />

      <div className="relative w-full max-w-md space-y-6">
        <div className="flex flex-col items-center text-center gap-3">
          <BrandLogo variant="dark" size="lg" />
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FFD400]">
            <Lock className="w-3.5 h-3.5" />
            Protected Partner Access
          </div>
        </div>

        <div className="rounded-3xl bg-white p-6 sm:p-9 shadow-2xl shadow-black/40 border border-white/10">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-11 h-11 rounded-2xl bg-[#132238] text-[#FFD400] flex items-center justify-center shrink-0">
              <Store className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-display font-extrabold text-xl text-[#132238]">Vendor Login</h1>
              <p className="text-xs text-[#101613]/60">Vendor access only</p>
            </div>
          </div>

          {error && (
            <div className="mb-4 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="vnd-login-id" className="block text-xs font-semibold text-[#132238] mb-1.5">
                Email or Phone Number
              </label>
              <input
                id="vnd-login-id"
                type="text"
                required
                autoComplete="username"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="partner@domain.com or +234..."
                className="w-full rounded-xl border border-[#132238]/15 bg-[#F7F9F5]/70 px-4 py-3 text-sm text-[#132238] focus:outline-none focus:ring-2 focus:ring-[#00A651]/40 focus:border-[#00A651]"
              />
            </div>

            <div>
              <label htmlFor="vnd-login-pwd" className="block text-xs font-semibold text-[#132238] mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  id="vnd-login-pwd"
                  type={showPwd ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-xl border border-[#132238]/15 bg-[#F7F9F5]/70 px-4 py-3 pr-11 text-sm text-[#132238] focus:outline-none focus:ring-2 focus:ring-[#00A651]/40 focus:border-[#00A651]"
                />
                <button
                  type="button"
                  onClick={() => setShowPwd((v) => !v)}
                  aria-label={showPwd ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#132238]/50 hover:text-[#132238]"
                >
                  {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-[#00A651] hover:bg-[#008A43] text-white font-semibold text-base sm:text-sm shadow-md shadow-[#00A651]/25 transition-colors"
            >
              Login
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-[#132238]/8 flex items-center justify-center gap-2 text-[11px] text-[#101613]/60">
            <ShieldCheck className="w-3.5 h-3.5 text-[#00A651]" />
            <span>Vendor access only · Encrypted partner session</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function AdminLogin() {
  const { loginAdmin, navigate } = useAfriEarn();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const res = loginAdmin(email, password);
    if (!res.ok) {
      setError(res.error ?? 'Could not sign in.');
      return;
    }
    navigate('/admin');
  };

  return (
    <div className="min-h-screen bg-[#132238] flex flex-col justify-center items-center px-5 py-12 relative overflow-hidden">
      <div
        className="absolute -top-32 -left-32 w-[460px] h-[460px] rounded-full opacity-18 blur-3xl pointer-events-none"
        style={{ background: 'linear-gradient(135deg, #00A651 0%, #FFD400 60%, #FF8A00 100%)' }}
      />

      <div className="relative w-full max-w-md space-y-6">
        <div className="flex flex-col items-center text-center gap-3">
          <BrandLogo variant="dark" size="lg" />
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FFD400]">
            <Lock className="w-3.5 h-3.5" />
            Restricted Administration
          </div>
        </div>

        <div className="rounded-3xl bg-white p-6 sm:p-9 shadow-2xl shadow-black/40 border border-white/10">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-11 h-11 rounded-2xl bg-[#132238] text-[#00A651] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-display font-extrabold text-xl text-[#132238]">Admin Login</h1>
              <p className="text-xs text-[#101613]/60">Authorized administrators only</p>
            </div>
          </div>

          {error && (
            <div className="mb-4 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="adm-login-email" className="block text-xs font-semibold text-[#132238] mb-1.5">
                Admin Email or Phone Number
              </label>
              <input
                id="adm-login-email"
                type="text"
                required
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@afriearn.live or +234..."
                className="w-full rounded-xl border border-[#132238]/15 bg-[#F7F9F5]/70 px-4 py-3 text-sm text-[#132238] focus:outline-none focus:ring-2 focus:ring-[#00A651]/40 focus:border-[#00A651]"
              />
            </div>

            <div>
              <label htmlFor="adm-login-pwd" className="block text-xs font-semibold text-[#132238] mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  id="adm-login-pwd"
                  type={showPwd ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter admin password"
                  className="w-full rounded-xl border border-[#132238]/15 bg-[#F7F9F5]/70 px-4 py-3 pr-11 text-sm text-[#132238] focus:outline-none focus:ring-2 focus:ring-[#00A651]/40 focus:border-[#00A651]"
                />
                <button
                  type="button"
                  onClick={() => setShowPwd((v) => !v)}
                  aria-label={showPwd ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#132238]/50 hover:text-[#132238]"
                >
                  {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-[#00A651] hover:bg-[#008A43] text-white font-semibold text-base sm:text-sm shadow-md shadow-[#00A651]/25 transition-colors"
            >
              Sign In
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-[#132238]/8 flex items-center justify-center gap-2 text-[11px] text-[#101613]/60">
            <Lock className="w-3.5 h-3.5 text-[#00A651]" />
            <span>Authorized administrators only</span>
          </div>
        </div>
      </div>
    </div>
  );
}
