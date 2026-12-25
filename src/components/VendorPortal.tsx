import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Receipt,
  Search,
  ShoppingCart,
  TrendingUp,
  User,
  Wallet,
  X,
} from 'lucide-react';
import { useAfriEarn } from '../context/AfriEarnContext';
import { BrandLogo } from './BrandLogo';
import { CountrySelector } from './CountrySelector';
import {
  COUNTRIES,
  COUNTRY_LIST,
  formatLocalAmount,
  getPlanPriceLocal,
  getWholesalePriceLocal,
} from '../utils/coreLogic';
import type { CodeStatus, CountryCode } from '../types/afriearn';

const PACK_SIZES = [10, 20, 50, 100];

export type VendorSection = 'dashboard' | 'buy-codes' | 'my-codes' | 'sales' | 'wallet' | 'profile';

const VENDOR_NAV: { id: VendorSection; label: string; path: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Dashboard', path: '/vendor', icon: LayoutDashboard },
  { id: 'buy-codes', label: 'Buy Codes', path: '/vendor/buy-codes', icon: ShoppingCart },
  { id: 'my-codes', label: 'My Codes', path: '/vendor/my-codes', icon: KeyRound },
  { id: 'sales', label: 'Sales History', path: '/vendor/sales', icon: Receipt },
  { id: 'wallet', label: 'Wallet', path: '/vendor/wallet', icon: Wallet },
  { id: 'profile', label: 'Profile', path: '/vendor/profile', icon: User },
];

