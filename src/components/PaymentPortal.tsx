import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  Copy,
  CreditCard,
  KeyRound,
  Loader2,
  Lock,
  MessageCircle,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Store,
} from 'lucide-react';
import { useAfriEarn } from '../context/AfriEarnContext';
import { BrandLogo } from './BrandLogo';
import { CountrySelector } from './CountrySelector';
import { COUNTRIES, COUNTRY_LIST, formatLocalAmount, getPlanPriceLocal } from '../utils/coreLogic';
import type { ActivationCode, CountryCode } from '../types/afriearn';

type PayMethod = 'Card' | 'Bank Transfer' | 'Mobile Money';

const PAYMENT_METHODS: { id: PayMethod; title: string; desc: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'Card', title: 'Card', desc: 'Visa, Mastercard, Verve', icon: CreditCard },
  { id: 'Bank Transfer', title: 'Bank Transfer', desc: 'Instant local bank settlement', icon: Building2 },
  { id: 'Mobile Money', title: 'Mobile Money', desc: 'M-Pesa, MoMo, OPay, EFT', icon: Smartphone },
];

export function PaymentPortal({ subpath }: { subpath: 'pay' | 'checkout' | 'success' | 'vendors' | 'activate' }) {
  const {
    state,
    currentUser,
    navigate,
    setCountry,
    setPendingCheckout,
    openVendorsForCountry,
    completeDirectCheckout,
    redeemActivationCode,
    pushToast,
  } = useAfriEarn();

  const [selectedPlan, setSelectedPlan] = useState<'starter' | 'pro'>(state.pendingCheckout.plan);
  const [selectedCountryLocal, setSelectedCountryLocal] = useState<CountryCode>(state.pendingCheckout.country ?? state.selectedCountry);
  const [paymentMethod, setPaymentMethod] = useState<PayMethod>(state.pendingCheckout.paymentMethod ?? 'Card');
  const [buyerName, setBuyerName] = useState(state.isAuthenticated ? currentUser.name : '');
  const [buyerEmail, setBuyerEmail] = useState(state.isAuthenticated ? currentUser.email : '');
  const [buyerPhone, setBuyerPhone] = useState(state.isAuthenticated ? currentUser.phone : '');
  const [isProcessing, setIsProcessing] = useState(false);

  const [vendorCountryFilter, setVendorCountryFilter] = useState<CountryCode | 'ALL'>(state.vendorFilterCountry ?? 'ALL');
  const [activationInput, setActivationInput] = useState('');
  const [activationCountry, setActivationCountry] = useState<CountryCode>(
    state.isAuthenticated ? currentUser.country : state.selectedCountry
  );
  const [activationFeedback, setActivationFeedback] = useState<{
    ok: boolean;
    msg: string;
    activatedPlan?: 'starter' | 'pro';
  } | null>(null);
  const [lockTick, setLockTick] = useState(Date.now());

  useEffect(() => {
    setSelectedCountryLocal(state.selectedCountry);
    if (!state.isAuthenticated) {
      setActivationCountry(state.selectedCountry);
    }
  }, [state.selectedCountry, state.isAuthenticated]);

  useEffect(() => {
    setSelectedPlan(state.pendingCheckout.plan);
    if (state.pendingCheckout.paymentMethod) {
      setPaymentMethod(state.pendingCheckout.paymentMethod);
    }
  }, [state.pendingCheckout.plan, state.pendingCheckout.paymentMethod]);

  useEffect(() => {
    setVendorCountryFilter(state.vendorFilterCountry ?? 'ALL');
  }, [state.vendorFilterCountry]);

  useEffect(() => {
    if (!state.activationLockout.lockedUntil) return;
    const id = window.setInterval(() => setLockTick(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [state.activationLockout.lockedUntil]);

  const copyText = (text: string, label = 'Code copied') => {
    navigator.clipboard?.writeText(text).catch(() => undefined);
    pushToast({ type: 'success', title: label, description: text });
  };

  const lockUntilMs = state.activationLockout.lockedUntil
    ? new Date(state.activationLockout.lockedUntil).getTime()
    : 0;
  const lockDiffMs = Math.max(0, lockUntilMs - lockTick);
  const isLocked = lockDiffMs > 0;
  const lockMins = Math.floor(lockDiffMs / 60000);
  const lockSecs = Math.floor((lockDiffMs % 60000) / 1000);
  const lockCountdown = `${String(lockMins).padStart(2, '0')}:${String(lockSecs).padStart(2, '0')}`;

  const handleCheckoutSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!buyerName.trim() || !buyerEmail.trim() || !buyerPhone.trim()) {
      pushToast({ type: 'error', title: 'Complete your details', description: 'Enter name, email, and phone number.' });
      return;
    }
    setIsProcessing(true);
    window.setTimeout(() => {
      completeDirectCheckout({
        plan: selectedPlan,
        country: selectedCountryLocal,
        buyerEmail: buyerEmail.trim(),
        paymentMethod,
      });
      setIsProcessing(false);
      navigate('/pay/success');
    }, 1100);
  };

  const handleActivateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = redeemActivationCode(activationInput, activationCountry);
    setActivationFeedback({
      ok: res.ok,
      msg: res.message,
      activatedPlan: res.codeObj?.plan,
    });
    if (res.ok) {
      setActivationInput('');
    }
  };

  const planPriceLocal = getPlanPriceLocal(selectedPlan, selectedCountryLocal, state.settings);
  const filteredVendors = state.vendors.filter(
    (v) => v.active && !v.frozen && (vendorCountryFilter === 'ALL' || v.country === vendorCountryFilter)
  );
  const issuedCode: ActivationCode | undefined = state.lastGeneratedCode;

  return (
    <div className="min-h-screen bg-[#F7F9F5] text-[#101613]">
      {/* Dark Navy Secure Header */}
      <header className="sticky top-0 z-30 bg-[#132238] text-white border-b border-white/10 shadow-md shadow-[#132238]/15">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 min-h-[64px] py-2.5 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button type="button" onClick={() => navigate('/')} className="shrink-0 focus-visible:outline-none">
              <BrandLogo variant="dark" size="sm" />
            </button>
            <div className="hidden md:flex items-center gap-2 border-l border-white/15 pl-4 text-xs">
              <Lock className="w-3.5 h-3.5 text-[#00A651]" />
              <span className="font-display font-bold text-white">AfriEarn Pay</span>
              <span className="text-white/55">· Secure Checkout</span>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-5 text-xs font-semibold text-white/75">
            <button
              type="button"
              onClick={() => navigate('/pay')}
              className={`whitespace-nowrap transition-colors ${subpath === 'pay' || subpath === 'checkout' || subpath === 'success' ? 'text-[#FFD400]' : 'hover:text-white'}`}
            >
              Buy Plan
            </button>
            <button
              type="button"
              onClick={() => openVendorsForCountry(selectedCountryLocal)}
              className={`whitespace-nowrap transition-colors ${subpath === 'vendors' ? 'text-[#FFD400]' : 'hover:text-white'}`}
            >
              Vendors
            </button>
            <button
              type="button"
              onClick={() => navigate('/activate')}
              className={`whitespace-nowrap transition-colors ${subpath === 'activate' ? 'text-[#FFD400]' : 'hover:text-white'}`}
            >
              Activate
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <CountrySelector value={state.selectedCountry} onChange={setCountry} variant="dark" compact />
            <button
              type="button"
              onClick={() => navigate(state.isAuthenticated ? '/dashboard' : '/login')}
              className="hidden sm:inline-flex items-center justify-center min-h-[40px] px-4 py-2 rounded-xl bg-[#00A651] hover:bg-[#008A43] text-white text-xs font-semibold whitespace-nowrap transition-colors"
            >
              {state.isAuthenticated ? 'Dashboard' : 'Login'}
            </button>
          </div>
        </div>

        {/* Mobile sub-nav */}
        <div className="md:hidden border-t border-white/10 px-4 py-2 flex items-center gap-2 overflow-x-auto text-xs font-semibold">
          {(
            [
              ['pay', '/pay', 'Buy Plan'],
              ['vendors', '/pay/vendors', 'Vendors'],
              ['activate', '/activate', 'Activate'],
              ['login', state.isAuthenticated ? '/dashboard' : '/login', state.isAuthenticated ? 'Dashboard' : 'Login'],
            ] as const
          ).map(([k, path, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => navigate(path)}
              className={`px-3.5 min-h-[40px] inline-flex items-center rounded-lg whitespace-nowrap shrink-0 ${
                subpath === k || (k === 'pay' && (subpath === 'checkout' || subpath === 'success'))
                  ? 'bg-[#00A651] text-white'
                  : k === 'login'
                  ? 'bg-[#FFD400]/15 text-[#FFD400]'
                  : 'bg-white/10 text-white/80'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </header>

      <main className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-12 min-w-0">
        <button
          type="button"
          onClick={() => navigate(subpath === 'checkout' ? '/pay' : '/')}
          className="inline-flex items-center gap-1.5 min-h-[44px] text-sm font-medium text-[#132238]/65 hover:text-[#132238] mb-4 sm:mb-6"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" />
          {subpath === 'checkout' ? 'Back to Plan Selection' : 'Back to AfriEarn'}
        </button>

        {/* /pay — Select Plan, Country, Payment Method */}
        {subpath === 'pay' && (
          <div className="space-y-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="max-w-2xl">
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#00A651] mb-2">
                  <ShieldCheck className="w-4 h-4" /> Protected Payment Portal
                </p>
                <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-[#132238] tracking-tight">
                  Choose your plan & payment method
                </h1>
                <p className="text-sm text-[#101613]/70 mt-2 leading-relaxed">
                  Select your country to see instant local currency pricing. Pay online for immediate single-use code delivery or buy locally from a verified WhatsApp vendor.
                </p>
              </div>
              <div className="w-full sm:w-auto shrink-0">
                <label htmlFor="pay-country" className="block text-[11px] font-semibold text-[#132238]/65 mb-1">
                  Country & Currency
                </label>
                <select
                  id="pay-country"
                  value={selectedCountryLocal}
                  onChange={(e) => {
                    const c = e.target.value as CountryCode;
                    setSelectedCountryLocal(c);
                    setCountry(c);
                    setPendingCheckout({ country: c });
                  }}
                  className="w-full sm:w-auto min-h-[48px] sm:min-h-0 rounded-xl border border-[#132238]/15 bg-white px-4 py-2.5 text-base sm:text-sm font-semibold text-[#132238] focus:outline-none focus:ring-2 focus:ring-[#00A651]/40"
                >
                  {COUNTRY_LIST.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.name} — {c.currency} ({c.symbol.trim()})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Plan Cards */}
            <div className="grid md:grid-cols-2 gap-6">
              {(['starter', 'pro'] as const).map((plan) => {
                const isSelected = selectedPlan === plan;
                const price = getPlanPriceLocal(plan, selectedCountryLocal, state.settings);
                return (
                  <button
                    key={plan}
                    type="button"
                    onClick={() => {
                      setSelectedPlan(plan);
                      setPendingCheckout({ plan });
                    }}
                    className={`text-left rounded-3xl p-7 border-2 transition-all ${
                      isSelected
                        ? 'bg-[#132238] text-white border-[#00A651] shadow-xl shadow-[#132238]/15'
                        : 'bg-white text-[#132238] border-[#132238]/10 hover:border-[#00A651]/45'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className={`text-xs font-semibold ${isSelected ? 'text-[#FFD400]' : 'text-[#00A651]'}`}>
                          {plan === 'pro' ? '2x Rewards · Priority Payout' : 'Standard Daily Tier'}
                        </p>
                        <h2 className="font-display font-extrabold text-2xl mt-1">
                          {plan === 'pro' ? 'Pro Plan' : 'Starter Plan'}
                        </h2>
                      </div>
                      <span className="font-display font-extrabold text-3xl sm:text-4xl tabular-nums">
                        {formatLocalAmount(price, selectedCountryLocal)}
                      </span>
                    </div>
                    <p className={`text-xs mt-4 leading-relaxed ${isSelected ? 'text-white/75' : 'text-[#101613]/65'}`}>
                      {plan === 'pro'
                        ? `Unlimited daily videos, ${state.settings.planRewards.proGamePlays} daily game plays, priority payout batches, and ${state.settings.planRewards.proCourseDiscountPct}% member discount.`
                        : `Daily earning tasks, ${state.settings.planRewards.starterVideosPerDay} videos/day, ${state.settings.planRewards.starterGamePlays} game plays/day, and scheduled payouts.`}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Payment Method Selector */}
            <div className="rounded-3xl bg-white p-7 border border-[#132238]/8 space-y-5">
              <div>
                <h2 className="font-display font-bold text-lg text-[#132238]">Select Payment Method</h2>
                <p className="text-xs text-[#101613]/60 mt-0.5">All methods issue a unique 30-day single-use activation code upon confirmation.</p>
              </div>

              <div className="grid sm:grid-cols-3 gap-4">
                {PAYMENT_METHODS.map((pm) => {
                  const Icon = pm.icon;
                  const active = paymentMethod === pm.id;
                  return (
                    <button
                      key={pm.id}
                      type="button"
                      onClick={() => {
                        setPaymentMethod(pm.id);
                        setPendingCheckout({ paymentMethod: pm.id });
                      }}
                      className={`rounded-2xl border-2 p-5 text-left transition-all flex items-start gap-3.5 ${
                        active
                          ? 'border-[#00A651] bg-[#00A651]/7'
                          : 'border-[#132238]/10 bg-[#F7F9F5]/60 hover:border-[#132238]/25'
                      }`}
                    >
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                          active ? 'bg-[#00A651] text-white' : 'bg-white text-[#132238] border border-[#132238]/10'
                        }`}
                      >
                        <Icon className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="font-display font-bold text-sm text-[#132238]">{pm.title}</p>
                        <p className="text-xs text-[#101613]/60 mt-0.5">{pm.desc}</p>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="pt-4 border-t border-[#132238]/8 flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setPendingCheckout({ plan: selectedPlan, country: selectedCountryLocal, paymentMethod });
                    navigate('/pay/checkout');
                  }}
                  className="flex-1 inline-flex items-center justify-center gap-2 py-4 rounded-2xl bg-[#00A651] hover:bg-[#008A43] text-white font-semibold text-sm shadow-md shadow-[#00A651]/25 transition-colors"
                >
                  <Lock className="w-4 h-4" />
                  Continue to Checkout — {formatLocalAmount(planPriceLocal, selectedCountryLocal)}
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => openVendorsForCountry(selectedCountryLocal)}
                  className="sm:w-auto px-7 inline-flex items-center justify-center gap-2 py-4 rounded-2xl bg-[#132238] hover:bg-[#1c3150] text-white font-semibold text-sm transition-colors"
                >
                  <Store className="w-4 h-4 text-[#FFD400]" />
                  Buy From Vendor
                </button>
              </div>
            </div>

            {/* Trust Strip */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs text-[#132238]/75">
              {[
                { icon: Lock, label: '256-bit Encrypted Flow' },
                { icon: ShieldCheck, label: 'Single-Use Unique Codes' },
                { icon: Sparkles, label: 'Instant Digital Delivery' },
                { icon: KeyRound, label: '30-Day Code Validity' },
              ].map((t) => {
                const Icon = t.icon;
                return (
                  <div key={t.label} className="rounded-2xl bg-white px-4 py-3.5 border border-[#132238]/8 flex items-center gap-2.5">
                    <Icon className="w-4 h-4 text-[#00A651] shrink-0" />
                    <span className="font-semibold">{t.label}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* /pay/checkout — Order Summary & Customer Details */}
        {subpath === 'checkout' && (
          <div className="grid lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 rounded-3xl bg-white p-7 sm:p-9 border border-[#132238]/8 shadow-sm">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#00A651] mb-2">
                <Lock className="w-4 h-4" /> Secure Checkout Form
              </div>
              <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-[#132238]">
                Complete your order
              </h1>
              <p className="text-sm text-[#101613]/65 mt-1">
                Enter your details so we can bind your unique activation code receipt.
              </p>

              <form onSubmit={handleCheckoutSubmit} className="mt-7 space-y-5">
                <div>
                  <label htmlFor="chk-name" className="block text-xs font-semibold text-[#132238] mb-1.5">
                    Full Name
                  </label>
                  <input
                    id="chk-name"
                    type="text"
                    required
                    value={buyerName}
                    onChange={(e) => setBuyerName(e.target.value)}
                    placeholder="e.g., Adewale Ogun"
                    className="w-full rounded-xl border border-[#132238]/15 bg-[#F7F9F5]/70 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#00A651]/40 focus:border-[#00A651]"
                  />
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="chk-email" className="block text-xs font-semibold text-[#132238] mb-1.5">
                      Email Address
                    </label>
                    <input
                      id="chk-email"
                      type="email"
                      required
                      value={buyerEmail}
                      onChange={(e) => setBuyerEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full rounded-xl border border-[#132238]/15 bg-[#F7F9F5]/70 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#00A651]/40 focus:border-[#00A651]"
                    />
                  </div>
                  <div>
                    <label htmlFor="chk-phone" className="block text-xs font-semibold text-[#132238] mb-1.5">
                      Phone Number ({COUNTRIES[selectedCountryLocal].phonePrefix})
                    </label>
                    <input
                      id="chk-phone"
                      type="text"
                      required
                      value={buyerPhone}
                      onChange={(e) => setBuyerPhone(e.target.value)}
                      placeholder="803 412 8890"
                      className="w-full rounded-xl border border-[#132238]/15 bg-[#F7F9F5]/70 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#00A651]/40 focus:border-[#00A651]"
                    />
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-semibold text-[#132238] mb-2">Payment Method</span>
                  <div className="grid sm:grid-cols-3 gap-2.5">
                    {PAYMENT_METHODS.map((pm) => (
                      <button
                        key={pm.id}
                        type="button"
                        onClick={() => {
                          setPaymentMethod(pm.id);
                          setPendingCheckout({ paymentMethod: pm.id });
                        }}
                        className={`rounded-xl border px-3.5 py-3 text-xs font-semibold text-left transition-all ${
                          paymentMethod === pm.id
                            ? 'border-[#00A651] bg-[#00A651]/8 text-[#132238]'
                            : 'border-[#132238]/12 text-[#132238]/70 hover:border-[#132238]/30'
                        }`}
                      >
                        {pm.title}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isProcessing}
                  className="w-full inline-flex items-center justify-center gap-2 py-4 rounded-2xl bg-[#00A651] hover:bg-[#008A43] disabled:opacity-75 text-white font-semibold text-sm shadow-md shadow-[#00A651]/25 transition-colors"
                >
                  {isProcessing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Processing Payment & Generating Code...
                    </>
                  ) : (
                    <>
                      <Lock className="w-4 h-4" />
                      Pay Now — {formatLocalAmount(planPriceLocal, selectedCountryLocal)}
                    </>
                  )}
                </button>
              </form>
            </div>

            {/* Order Summary */}
            <aside className="lg:col-span-5 rounded-3xl bg-[#132238] text-white p-7 sm:p-8 shadow-xl shadow-[#132238]/15 space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-extrabold text-lg">Order Summary</h2>
                <ShieldCheck className="w-5 h-5 text-[#FFD400]" />
              </div>

              <div className="space-y-3.5 text-sm border-y border-white/12 py-5">
                <div className="flex items-center justify-between">
                  <span className="text-white/65">Selected Plan</span>
                  <span className="font-semibold capitalize">{selectedPlan} Plan</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-white/65">Country</span>
                  <span className="font-semibold">{COUNTRIES[selectedCountryLocal].name}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-white/65">Currency</span>
                  <span className="font-semibold">{COUNTRIES[selectedCountryLocal].currency}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-white/65">Payment Method</span>
                  <span className="font-semibold text-[#FFD400]">{paymentMethod}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-white/65">Code Validity</span>
                  <span className="font-semibold">30 Days (Single-Use)</span>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-sm text-white/75">Total Due</span>
                <span className="font-display font-extrabold text-3xl text-white tabular-nums">
                  {formatLocalAmount(planPriceLocal, selectedCountryLocal)}
                </span>
              </div>

              <p className="text-[11px] text-white/55 leading-relaxed">
                Your unique activation code is issued exclusively for {COUNTRIES[selectedCountryLocal].name} and permanently bound once redeemed.
              </p>
            </aside>
          </div>
        )}

        {/* /pay/success — Unique Code Delivery */}
        {subpath === 'success' && (
          <div className="max-w-3xl mx-auto">
            {issuedCode ? (
              <div className="rounded-3xl bg-white p-5 sm:p-10 shadow-sm border border-[#00A651]/30 space-y-6">
                <div className="flex items-start gap-3 sm:gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-[#00A651]/12 text-[#00A651] flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#00A651]">Payment Verified</p>
                    <h1 className="font-display font-extrabold text-xl sm:text-3xl text-[#132238] mt-0.5 leading-tight">
                      Your unique activation code is ready
                    </h1>
                    <p className="text-sm text-[#101613]/70 mt-1 break-anywhere">
                      Receipt dispatched from {state.settings.paymentsEmail}. Save or copy your code before activating.
                    </p>
                  </div>
                </div>

                <div className="rounded-3xl bg-[#132238] text-white p-5 sm:p-8 space-y-5 relative overflow-hidden">
                  <div className="absolute top-0 left-0 right-0 h-1.5 afri-gradient" />
                  <p className="text-xs font-medium text-white/65">Unique Single-Use Activation Code</p>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <span className="font-mono font-bold text-xl sm:text-4xl tracking-wider text-[#FFD400] break-all">
                      {issuedCode.code}
                    </span>
                    <button
                      type="button"
                      onClick={() => copyText(issuedCode.code, 'Activation code copied')}
                      className="w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-[#00A651] hover:bg-[#008A43] text-white text-sm font-semibold shrink-0 transition-colors"
                    >
                      <Copy className="w-4 h-4" />
                      Copy Code
                    </button>
                  </div>

                  <div className="pt-5 border-t border-white/12 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                    <div>
                      <p className="text-white/55">Plan</p>
                      <p className="font-semibold mt-0.5 capitalize">{issuedCode.plan} Plan</p>
                    </div>
                    <div>
                      <p className="text-white/55">Country</p>
                      <p className="font-semibold mt-0.5">{COUNTRIES[issuedCode.country].name}</p>
                    </div>
                    <div>
                      <p className="text-white/55">Amount Paid</p>
                      <p className="font-semibold text-[#FFD400] mt-0.5 tabular-nums">
                        {formatLocalAmount(
                          issuedCode.amountLocal ?? getPlanPriceLocal(issuedCode.plan, issuedCode.country, state.settings),
                          issuedCode.country
                        )}
                      </p>
                    </div>
                    <div>
                      <p className="text-white/55">Expires (30 days)</p>
                      <p className="font-semibold mt-0.5 tabular-nums">{issuedCode.expiresAt.slice(0, 10)}</p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setActivationInput(issuedCode.code);
                      setActivationCountry(issuedCode.country);
                      navigate('/activate');
                    }}
                    className="inline-flex items-center gap-2 px-7 py-3.5 rounded-2xl bg-[#00A651] hover:bg-[#008A43] text-white font-semibold text-sm transition-colors"
                  >
                    Go to Activate
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/pay')}
                    className="px-6 py-3.5 rounded-2xl border border-[#132238]/15 text-[#132238] font-semibold text-sm hover:bg-[#F7F9F5]"
                  >
                    Buy Another Code
                  </button>
                </div>
              </div>
            ) : (
              <div className="rounded-3xl bg-white p-12 text-center border border-[#132238]/8 space-y-4">
                <h1 className="font-display font-extrabold text-2xl text-[#132238]">No recent payment found</h1>
                <p className="text-sm text-[#101613]/65">Choose a plan on AfriEarn Pay to generate a unique activation code.</p>
                <button
                  type="button"
                  onClick={() => navigate('/pay')}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#00A651] text-white text-sm font-semibold"
                >
                  Go to AfriEarn Pay
                </button>
              </div>
            )}
          </div>
        )}

        {/* /pay/vendors — Public Verified Vendors Directory */}
        {subpath === 'vendors' && (
          <div className="space-y-8">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-[#00A651] mb-1">Approved Local Partners</p>
                <h1 className="font-display font-extrabold text-3xl text-[#132238]">Verified Activation Vendors</h1>
                <p className="text-sm text-[#101613]/70 mt-1">
                  Message an approved local vendor on WhatsApp to buy a Starter or Pro code in your country currency.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1 p-1 bg-white rounded-xl border border-[#132238]/10 self-start">
                <button
                  type="button"
                  onClick={() => setVendorCountryFilter('ALL')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                    vendorCountryFilter === 'ALL' ? 'bg-[#132238] text-white' : 'text-[#132238]/70 hover:text-[#132238]'
                  }`}
                >
                  All
                </button>
                {COUNTRY_LIST.map((c) => (
                  <button
                    key={c.code}
                    type="button"
                    onClick={() => setVendorCountryFilter(c.code)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                      vendorCountryFilter === c.code ? 'bg-[#132238] text-white' : 'text-[#132238]/70 hover:text-[#132238]'
                    }`}
                  >
                    {c.name}
                  </button>
                ))}
              </div>
            </div>

            {filteredVendors.length === 0 ? (
              <div className="rounded-3xl bg-white p-12 text-center border border-[#132238]/8">
                <p className="font-display font-bold text-lg text-[#132238]">No active vendors in this country yet</p>
                <p className="text-sm text-[#101613]/65 mt-1">You can buy directly online and receive a code instantly.</p>
                <button
                  type="button"
                  onClick={() => navigate('/pay')}
                  className="mt-5 px-5 py-2.5 rounded-xl bg-[#00A651] text-white text-sm font-semibold"
                >
                  Buy Direct Online
                </button>
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredVendors.map((vendor) => {
                  const initials = vendor.name
                    .split(/\s+/)
                    .map((p) => p[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase();
                  const starterLocal = formatLocalAmount(
                    getPlanPriceLocal('starter', vendor.country, state.settings),
                    vendor.country
                  );
                  const proLocal = formatLocalAmount(
                    getPlanPriceLocal('pro', vendor.country, state.settings),
                    vendor.country
                  );
                  const unusedStock = state.codes.filter(
                    (c) => c.vendorId === vendor.id && c.status === 'Unused'
                  ).length;
                  const waHref = `https://wa.me/${vendor.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(
                    `Hello ${vendor.name}, I would like to buy an AfriEarn activation code for ${COUNTRIES[vendor.country].name}.`
                  )}`;
                  return (
                    <div
                      key={vendor.id}
                      className="rounded-3xl bg-white p-6 border border-[#132238]/8 shadow-sm shadow-[#132238]/4 flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center gap-4">
                          <div
                            className="w-14 h-14 rounded-2xl text-white font-display font-extrabold text-lg flex items-center justify-center shrink-0"
                            style={{ backgroundColor: vendor.avatarColor }}
                          >
                            {initials}
                          </div>
                          <div className="min-w-0">
                            <h3 className="font-display font-bold text-base text-[#132238] truncate">
                              {vendor.businessName}
                            </h3>
                            <p className="text-xs text-[#101613]/65 leading-snug">
                              {vendor.name} · {vendor.city}, {COUNTRIES[vendor.country].name}
                            </p>
                          </div>
                        </div>

                        <div className="mt-5 grid grid-cols-2 gap-2.5">
                          <div className="rounded-xl bg-[#F7F9F5] p-3 border border-[#132238]/6">
                            <p className="text-[11px] text-[#101613]/60">Starter Code</p>
                            <p className="font-display font-extrabold text-base text-[#132238] tabular-nums mt-0.5">
                              {starterLocal}
                            </p>
                          </div>
                          <div className="rounded-xl bg-[#132238] text-white p-3">
                            <p className="text-[11px] text-white/65">Pro Code</p>
                            <p className="font-display font-extrabold text-base text-[#FFD400] tabular-nums mt-0.5">
                              {proLocal}
                            </p>
                          </div>
                        </div>

                        <div className="mt-4 flex items-center justify-between text-xs text-[#101613]/65">
                          <span>Rating: <strong className="text-[#132238] tabular-nums">{vendor.rating.toFixed(1)}</strong></span>
                          <span
                            className={`font-semibold tabular-nums ${
                              unusedStock > 0 ? 'text-[#00A651]' : 'text-[#FF8A00]'
                            }`}
                          >
                            {unusedStock > 0 ? `${unusedStock} in stock` : 'Restocking'}
                          </span>
                        </div>
                      </div>

                      <div className="mt-5 flex gap-2">
                        <a
                          href={waHref}
                          target="_blank"
                          rel="noreferrer"
                          className="flex-1 inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-[#00A651] hover:bg-[#008A43] text-white text-xs font-semibold transition-colors"
                        >
                          <MessageCircle className="w-4 h-4" />
                          WhatsApp Chat
                        </a>
                        <button
                          type="button"
                          onClick={() => copyText(vendor.whatsapp, 'WhatsApp number copied')}
                          aria-label={`Copy ${vendor.name} WhatsApp number`}
                          className="px-3.5 rounded-xl border border-[#132238]/12 text-[#132238]/75 hover:text-[#132238] hover:bg-[#F7F9F5]"
                        >
                          <Copy className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* /activate — Redeem Unique Single-Use Code */}
        {subpath === 'activate' && (
          <div className="max-w-xl mx-auto">
            <div className="rounded-3xl bg-white p-8 sm:p-10 shadow-sm border border-[#132238]/8">
              <div className="w-12 h-12 rounded-2xl bg-[#132238] text-[#FFD400] flex items-center justify-center mb-5">
                <KeyRound className="w-6 h-6" />
              </div>
              <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-[#132238]">
                Activate Your Plan
              </h1>
              <p className="text-sm text-[#101613]/68 mt-1.5 leading-relaxed">
                Enter your unique code (<span className="font-mono text-xs text-[#132238]">AFRI-STARTER-XXXXXX</span> or <span className="font-mono text-xs text-[#132238]">AFRI-PRO-XXXXXX</span>). Codes are verified for availability, expiry, and matching country.
              </p>

              <div className="mt-5 rounded-2xl bg-[#F7F9F5] p-4 border border-[#132238]/6 text-xs text-[#132238]/80 flex flex-wrap items-center justify-between gap-2">
                <span>
                  Account: <strong>{state.isAuthenticated ? currentUser.name : 'Sign in or select country below'}</strong>
                </span>
                <span className="font-semibold capitalize text-[#00A651]">
                  Plan: {currentUser.plan === 'none' ? 'Not Activated' : currentUser.plan}
                </span>
              </div>

              {isLocked && (
                <div className="mt-4 rounded-2xl bg-red-50 border border-red-200 p-4 flex items-start gap-3 text-red-700 text-xs">
                  <Lock className="w-4 h-4 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold">Activation locked for 1 hour</p>
                    <p className="mt-0.5 tabular-nums">
                      5 invalid attempts detected. Time remaining: <strong>{lockCountdown}</strong>.
                    </p>
                  </div>
                </div>
              )}

              {activationFeedback && !isLocked && (
                <div
                  className={`mt-5 rounded-2xl p-5 flex items-start gap-3 text-sm border ${
                    activationFeedback.ok
                      ? 'bg-[#00A651]/10 border-[#00A651]/35 text-[#006B34]'
                      : 'bg-red-50 border-red-200 text-red-700 text-xs'
                  }`}
                >
                  {activationFeedback.ok ? (
                    <CheckCircle2 className="w-6 h-6 shrink-0 mt-0.5 animate-bounce" />
                  ) : (
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  )}
                  <div className="space-y-2 flex-1">
                    <p className="font-semibold">{activationFeedback.msg}</p>
                    {activationFeedback.ok && activationFeedback.activatedPlan && (
                      <div className="flex flex-wrap items-center gap-3 pt-1">
                        <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#132238] text-[#FFD400] text-xs font-bold uppercase tracking-wide">
                          {activationFeedback.activatedPlan} Active
                        </span>
                        <button
                          type="button"
                          onClick={() => navigate('/dashboard')}
                          className="text-xs font-bold text-[#006B34] underline hover:text-[#132238]"
                        >
                          Open Dashboard →
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}

              <form onSubmit={handleActivateSubmit} className="mt-6 space-y-4">
                <div>
                  <label htmlFor="activate-country" className="block text-xs font-semibold text-[#132238] mb-1.5">
                    Account Country
                  </label>
                  <select
                    id="activate-country"
                    value={activationCountry}
                    disabled={isLocked}
                    onChange={(e) => setActivationCountry(e.target.value as CountryCode)}
                    className="w-full rounded-xl border border-[#132238]/15 bg-[#F7F9F5]/70 px-4 py-3 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#00A651]/40"
                  >
                    {COUNTRY_LIST.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.name} ({c.currency})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="activate-code-input" className="block text-xs font-semibold text-[#132238] mb-1.5">
                    Activation Code
                  </label>
                  <input
                    id="activate-code-input"
                    type="text"
                    disabled={isLocked}
                    value={activationInput}
                    onChange={(e) => setActivationInput(e.target.value.toUpperCase())}
                    placeholder="AFRI-PRO-XXXXXX"
                    className="w-full rounded-2xl border border-[#132238]/15 bg-[#F7F9F5]/70 px-4 py-4 font-mono text-base font-bold tracking-wider text-center text-[#132238] uppercase focus:outline-none focus:ring-2 focus:ring-[#00A651]/40 focus:border-[#00A651] disabled:opacity-50"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isLocked}
                  className="w-full inline-flex items-center justify-center gap-2 py-4 rounded-2xl bg-[#00A651] hover:bg-[#008A43] text-white font-semibold text-sm transition-colors disabled:opacity-50"
                >
                  Activate
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>

              <div className="mt-6 pt-5 border-t border-[#132238]/8 flex items-center justify-between text-xs text-[#132238]/65">
                <button type="button" onClick={() => navigate('/pay')} className="hover:text-[#00A651] font-medium">
                  Need to buy a code?
                </button>
                <button
                  type="button"
                  onClick={() => navigate(state.isAuthenticated ? '/dashboard' : '/login')}
                  className="hover:text-[#00A651] font-medium"
                >
                  {state.isAuthenticated ? 'Return to Dashboard' : 'Member Login'}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
