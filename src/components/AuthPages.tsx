import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, CreditCard, Eye, EyeOff, KeyRound, ShieldCheck } from 'lucide-react';
import { useAfriEarn } from '../context/AfriEarnContext';
import { BrandLogo } from './BrandLogo';
import { COUNTRY_LIST, COUNTRIES, getPlanPriceLocal, formatLocalAmount } from '../utils/coreLogic';
import type { CountryCode } from '../types/afriearn';

export function AuthPages({ mode }: { mode: 'login' | 'register' }) {
  const { state, navigate, login, register, setCountry, startCheckout } = useAfriEarn();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [referralCode, setReferralCode] = useState('');
  const [country, setLocalCountry] = useState<CountryCode>(state.selectedCountry);
  const [selectedPlan, setSelectedPlan] = useState<'starter' | 'pro'>(state.pendingCheckout.plan);
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState('');
  const [registeredPrompt, setRegisteredPrompt] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (mode === 'login') {
      const res = login(phone || email, password);
      if (!res.ok) {
        setError(res.error ?? 'Could not sign in.');
        return;
      }
      navigate('/dashboard');
    } else {
      const fullPhone = phone.startsWith('+') ? phone : `${COUNTRIES[country].phonePrefix} ${phone}`;
      const res = register({
        name,
        email,
        phone: fullPhone,
        country,
        password,
        referralCode,
        selectedPlan,
      });
      if (!res.ok) {
        setError(res.error ?? 'Could not create account.');
        return;
      }
      setRegisteredPrompt(true);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F9F5] grid lg:grid-cols-12">
      {/* Left Brand Panel */}
      <div className="hidden lg:flex lg:col-span-5 bg-[#132238] text-white p-12 flex-col justify-between relative overflow-hidden">
        <div
          className="absolute -bottom-24 -right-24 w-96 h-96 rounded-full opacity-25 blur-3xl pointer-events-none"
          style={{ background: 'linear-gradient(135deg, #00A651, #FFD400, #FF8A00)' }}
        />
        <div className="relative">
          <button type="button" onClick={() => navigate('/')} className="focus-visible:outline-none">
            <BrandLogo variant="dark" size="lg" />
          </button>
          <h2 className="font-display font-extrabold text-3xl text-white mt-12 leading-tight">
            Build skills daily. Withdraw on schedule.
          </h2>
          <p className="text-white/75 text-sm leading-relaxed mt-4 max-w-sm">
            One account works across Nigeria, Kenya, Ghana, and South Africa with instant multi-currency conversion and verified payout batches.
          </p>
        </div>
        <div className="relative glass-navy rounded-3xl p-6 space-y-2">
          <div className="flex items-center gap-2 text-[#FFD400] text-sm font-semibold">
            <ShieldCheck className="w-4 h-4" />
            Protected Activation System
          </div>
          <p className="text-xs text-white/75 leading-relaxed">
            Every Starter and Pro code is unique, single-use, and permanently bound to your account upon activation.
          </p>
        </div>
      </div>

      {/* Right Form Panel */}
      <div className="lg:col-span-7 flex flex-col justify-center px-4 sm:px-8 lg:px-10 py-6 sm:py-10 min-w-0">
        <div className="w-full max-w-md mx-auto">
          <div className="flex items-center justify-between gap-3 mb-6 sm:mb-8">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="inline-flex items-center gap-1.5 min-h-[44px] text-sm font-medium text-[#132238]/70 hover:text-[#132238]"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" />
              Back Home
            </button>
            <div className="lg:hidden shrink-0">
              <BrandLogo variant="light" size="sm" />
            </div>
          </div>

          <div className="rounded-3xl bg-white p-5 sm:p-8 shadow-sm shadow-[#132238]/5 border border-[#132238]/8">
            <div className="hidden lg:block mb-6">
              <BrandLogo variant="light" size="sm" />
            </div>

            {registeredPrompt ? (
              <div className="space-y-5">
                <div className="w-12 h-12 rounded-2xl bg-[#00A651]/12 text-[#00A651] flex items-center justify-center">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div>
                  <h1 className="font-display font-extrabold text-2xl text-[#132238]">
                    Your account is ready
                  </h1>
                  <p className="text-sm text-[#101613]/68 mt-1 leading-relaxed">
                    Choose how you want to activate your{' '}
                    <span className="font-semibold capitalize text-[#132238]">{selectedPlan} Plan</span>{' '}
                    ({formatLocalAmount(getPlanPriceLocal(selectedPlan, country, state.settings), country)}) to start earning daily rewards.
                  </p>
                </div>

                <div className="space-y-3 pt-1">
                  <button
                    type="button"
                    onClick={() => startCheckout(selectedPlan, country)}
                    className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-[#00A651] hover:bg-[#008A43] text-white font-semibold text-sm shadow-sm transition-colors"
                  >
                    <CreditCard className="w-4 h-4" />
                    Buy Plan on AfriEarn Pay
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/activate')}
                    className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-[#132238] hover:bg-[#1c3150] text-white font-semibold text-sm transition-colors"
                  >
                    <KeyRound className="w-4 h-4 text-[#FFD400]" />
                    Enter Activation Code
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/dashboard')}
                    className="w-full py-2.5 text-xs font-semibold text-[#132238]/65 hover:text-[#00A651] transition-colors"
                  >
                    Continue to Dashboard
                  </button>
                </div>
              </div>
            ) : (
            <>
            <h1 className="font-display font-extrabold text-2xl text-[#132238]">
              {mode === 'login' ? 'Sign in to AfriEarn' : 'Create your account'}
            </h1>
            <p className="text-sm text-[#101613]/65 mt-1">
              {mode === 'login'
                ? 'Access your tasks, courses, games, and scheduled payouts.'
                : 'Select your country to configure your local wallet currency.'}
            </p>

            {/* Mode Switch */}
            <div className="grid grid-cols-2 gap-1 p-1 bg-[#F7F9F5] rounded-2xl mt-6 border border-[#132238]/6">
              <button
                type="button"
                onClick={() => navigate('/login')}
                className={`min-h-[44px] py-2 text-sm font-semibold rounded-xl transition-colors ${
                  mode === 'login' ? 'bg-white text-[#132238] shadow-sm' : 'text-[#132238]/60 hover:text-[#132238]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => navigate('/register')}
                className={`min-h-[44px] py-2 text-sm font-semibold rounded-xl transition-colors ${
                  mode === 'register' ? 'bg-white text-[#132238] shadow-sm' : 'text-[#132238]/60 hover:text-[#132238]'
                }`}
              >
                Register
              </button>
            </div>

            {error && (
              <div className="mt-4 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs font-medium text-red-700">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {mode === 'register' && (
                <div>
                  <label htmlFor="auth-name" className="block text-xs font-semibold text-[#132238] mb-1.5">
                    Full Name
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Adewale Ogun"
                    className="w-full rounded-xl border border-[#132238]/15 bg-[#F7F9F5]/60 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#00A651]/40 focus:border-[#00A651]"
                  />
                </div>
              )}

              <div>
                <label htmlFor="auth-country" className="block text-xs font-semibold text-[#132238] mb-1.5">
                  Country & Currency
                </label>
                <select
                  id="auth-country"
                  value={country}
                  onChange={(e) => {
                    const next = e.target.value as CountryCode;
                    setLocalCountry(next);
                    setCountry(next);
                  }}
                  className="w-full rounded-xl border border-[#132238]/15 bg-[#F7F9F5]/60 px-4 py-3 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#00A651]/40 focus:border-[#00A651]"
                >
                  {COUNTRY_LIST.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.name} — {c.currency} ({c.symbol.trim()})
                    </option>
                  ))}
                </select>
              </div>

              {mode === 'register' && (
                <div>
                  <span className="block text-xs font-semibold text-[#132238] mb-1.5">
                    Choose Plan
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {(['starter', 'pro'] as const).map((plan) => {
                      const active = selectedPlan === plan;
                      const localPrice = getPlanPriceLocal(plan, country, state.settings);
                      return (
                        <button
                          key={plan}
                          type="button"
                          onClick={() => setSelectedPlan(plan)}
                          className={`rounded-xl border-2 p-3.5 min-h-[48px] text-left transition-all ${
                            active
                              ? 'border-[#00A651] bg-[#00A651]/8'
                              : 'border-[#132238]/12 bg-[#F7F9F5]/60 hover:border-[#132238]/25'
                          }`}
                        >
                          <p className="text-xs font-semibold text-[#132238]">
                            {plan === 'pro' ? 'Pro Plan' : 'Starter Plan'}
                          </p>
                          <p className="font-display font-extrabold text-lg text-[#00A651] tabular-nums mt-0.5">
                            {formatLocalAmount(localPrice, country)}
                          </p>
                          <p className="text-[11px] text-[#101613]/60 mt-0.5">
                            {plan === 'pro' ? '2x rewards' : 'Standard rewards'}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {mode === 'register' && (
                <div>
                  <label htmlFor="auth-email" className="block text-xs font-semibold text-[#132238] mb-1.5">
                    Email Address
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-[#132238]/15 bg-[#F7F9F5]/60 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#00A651]/40 focus:border-[#00A651]"
                  />
                </div>
              )}

              <div>
                <label htmlFor="auth-phone" className="block text-xs font-semibold text-[#132238] mb-1.5">
                  {mode === 'login' ? 'Phone Number or Email' : `Phone Number (${COUNTRIES[country].phonePrefix})`}
                </label>
                <input
                  id="auth-phone"
                  type="text"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder={mode === 'login' ? 'chidi.okafor@gmail.com or +234...' : '803 412 8890'}
                  className="w-full rounded-xl border border-[#132238]/15 bg-[#F7F9F5]/60 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#00A651]/40 focus:border-[#00A651]"
                />
              </div>

              <div>
                <label htmlFor="auth-password" className="block text-xs font-semibold text-[#132238] mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="auth-password"
                    type={showPwd ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full rounded-xl border border-[#132238]/15 bg-[#F7F9F5]/60 px-4 py-3 pr-11 text-sm focus:outline-none focus:ring-2 focus:ring-[#00A651]/40 focus:border-[#00A651]"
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

              {mode === 'register' && (
                <div>
                  <label htmlFor="auth-ref" className="block text-xs font-semibold text-[#132238] mb-1.5">
                    Referral Code (Optional)
                  </label>
                  <input
                    id="auth-ref"
                    type="text"
                    value={referralCode}
                    onChange={(e) => setReferralCode(e.target.value)}
                    placeholder="e.g., CHIDI234"
                    className="w-full rounded-xl border border-[#132238]/15 bg-[#F7F9F5]/60 px-4 py-3 text-sm uppercase focus:outline-none focus:ring-2 focus:ring-[#00A651]/40 focus:border-[#00A651]"
                  />
                </div>
              )}

              <button
                type="submit"
                className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-[#00A651] hover:bg-[#008A43] text-white font-semibold text-base sm:text-sm shadow-sm shadow-[#00A651]/25 transition-colors mt-2"
              >
                {mode === 'login' ? 'Sign In' : 'Create Account'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="mt-6 pt-5 border-t border-[#132238]/8 flex flex-wrap items-center justify-between gap-2 text-xs text-[#132238]/70">
              <button type="button" onClick={() => navigate('/activate')} className="min-h-[38px] inline-flex items-center hover:text-[#00A651] font-medium">
                Have an activation code?
              </button>
              <button type="button" onClick={() => navigate('/pay')} className="min-h-[38px] inline-flex items-center hover:text-[#00A651] font-medium">
                Go to AfriEarn Pay
              </button>
            </div>
            </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