export function VendorPortal({ section = 'dashboard' }: { section?: VendorSection }) {
  const {
    state,
    activeVendor,
    navigate,
    setCountry,
    formatMoney,
    depositVendorWallet,
    buyVendorCodePack,
    updateVendor,
    logoutVendor,
    pushToast,
  } = useAfriEarn();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [packPlan, setPackPlan] = useState<'starter' | 'pro'>('starter');
  const [packCountry, setPackCountry] = useState<CountryCode>(activeVendor.country);
  const [packQty, setPackQty] = useState<number>(10);
  const [topUpAmt, setTopUpAmt] = useState<string>('10000');
  const [codeFilter, setCodeFilter] = useState<'ALL' | CodeStatus>('ALL');
  const [codeSearch, setCodeSearch] = useState('');
  const [justBoughtReceipt, setJustBoughtReceipt] = useState<{ count: number; plan: string; country: CountryCode; codes: string[] } | null>(null);

  // Profile form state
  const [profName, setProfName] = useState(activeVendor.name);
  const [profBiz, setProfBiz] = useState(activeVendor.businessName);
  const [profCity, setProfCity] = useState(activeVendor.city);
  const [profWa, setProfWa] = useState(activeVendor.whatsapp);
  const [profPwd, setProfPwd] = useState('');

  const displayCountry = state.selectedCountry;

  // Strictly scoped to this vendor only
  const vendorCodes = useMemo(
    () => state.codes.filter((c) => c.vendorId === activeVendor.id),
    [state.codes, activeVendor.id]
  );
  const starterUnused = vendorCodes.filter((c) => c.plan === 'starter' && c.status === 'Unused').length;
  const proUnused = vendorCodes.filter((c) => c.plan === 'pro' && c.status === 'Unused').length;
  const soldCodes = vendorCodes.filter((c) => c.status === 'Used');

  // Profit calculated strictly from redeemed codes owned by this vendor
  const totalProfitNGN = soldCodes.reduce((sum, c) => {
    const retailNGN = state.settings.planPrices[c.plan].NGN;
    const wholesaleNGN = state.settings.vendorWholesalePrices[c.plan].NGN;
    return sum + Math.max(0, retailNGN - wholesaleNGN);
  }, 0);

  const vendorPurchases = useMemo(
    () => state.vendorPurchases.filter((p) => p.vendorId === activeVendor.id),
    [state.vendorPurchases, activeVendor.id]
  );

  const filteredCodes = vendorCodes.filter((c) => {
    const matchesStatus = codeFilter === 'ALL' || c.status === codeFilter;
    const q = codeSearch.trim().toLowerCase();
    const matchesSearch =
      !q ||
      c.code.toLowerCase().includes(q) ||
      c.plan.toLowerCase().includes(q) ||
      (c.usedByUserName ?? '').toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  // Pack pricing in chosen packCountry
  const unitWholesaleLocal = getWholesalePriceLocal(packPlan, packCountry, state.settings);
  const unitRetailLocal = getPlanPriceLocal(packPlan, packCountry, state.settings);
  const packTotalLocal = Number((unitWholesaleLocal * packQty).toFixed(2));
  const packSavingsLocal = Number(((unitRetailLocal - unitWholesaleLocal) * packQty).toFixed(2));

  const handleBuyPack = () => {
    const res = buyVendorCodePack(activeVendor.id, packPlan, packQty, packCountry);
    if (res.ok && res.codes) {
      setJustBoughtReceipt({
        count: res.codes.length,
        plan: packPlan === 'pro' ? 'Pro' : 'Starter',
        country: packCountry,
        codes: res.codes.map((c) => c.code),
      });
    }
  };

  const copyCode = (val: string) => {
    navigator.clipboard?.writeText(val).catch(() => undefined);
    pushToast({ type: 'success', title: 'Copied', description: val });
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const updates: Partial<typeof activeVendor> = {
      name: profName.trim() || activeVendor.name,
      businessName: profBiz.trim() || activeVendor.businessName,
      city: profCity.trim() || activeVendor.city,
      whatsapp: profWa.trim() || activeVendor.whatsapp,
    };
    if (profPwd.trim()) {
      updates.password = profPwd.trim();
    }
    updateVendor(activeVendor.id, updates);
    setProfPwd('');
  };

  const Sidebar = (
    <div className="h-full flex flex-col bg-[#132238] text-white">
      <div className="px-5 py-6 border-b border-white/10">
        <button type="button" onClick={() => navigate('/vendor')} className="focus-visible:outline-none">
          <BrandLogo variant="dark" size="sm" />
        </button>
        <p className="text-[11px] text-[#FFD400] font-semibold mt-2 truncate">{activeVendor.businessName}</p>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {VENDOR_NAV.map((item) => {
          const Icon = item.icon;
          const active = section === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                navigate(item.path);
                setDrawerOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-2xl text-sm font-medium transition-colors ${
                active ? 'bg-[#00A651] text-white font-semibold' : 'text-white/70 hover:bg-white/8 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-white/10">
        <button
          type="button"
          onClick={logoutVendor}
          className="w-full flex items-center gap-2.5 px-4 py-2.5 rounded-2xl text-sm text-white/75 hover:bg-white/10 hover:text-white transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Logout
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F7F9F5] flex text-[#101613] overflow-x-hidden">
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">{Sidebar}</aside>
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 max-w-[85vw] h-full shadow-2xl">{Sidebar}</div>
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            aria-label="Close menu"
            className="flex-1 bg-black/50"
          />
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 bg-white border-b border-[#132238]/8 px-4 sm:px-6 lg:px-8 min-h-[64px] py-2.5 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open menu"
              className="lg:hidden min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-[#F7F9F5] text-[#132238] shrink-0"
            >
              {drawerOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <div className="min-w-0">
              <h1 className="font-display font-extrabold text-base sm:text-xl text-[#132238] truncate">
                {VENDOR_NAV.find((n) => n.id === section)?.label}
              </h1>
              <p className="text-[11px] text-[#101613]/55 truncate">
                {activeVendor.name} · {activeVendor.city}, {COUNTRIES[activeVendor.country].name}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <CountrySelector value={displayCountry} onChange={setCountry} compact />
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1200px] w-full mx-auto space-y-6 min-w-0">
          {/* DASHBOARD OVERVIEW */}
          {section === 'dashboard' && (
            <div className="space-y-6 min-w-0">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                <div className="rounded-3xl bg-[#132238] text-white p-5">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs text-white/65">Wallet Balance</span>
                    <Wallet className="w-4 h-4 text-[#FFD400]" />
                  </div>
                  <p className="font-display font-extrabold text-2xl tabular-nums">
                    {formatMoney(activeVendor.walletBalanceNGN)}
                  </p>
                </div>

                <div className="rounded-3xl bg-white p-5 border border-[#132238]/8">
                  <span className="text-xs text-[#101613]/60">Starter Remaining</span>
                  <p className="font-display font-extrabold text-3xl text-[#00A651] mt-1 tabular-nums">{starterUnused}</p>
                </div>

                <div className="rounded-3xl bg-white p-5 border border-[#132238]/8">
                  <span className="text-xs text-[#101613]/60">Pro Remaining</span>
                  <p className="font-display font-extrabold text-3xl text-[#132238] mt-1 tabular-nums">{proUnused}</p>
                </div>

                <div className="rounded-3xl bg-white p-5 border border-[#132238]/8">
                  <span className="text-xs text-[#101613]/60">Total Sold</span>
                  <p className="font-display font-extrabold text-3xl text-[#132238] mt-1 tabular-nums">{soldCodes.length}</p>
                </div>

                <div className="rounded-3xl bg-white p-5 border border-[#132238]/8">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-[#101613]/60">Total Profit</span>
                    <TrendingUp className="w-4 h-4 text-[#00A651]" />
                  </div>
                  <p className="font-display font-extrabold text-2xl text-[#00A651] mt-1 tabular-nums">
                    {formatMoney(totalProfitNGN)}
                  </p>
                </div>
              </div>

              <div className="grid lg:grid-cols-12 gap-6">
                <div className="lg:col-span-8 rounded-3xl bg-white p-6 border border-[#132238]/8 overflow-x-auto">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="font-display font-bold text-lg text-[#132238]">Recent Sales</h2>
                    <button
                      type="button"
                      onClick={() => navigate('/vendor/my-codes')}
                      className="text-xs font-semibold text-[#00A651] hover:text-[#132238]"
                    >
                      View All Codes →
                    </button>
                  </div>
                  {soldCodes.length === 0 ? (
                    <p className="text-xs text-[#101613]/60 py-6 text-center">
                      No redeemed codes yet. Share your codes with buyers to track sales live.
                    </p>
                  ) : (
                    <table className="w-full text-left text-xs min-w-[520px]">
                      <thead className="text-[#101613]/55 border-b border-[#132238]/8">
                        <tr>
                          <th className="py-2 pr-3 font-semibold">Code</th>
                          <th className="py-2 pr-3 font-semibold">Plan</th>
                          <th className="py-2 pr-3 font-semibold">Buyer</th>
                          <th className="py-2 text-right font-semibold">Redeemed</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#132238]/6">
                        {soldCodes.slice(0, 6).map((c) => (
                          <tr key={c.code}>
                            <td className="py-3 pr-3 font-mono font-bold text-[#132238]">{c.code}</td>
                            <td className="py-3 pr-3 capitalize">{c.plan}</td>
                            <td className="py-3 pr-3">{c.usedByUserName ?? 'Member'}</td>
                            <td className="py-3 text-right text-[#101613]/65 tabular-nums">
                              {c.usedAt ? c.usedAt.slice(0, 10) : '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>

                <div className="lg:col-span-4 rounded-3xl bg-[#132238] text-white p-6 flex flex-col justify-between gap-6">
                  <div>
                    <p className="text-xs text-[#FFD400] font-semibold">Wholesale Margin</p>
                    <h3 className="font-display font-extrabold text-xl mt-1">Restock Instantly</h3>
                    <p className="text-xs text-white/70 mt-2 leading-relaxed">
                      Generate unique Starter or Pro code packs directly into your inventory in packs of 10, 20, 50, or 100.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('/vendor/buy-codes')}
                    className="w-full py-3.5 rounded-2xl bg-[#00A651] hover:bg-[#008A43] text-white font-semibold text-sm transition-colors"
                  >
                    Buy Code Pack
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* BUY CODES */}
          {section === 'buy-codes' && (
            <div className="rounded-3xl bg-white p-6 sm:p-8 border border-[#132238]/8 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <h2 className="font-display font-extrabold text-xl text-[#132238] flex items-center gap-2">
                    <ShoppingCart className="w-5 h-5 text-[#00A651]" />
                    Buy Wholesale Code Packs
                  </h2>
                  <p className="text-xs text-[#101613]/65 mt-0.5">
                    Codes are paid from your vendor wallet balance and generated uniquely into your account.
                  </p>
                </div>
                <div>
                  <label htmlFor="vp-country" className="block text-[11px] font-semibold text-[#132238]/65 mb-1">
                    Country / Currency
                  </label>
                  <select
                    id="vp-country"
                    value={packCountry}
                    onChange={(e) => {
                      const c = e.target.value as CountryCode;
                      setPackCountry(c);
                      setCountry(c);
                    }}
                    className="rounded-xl border border-[#132238]/15 bg-[#F7F9F5] px-3.5 py-2 text-xs font-semibold"
                  >
                    {COUNTRY_LIST.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.name} ({c.currency})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                {(['starter', 'pro'] as const).map((plan) => {
                  const selected = packPlan === plan;
                  const unitWholesale = getWholesalePriceLocal(plan, packCountry, state.settings);
                  const unitRetail = getPlanPriceLocal(plan, packCountry, state.settings);
                  return (
                    <button
                      key={plan}
                      type="button"
                      onClick={() => setPackPlan(plan)}
                      className={`rounded-2xl p-5 border-2 text-left transition-all ${
                        selected ? 'border-[#00A651] bg-[#00A651]/6' : 'border-[#132238]/10 hover:border-[#132238]/25'
                      }`}
                    >
                      <p className="font-display font-bold text-base text-[#132238] capitalize">{plan} Codes</p>
                      <div className="mt-2 flex items-baseline gap-2 tabular-nums">
                        <span className="font-display font-extrabold text-2xl text-[#00A651]">
                          {formatLocalAmount(unitWholesale, packCountry)}
                        </span>
                        <span className="text-xs text-[#101613]/50 line-through">
                          {formatLocalAmount(unitRetail, packCountry)} sell price
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div>
                <p className="text-xs font-semibold text-[#132238] mb-2">Select Pack Quantity</p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {PACK_SIZES.map((qty) => (
                    <button
                      key={qty}
                      type="button"
                      onClick={() => setPackQty(qty)}
                      className={`min-h-[48px] py-3 rounded-xl border text-sm font-bold tabular-nums transition-colors ${
                        packQty === qty
                          ? 'bg-[#132238] text-white border-[#132238]'
                          : 'bg-[#F7F9F5] text-[#132238] border-[#132238]/10 hover:border-[#00A651]'
                      }`}
                    >
                      {qty}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl bg-[#F7F9F5] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="tabular-nums">
                  <p className="text-xs text-[#101613]/65">
                    {packQty} × {packPlan === 'pro' ? 'Pro' : 'Starter'} codes ({formatLocalAmount(unitWholesaleLocal, packCountry)} each)
                  </p>
                  <p className="text-xs text-[#00A651] font-semibold mt-0.5">
                    Projected profit: {formatLocalAmount(packSavingsLocal, packCountry)}
                  </p>
                  <p className="text-[11px] text-[#101613]/55 mt-1">
                    Wallet balance: {formatMoney(activeVendor.walletBalanceNGN)}
                  </p>
                </div>
                <div className="text-left sm:text-right">
                  <p className="font-display font-extrabold text-3xl text-[#132238] tabular-nums">
                    {formatLocalAmount(packTotalLocal, packCountry)}
                  </p>
                  <button
                    type="button"
                    onClick={handleBuyPack}
                    className="mt-2 px-6 py-2.5 rounded-xl bg-[#00A651] hover:bg-[#008A43] text-white text-xs font-semibold transition-colors"
                  >
                    Pay & Generate {packQty} Codes
                  </button>
                </div>
              </div>

              {justBoughtReceipt && (
                <div className="rounded-2xl bg-[#00A651]/8 border border-[#00A651]/30 p-5 space-y-3">
                  <div className="flex items-center gap-2 text-sm font-bold text-[#006B34]">
                    <CheckCircle2 className="w-5 h-5" />
                    Success — {justBoughtReceipt.count} unique {justBoughtReceipt.plan} codes generated for {COUNTRIES[justBoughtReceipt.country].name}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {justBoughtReceipt.codes.slice(0, 6).map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => copyCode(c)}
                        className="font-mono text-xs font-bold bg-white border border-[#00A651]/30 text-[#132238] px-3 py-1.5 rounded-lg inline-flex items-center gap-1.5"
                      >
                        {c} <Copy className="w-3 h-3 text-[#00A651]" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* MY CODES (read-only inventory — no edit/delete allowed) */}
          {section === 'my-codes' && (
            <div className="rounded-3xl bg-white p-6 sm:p-7 border border-[#132238]/8 space-y-4 overflow-x-auto">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="relative w-full md:w-72">
                  <Search className="w-4 h-4 text-[#132238]/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    value={codeSearch}
                    onChange={(e) => setCodeSearch(e.target.value)}
                    placeholder="Search code or buyer..."
                    className="w-full rounded-xl bg-[#F7F9F5] border border-[#132238]/12 pl-10 pr-4 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#00A651]/35"
                  />
                </div>
                <div className="inline-flex items-center gap-1 p-1 bg-[#F7F9F5] rounded-xl self-start">
                  {(['ALL', 'Unused', 'Used', 'Expired'] as const).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setCodeFilter(s)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                        codeFilter === s ? 'bg-[#132238] text-white' : 'text-[#132238]/70'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              <table className="w-full text-left text-xs min-w-[720px]">
                <thead className="text-[#101613]/55 border-b border-[#132238]/8">
                  <tr>
                    <th className="py-2.5 pr-4 font-semibold">Code</th>
                    <th className="py-2.5 pr-4 font-semibold">Plan</th>
                    <th className="py-2.5 pr-4 font-semibold">Country</th>
                    <th className="py-2.5 pr-4 font-semibold">Generated</th>
                    <th className="py-2.5 pr-4 font-semibold">Status</th>
                    <th className="py-2.5 pr-4 font-semibold">Used By / When</th>
                    <th className="py-2.5 text-right font-semibold">Copy</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#132238]/6">
                  {filteredCodes.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-[#101613]/55">
                        No codes match your filter.
                      </td>
                    </tr>
                  ) : (
                    filteredCodes.map((code) => (
                      <tr key={code.code}>
                        <td className="py-3 pr-4 font-mono font-bold text-[#132238]">{code.code}</td>
                        <td className="py-3 pr-4 capitalize">{code.plan}</td>
                        <td className="py-3 pr-4">{COUNTRIES[code.country].name}</td>
                        <td className="py-3 pr-4 text-[#101613]/65 tabular-nums">{code.createdAt.slice(0, 10)}</td>
                        <td
                          className={`py-3 pr-4 font-semibold ${
                            code.status === 'Unused'
                              ? 'text-[#00A651]'
                              : code.status === 'Used'
                              ? 'text-[#132238]'
                              : 'text-red-500'
                          }`}
                        >
                          {code.status}
                        </td>
                        <td className="py-3 pr-4 text-[#101613]/70">
                          {code.usedByUserName
                            ? `${code.usedByUserName} (${code.usedAt ? code.usedAt.slice(0, 10) : 'redeemed'})`
                            : '—'}
                        </td>
                        <td className="py-3 text-right">
                          <button
                            type="button"
                            onClick={() => copyCode(code.code)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#F7F9F5] hover:bg-[#00A651] hover:text-white text-[#132238] font-semibold transition-colors"
                          >
                            <Copy className="w-3 h-3" /> Copy
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* SALES HISTORY */}
          {section === 'sales' && (
            <div className="space-y-6">
              <div className="rounded-3xl bg-white p-6 sm:p-7 border border-[#132238]/8 overflow-x-auto">
                <h2 className="font-display font-bold text-lg text-[#132238] mb-4">Redeemed Customer Sales</h2>
                <table className="w-full text-left text-xs min-w-[600px]">
                  <thead className="text-[#101613]/55 border-b border-[#132238]/8">
                    <tr>
                      <th className="py-2.5 pr-4 font-semibold">Code</th>
                      <th className="py-2.5 pr-4 font-semibold">Plan</th>
                      <th className="py-2.5 pr-4 font-semibold">Buyer</th>
                      <th className="py-2.5 pr-4 font-semibold">Date Used</th>
                      <th className="py-2.5 text-right font-semibold">Margin Earned</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#132238]/6">
                    {soldCodes.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-6 text-center text-[#101613]/55">
                          No customer redemptions recorded yet.
                        </td>
                      </tr>
                    ) : (
                      soldCodes.map((c) => {
                        const profit = Math.max(
                          0,
                          state.settings.planPrices[c.plan].NGN - state.settings.vendorWholesalePrices[c.plan].NGN
                        );
                        return (
                          <tr key={c.code}>
                            <td className="py-3 pr-4 font-mono font-bold text-[#132238]">{c.code}</td>
                            <td className="py-3 pr-4 capitalize">{c.plan}</td>
                            <td className="py-3 pr-4">{c.usedByUserName ?? 'Member'}</td>
                            <td className="py-3 pr-4 tabular-nums">{c.usedAt ? c.usedAt.slice(0, 10) : '—'}</td>
                            <td className="py-3 text-right font-bold text-[#00A651] tabular-nums">
                              +{formatMoney(profit)}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              <div className="rounded-3xl bg-white p-6 sm:p-7 border border-[#132238]/8 overflow-x-auto">
                <h2 className="font-display font-bold text-lg text-[#132238] mb-4">Wholesale Stock Orders</h2>
                <table className="w-full text-left text-xs min-w-[600px]">
                  <thead className="text-[#101613]/55 border-b border-[#132238]/8">
                    <tr>
                      <th className="py-2.5 pr-4 font-semibold">Receipt</th>
                      <th className="py-2.5 pr-4 font-semibold">Date</th>
                      <th className="py-2.5 pr-4 font-semibold">Plan</th>
                      <th className="py-2.5 pr-4 font-semibold">Qty</th>
                      <th className="py-2.5 text-right font-semibold">Total Paid</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#132238]/6">
                    {vendorPurchases.map((p) => (
                      <tr key={p.id}>
                        <td className="py-3 pr-4 font-mono font-semibold text-[#132238]">{p.receiptRef}</td>
                        <td className="py-3 pr-4 text-[#101613]/65 tabular-nums">{p.createdAt.slice(0, 10)}</td>
                        <td className="py-3 pr-4 capitalize">{p.plan}</td>
                        <td className="py-3 pr-4 tabular-nums">{p.quantity}</td>
                        <td className="py-3 text-right font-bold text-[#132238] tabular-nums">
                          {formatMoney(p.totalNGN)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* WALLET */}
          {section === 'wallet' && (
            <div className="grid lg:grid-cols-12 gap-6">
              <div className="lg:col-span-5 rounded-3xl bg-[#132238] text-white p-7 space-y-3">
                <p className="text-xs text-white/65">Available Vendor Wallet</p>
                <p className="font-display font-extrabold text-4xl tabular-nums">
                  {formatMoney(activeVendor.walletBalanceNGN)}
                </p>
                <p className="text-xs text-white/65 pt-2">
                  Used strictly to purchase wholesale Starter and Pro activation code packs.
                </p>
              </div>
              <div className="lg:col-span-7 rounded-3xl bg-white p-7 border border-[#132238]/8 space-y-4">
                <h2 className="font-display font-bold text-lg text-[#132238] flex items-center gap-2">
                  <Plus className="w-5 h-5 text-[#00A651]" /> Fund Vendor Wallet
                </h2>
                <div>
                  <label htmlFor="v-topup" className="block text-xs font-semibold text-[#132238] mb-1">
                    Deposit Amount (NGN base)
                  </label>
                  <input
                    id="v-topup"
                    type="number"
                    min={800}
                    value={topUpAmt}
                    onChange={(e) => setTopUpAmt(e.target.value)}
                    className="w-full rounded-xl border border-[#132238]/15 bg-[#F7F9F5]/60 px-4 py-3 text-sm font-semibold tabular-nums"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => depositVendorWallet(activeVendor.id, Number(topUpAmt) || 0)}
                  className="px-6 py-3 rounded-xl bg-[#00A651] hover:bg-[#008A43] text-white text-sm font-semibold transition-colors"
                >
                  Add Funds to Wallet
                </button>
              </div>
            </div>
          )}

          {/* PROFILE */}
          {section === 'profile' && (
            <div className="max-w-xl rounded-3xl bg-white p-7 border border-[#132238]/8">
              <h2 className="font-display font-bold text-lg text-[#132238] mb-5">Vendor Profile</h2>
              <form onSubmit={handleSaveProfile} className="space-y-4">
                <div>
                  <label htmlFor="vp-name" className="block text-xs font-semibold text-[#132238] mb-1">Contact Name</label>
                  <input id="vp-name" value={profName} onChange={(e) => setProfName(e.target.value)} className="w-full rounded-xl border border-[#132238]/15 px-4 py-2.5 text-sm" />
                </div>
                <div>
                  <label htmlFor="vp-biz" className="block text-xs font-semibold text-[#132238] mb-1">Business Name</label>
                  <input id="vp-biz" value={profBiz} onChange={(e) => setProfBiz(e.target.value)} className="w-full rounded-xl border border-[#132238]/15 px-4 py-2.5 text-sm" />
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="vp-city" className="block text-xs font-semibold text-[#132238] mb-1">City</label>
                    <input id="vp-city" value={profCity} onChange={(e) => setProfCity(e.target.value)} className="w-full rounded-xl border border-[#132238]/15 px-4 py-2.5 text-sm" />
                  </div>
                  <div>
                    <label htmlFor="vp-wa" className="block text-xs font-semibold text-[#132238] mb-1">WhatsApp Number</label>
                    <input id="vp-wa" value={profWa} onChange={(e) => setProfWa(e.target.value)} className="w-full rounded-xl border border-[#132238]/15 px-4 py-2.5 text-sm" />
                  </div>
                </div>
                <div>
                  <label htmlFor="vp-pwd" className="block text-xs font-semibold text-[#132238] mb-1">New Password (optional)</label>
                  <input id="vp-pwd" type="password" value={profPwd} onChange={(e) => setProfPwd(e.target.value)} placeholder="Leave blank to keep current" className="w-full rounded-xl border border-[#132238]/15 px-4 py-2.5 text-sm" />
                </div>
                <button type="submit" className="px-6 py-3 rounded-xl bg-[#00A651] hover:bg-[#008A43] text-white text-sm font-semibold transition-colors">
                  Save Changes
                </button>
              </form>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
