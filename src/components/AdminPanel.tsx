import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Ban,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  Download,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  Search,
  Settings,
  SlidersHorizontal,
  Store,
  Trash2,
  Users,
  Wallet,
} from 'lucide-react';
import { useAfriEarn } from '../context/AfriEarnContext';
import { buildEmailTemplates } from '../data/seedData';
import { AdminContentManager } from './AdminContentManager';
import { BrandLogo } from './BrandLogo';
import { CountrySelector } from './CountrySelector';
import { COUNTRIES, COUNTRY_LIST, ordinalSuffix } from '../utils/coreLogic';
import type { CountryCode, WithdrawalRequest } from '../types/afriearn';

type AdminTab =
  | 'overview'
  | 'users'
  | 'withdrawals'
  | 'schedule'
  | 'codes'
  | 'vendors'
  | 'content'
  | 'settings'
  | 'emails';

const ADMIN_NAV: { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'withdrawals', label: 'Withdrawals & Batches', icon: Wallet },
  { id: 'schedule', label: 'Payout Schedule', icon: Calendar },
  { id: 'users', label: 'Users', icon: Users },
  { id: 'codes', label: 'Activation Codes', icon: KeyRound },
  { id: 'vendors', label: 'Vendors', icon: Store },
  { id: 'content', label: 'Tasks, Videos & Courses', icon: BookOpen },
  { id: 'settings', label: 'Live Settings', icon: Settings },
  { id: 'emails', label: 'Email Templates', icon: Mail },
];

export function AdminPanel() {
  const {
    state,
    navigate,
    setCountry,
    formatMoney,
    logoutAdmin,
    updateSettings,
    updateUserByAdmin,
    addVendor,
    updateVendor,
    cancelActivationCode,
    updateWithdrawalStatus,
    bulkMarkBatchPaid,
    addPayoutDay,
    updatePayoutDay,
    deletePayoutDay,
    pushToast,
  } = useAfriEarn();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Filters & Selections
  const [userSearch, setUserSearch] = useState('');
  const [codeSearch, setCodeSearch] = useState('');
  const [codeStatusFilter, setCodeStatusFilter] = useState<string>('ALL');
  const [selectedBatchId, setSelectedBatchId] = useState<string | null>(null);
  const [batchCountryFilter, setBatchCountryFilter] = useState<CountryCode | 'ALL'>('ALL');
  const [batchBankFilter, setBatchBankFilter] = useState<string>('');
  const emailTemplates = useMemo(() => buildEmailTemplates(state.settings), [state.settings]);
  const [selectedEmailId, setSelectedEmailId] = useState<string>('welcome');

  // Add Vendor Form
  const [newVName, setNewVName] = useState('');
  const [newVBiz, setNewVBiz] = useState('');
  const [newVCountry, setNewVCountry] = useState<CountryCode>('NG');
  const [newVWa, setNewVWa] = useState('');
  const [newVCity, setNewVCity] = useState('');
  const [newVEmail, setNewVEmail] = useState('');

  // Add Payout Schedule Day
  const [newDayNum, setNewDayNum] = useState('20');
  const [newDayLabel, setNewDayLabel] = useState('20th Bonus Batch');
  const [newDayCutoff, setNewDayCutoff] = useState('1');
  const [newDayTime, setNewDayTime] = useState('14:00 WAT');
  const [newDayMax, setNewDayMax] = useState('2000');
  const [newDayNote, setNewDayNote] = useState('');
  const [newDayIsSpecial, setNewDayIsSpecial] = useState(false);
  const [newDayISO, setNewDayISO] = useState('2027-01-20');

  // Live metrics
  const usersByCountry = useMemo(() => {
    const map: Record<CountryCode, number> = { NG: 0, KE: 0, GH: 0, ZA: 0 };
    state.users.forEach((u) => {
      map[u.country] += 1;
    });
    return map;
  }, [state.users]);

  const directSalesNGN = state.codes
    .filter((c) => c.source === 'direct')
    .reduce((sum, c) => sum + c.pricePaidNGN, 0);
  const vendorSalesNGN = state.vendorPurchases.reduce((sum, p) => sum + p.totalNGN, 0);
  const totalDepositsNGN = state.transactions
    .filter((t) => t.type === 'deposit')
    .reduce((sum, t) => sum + Math.max(0, t.amountNGN), 0);
  const pendingWithdrawalsTotalNGN = state.withdrawals
    .filter((w) => w.status === 'Pending' || w.status === 'Approved')
    .reduce((sum, w) => sum + w.amountNGN, 0);
  const codesGeneratedCount = state.codes.length;
  const codesUsedCount = state.codes.filter((c) => c.status === 'Used').length;

  // Group withdrawals by batch
  const batchGroups = useMemo(() => {
    const map = new Map<
      string,
      { batchId: string; label: string; payoutDateISO: string; items: WithdrawalRequest[]; totalNGN: number; byCountry: Record<CountryCode, number> }
    >();
    state.withdrawals.forEach((w) => {
      const existing = map.get(w.batchId);
      if (existing) {
        existing.items.push(w);
        existing.totalNGN += w.amountNGN;
        existing.byCountry[w.country] += w.amountNGN;
      } else {
        const byCountry: Record<CountryCode, number> = { NG: 0, KE: 0, GH: 0, ZA: 0 };
        byCountry[w.country] = w.amountNGN;
        map.set(w.batchId, {
          batchId: w.batchId,
          label: w.batchLabel,
          payoutDateISO: w.payoutDateISO,
          items: [w],
          totalNGN: w.amountNGN,
          byCountry,
        });
      }
    });
    return Array.from(map.values()).sort((a, b) => b.payoutDateISO.localeCompare(a.payoutDateISO));
  }, [state.withdrawals]);

  const activeBatch = batchGroups.find((b) => b.batchId === selectedBatchId) ?? null;

  const exportBatchCSV = (batchId: string) => {
    const batch = batchGroups.find((b) => b.batchId === batchId);
    if (!batch) return;
    const rows = [
      ['ID', 'User', 'Country', 'Bank', 'AccountNumber', 'AmountNGN', 'NetNGN', 'Status', 'PayoutDate'],
      ...batch.items.map((w) => [
        w.id,
        w.userName,
        w.country,
        w.bankName,
        w.accountNumber,
        String(w.amountNGN),
        String(w.netAmountNGN),
        w.status,
        w.payoutDateISO,
      ]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `afriearn-${batch.batchId}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast({ type: 'success', title: 'Batch CSV exported' });
  };

  const monthlyRevenueBars = [
    { month: 'Jul', direct: 38, vendor: 62 },
    { month: 'Aug', direct: 45, vendor: 74 },
    { month: 'Sep', direct: 52, vendor: 88 },
    { month: 'Oct', direct: 64, vendor: 102 },
    { month: 'Nov', direct: 78, vendor: 118 },
    { month: 'Dec', direct: 96, vendor: 138 },
  ];

  const Sidebar = (
    <div className="h-full flex flex-col bg-[#132238] text-white">
      <div className="px-5 py-6 border-b border-white/10">
        <button type="button" onClick={() => navigate('/')} className="focus-visible:outline-none">
          <BrandLogo variant="dark" size="sm" />
        </button>
        <p className="text-[11px] text-[#FFD400] font-semibold mt-2">
          {state.admins.find((a) => a.id === state.adminSessionId)?.name ?? 'AfriEarn Admin'} ·{' '}
          {state.admins.find((a) => a.id === state.adminSessionId)?.role ?? 'Super Admin'}
        </p>
      </div>
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {ADMIN_NAV.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTab(item.id);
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
      <div className="p-4 border-t border-white/10 space-y-2">
        <button
          type="button"
          onClick={logoutAdmin}
          className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold"
        >
          <LogOut className="w-3.5 h-3.5" /> Logout Admin
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F7F9F5] flex overflow-x-hidden">
      <aside className="hidden lg:block w-68 shrink-0 sticky top-0 h-screen">{Sidebar}</aside>
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-68 max-w-[85vw] h-full shadow-2xl">{Sidebar}</div>
          <button type="button" onClick={() => setDrawerOpen(false)} aria-label="Close sidebar" className="flex-1 bg-black/50" />
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 bg-white border-b border-[#132238]/8 px-4 sm:px-6 lg:px-8 min-h-[64px] py-2.5 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open admin menu"
              className="lg:hidden min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-[#F7F9F5] text-[#132238] shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="font-display font-extrabold text-base sm:text-xl text-[#132238] truncate">
              {ADMIN_NAV.find((n) => n.id === tab)?.label}
            </h1>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <CountrySelector value={state.selectedCountry} onChange={setCountry} compact />
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1200px] w-full mx-auto space-y-6 min-w-0">
          {/* OVERVIEW */}
          {tab === 'overview' && (
            <div className="space-y-6 min-w-0">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="rounded-3xl bg-[#132238] text-white p-6">
                  <p className="text-xs text-white/65">Total Registered Users</p>
                  <p className="font-display font-extrabold text-3xl mt-1 tabular-nums">{state.users.length}</p>
                  <p className="text-[11px] text-[#FFD400] mt-2 tabular-nums">
                    NG {usersByCountry.NG} · KE {usersByCountry.KE} · GH {usersByCountry.GH} · ZA {usersByCountry.ZA}
                  </p>
                </div>
                <div className="rounded-3xl bg-white p-6 border border-[#132238]/8">
                  <p className="text-xs text-[#101613]/60">Direct vs Vendor Sales</p>
                  <p className="font-display font-extrabold text-3xl text-[#00A651] mt-1 tabular-nums">
                    {formatMoney(directSalesNGN + vendorSalesNGN)}
                  </p>
                  <p className="text-[11px] text-[#101613]/60 mt-2 tabular-nums">
                    Direct {formatMoney(directSalesNGN)} · Vendor {formatMoney(vendorSalesNGN)}
                  </p>
                </div>
                <div className="rounded-3xl bg-white p-6 border border-[#132238]/8">
                  <p className="text-xs text-[#101613]/60">Codes Generated / Used</p>
                  <p className="font-display font-extrabold text-3xl text-[#132238] mt-1 tabular-nums">
                    {codesGeneratedCount} / {codesUsedCount}
                  </p>
                  <p className="text-[11px] text-[#101613]/60 mt-2">
                    Total deposits: {formatMoney(totalDepositsNGN)}
                  </p>
                </div>
                <div className="rounded-3xl bg-white p-6 border border-[#132238]/8">
                  <p className="text-xs text-[#101613]/60">Pending Withdrawals</p>
                  <p className="font-display font-extrabold text-3xl text-[#FF8A00] mt-1 tabular-nums">
                    {formatMoney(pendingWithdrawalsTotalNGN)}
                  </p>
                  <p className="text-[11px] text-[#101613]/60 mt-2 tabular-nums">
                    {state.withdrawals.filter((w) => w.status === 'Pending' || w.status === 'Approved').length} queued requests
                  </p>
                </div>
              </div>

              {/* Revenue Chart */}
              <div className="rounded-3xl bg-white p-5 sm:p-7 border border-[#132238]/8 min-w-0">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
                  <div>
                    <h2 className="font-display font-bold text-lg text-[#132238]">Revenue Overview</h2>
                    <p className="text-xs text-[#101613]/60">Direct online sales vs wholesale vendor pack volume</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-4 text-xs font-medium">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-3 h-3 rounded bg-[#00A651]" /> Direct Sales
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-3 h-3 rounded bg-[#FF8A00]" /> Vendor Packs
                    </span>
                  </div>
                </div>
                <div className="overflow-x-auto pb-1">
                  <div className="relative h-60 min-w-[300px] flex items-end justify-between gap-2 sm:gap-6 lg:gap-8 pt-8 border-b border-[#132238]/12">
                    {/* Subtle horizontal chart guidelines */}
                    <div className="absolute inset-x-0 top-8 bottom-8 flex flex-col justify-between pointer-events-none">
                      {[150, 100, 50].map((v) => (
                        <div key={v} className="w-full border-t border-dashed border-[#132238]/8" />
                      ))}
                    </div>
                    {monthlyRevenueBars.map((b) => (
                      <div key={b.month} className="relative z-10 flex-1 min-w-0 flex flex-col items-center gap-2 h-full justify-end">
                        <div className="w-full max-w-[64px] flex items-end gap-1 sm:gap-1.5 h-full">
                          <div className="flex-1 min-w-0 flex flex-col items-center justify-end h-full">
                            <span className="text-[9px] sm:text-[10px] font-semibold text-[#00A651] tabular-nums mb-1 leading-none">{b.direct}k</span>
                            <div
                              className="w-full rounded-t-lg bg-[#00A651] transition-all"
                              style={{ height: `${(b.direct / 160) * 100}%` }}
                            />
                          </div>
                          <div className="flex-1 min-w-0 flex flex-col items-center justify-end h-full">
                            <span className="text-[9px] sm:text-[10px] font-semibold text-[#D97706] tabular-nums mb-1 leading-none">{b.vendor}k</span>
                            <div
                              className="w-full rounded-t-lg bg-gradient-to-t from-[#FF8A00] to-[#FFD400] transition-all"
                              style={{ height: `${(b.vendor / 160) * 100}%` }}
                            />
                          </div>
                        </div>
                        <span className="text-[11px] sm:text-xs font-semibold text-[#132238]/75 pb-2">{b.month}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* WITHDRAWALS GROUPED BY BATCH */}
          {tab === 'withdrawals' && (
            <div className="space-y-6">
              {activeBatch ? (
                <div className="space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <button
                        type="button"
                        onClick={() => setSelectedBatchId(null)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#00A651] mb-1"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" /> All Payout Batches
                      </button>
                      <h2 className="font-display font-extrabold text-2xl text-[#132238]">
                        {activeBatch.label} — {activeBatch.items.length} users — {formatMoney(activeBatch.totalNGN)}
                      </h2>
                      <p className="text-xs text-[#101613]/65 mt-0.5 tabular-nums">
                        NG: {formatMoney(activeBatch.byCountry.NG)} · KE: {formatMoney(activeBatch.byCountry.KE)} · GH:{' '}
                        {formatMoney(activeBatch.byCountry.GH)} · ZA: {formatMoney(activeBatch.byCountry.ZA)}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => exportBatchCSV(activeBatch.batchId)}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white border border-[#132238]/15 text-xs font-semibold text-[#132238]"
                      >
                        <Download className="w-3.5 h-3.5" /> Export CSV
                      </button>
                      <button
                        type="button"
                        onClick={() => bulkMarkBatchPaid(activeBatch.batchId)}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#00A651] text-white text-xs font-semibold"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Mark Batch Paid
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-3">
                    <select
                      aria-label="Filter batch by country"
                      value={batchCountryFilter}
                      onChange={(e) => setBatchCountryFilter(e.target.value as CountryCode | 'ALL')}
                      className="rounded-xl bg-white border border-[#132238]/12 px-3 py-2 text-xs font-semibold"
                    >
                      <option value="ALL">All Countries</option>
                      {COUNTRY_LIST.map((c) => (
                        <option key={c.code} value={c.code}>{c.name}</option>
                      ))}
                    </select>
                    <input
                      type="text"
                      placeholder="Filter by bank or user..."
                      value={batchBankFilter}
                      onChange={(e) => setBatchBankFilter(e.target.value)}
                      className="rounded-xl bg-white border border-[#132238]/12 px-3.5 py-2 text-xs"
                    />
                  </div>

                  <div className="rounded-3xl bg-white p-6 border border-[#132238]/8 overflow-x-auto">
                    <table className="w-full text-left text-xs min-w-[740px]">
                      <thead className="text-[#101613]/55 border-b border-[#132238]/8">
                        <tr>
                          <th className="py-2.5 pr-4 font-semibold">User</th>
                          <th className="py-2.5 pr-4 font-semibold">Country</th>
                          <th className="py-2.5 pr-4 font-semibold">Bank / Account</th>
                          <th className="py-2.5 pr-4 font-semibold">Amount</th>
                          <th className="py-2.5 pr-4 font-semibold">Status</th>
                          <th className="py-2.5 text-right font-semibold">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#132238]/6">
                        {activeBatch.items
                          .filter(
                            (w) =>
                              (batchCountryFilter === 'ALL' || w.country === batchCountryFilter) &&
                              (!batchBankFilter.trim() ||
                                w.bankName.toLowerCase().includes(batchBankFilter.toLowerCase()) ||
                                w.userName.toLowerCase().includes(batchBankFilter.toLowerCase()))
                          )
                          .map((w) => (
                            <tr key={w.id}>
                              <td className="py-3 pr-4 font-semibold text-[#132238]">{w.userName}</td>
                              <td className="py-3 pr-4">{COUNTRIES[w.country].name}</td>
                              <td className="py-3 pr-4 font-mono text-[#101613]/75">
                                {w.bankName} · {w.accountNumber}
                              </td>
                              <td className="py-3 pr-4 font-bold tabular-nums">{formatMoney(w.amountNGN)}</td>
                              <td
                                className={`py-3 pr-4 font-semibold ${
                                  w.status === 'Paid'
                                    ? 'text-[#00A651]'
                                    : w.status === 'Approved'
                                    ? 'text-[#132238]'
                                    : w.status === 'Rejected'
                                    ? 'text-red-500'
                                    : 'text-[#FF8A00]'
                                }`}
                              >
                                {w.status}
                              </td>
                              <td className="py-3 text-right space-x-1.5 whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() => updateWithdrawalStatus(w.id, 'Approved')}
                                  className="px-2.5 py-1 rounded-lg bg-[#132238] text-white font-semibold"
                                >
                                  Approve
                                </button>
                                <button
                                  type="button"
                                  onClick={() => updateWithdrawalStatus(w.id, 'Paid')}
                                  className="px-2.5 py-1 rounded-lg bg-[#00A651] text-white font-semibold"
                                >
                                  Paid
                                </button>
                                <button
                                  type="button"
                                  onClick={() => updateWithdrawalStatus(w.id, 'Rejected')}
                                  className="px-2.5 py-1 rounded-lg bg-red-50 text-red-600 font-semibold"
                                >
                                  Reject
                                </button>
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div>
                    <h2 className="font-display font-extrabold text-2xl text-[#132238]">Withdrawal Batches</h2>
                    <p className="text-xs text-[#101613]/65">Click any payout batch to inspect users, filter by country or bank, export CSV, and settle.</p>
                  </div>
                  <div className="grid gap-4">
                    {batchGroups.map((batch) => (
                      <button
                        key={batch.batchId}
                        type="button"
                        onClick={() => setSelectedBatchId(batch.batchId)}
                        className="text-left rounded-3xl bg-white p-6 border border-[#132238]/8 hover:border-[#00A651]/40 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-4"
                      >
                        <div>
                          <p className="font-display font-extrabold text-lg text-[#132238]">
                            {batch.label} — {batch.items.length} user{batch.items.length === 1 ? '' : 's'} —{' '}
                            <span className="text-[#00A651] tabular-nums">{formatMoney(batch.totalNGN)}</span>
                          </p>
                          <p className="text-xs text-[#101613]/60 mt-1 tabular-nums">
                            Payout Date: {batch.payoutDateISO} · NG {formatMoney(batch.byCountry.NG)} · KE{' '}
                            {formatMoney(batch.byCountry.KE)} · GH {formatMoney(batch.byCountry.GH)} · ZA{' '}
                            {formatMoney(batch.byCountry.ZA)}
                          </p>
                        </div>
                        <span className="text-xs font-semibold text-[#00A651] shrink-0">Open Batch →</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* PAYOUT SCHEDULE MANAGER */}
          {tab === 'schedule' && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display font-extrabold text-2xl text-[#132238]">Payout Schedule Manager</h2>
                <p className="text-xs text-[#101613]/65">
                  Configure recurring monthly payout dates (e.g., 5th, 15th, 25th) or add special one-off settlement dates. Changes reflect immediately in every user wallet.
                </p>
              </div>

              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {state.payoutSchedule.map((day) => (
                  <div key={day.id} className="rounded-3xl bg-white p-6 border border-[#132238]/8 flex flex-col justify-between gap-4">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-display font-extrabold text-lg text-[#132238]">{day.label}</p>
                          <p className="text-xs text-[#101613]/60 tabular-nums">
                            {day.isSpecialDate ? `Special: ${day.specificDateISO}` : `Every ${ordinalSuffix(day.dayOfMonth)} of month`} · {day.payoutTime}
                          </p>
                        </div>
                        <span
                          className={`text-xs font-semibold ${
                            !day.enabled ? 'text-red-500' : day.closedEarly ? 'text-[#FF8A00]' : 'text-[#00A651]'
                          }`}
                        >
                          {!day.enabled ? 'Disabled' : day.closedEarly ? 'Closed Early' : 'Active'}
                        </span>
                      </div>
                      <p className="text-xs text-[#101613]/70 mt-3 leading-relaxed">
                        Cut-off: {day.cutoffDaysBefore} day(s) before at 23:59 · Max {day.maxUsers.toLocaleString()} users
                      </p>
                      {day.note && <p className="text-xs text-[#132238]/65 mt-2">{day.note}</p>}
                    </div>
                    <div className="pt-3 border-t border-[#132238]/6 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => updatePayoutDay(day.id, { enabled: !day.enabled })}
                        className="px-3 py-1.5 rounded-lg bg-[#F7F9F5] text-xs font-semibold text-[#132238]"
                      >
                        {day.enabled ? 'Disable' : 'Enable'}
                      </button>
                      <button
                        type="button"
                        onClick={() => updatePayoutDay(day.id, { closedEarly: !day.closedEarly })}
                        className="px-3 py-1.5 rounded-lg bg-[#F7F9F5] text-xs font-semibold text-[#FF8A00]"
                      >
                        {day.closedEarly ? 'Reopen Batch' : 'Close Early'}
                      </button>
                      <button
                        type="button"
                        onClick={() => deletePayoutDay(day.id)}
                        aria-label={`Delete ${day.label}`}
                        className="p-1.5 rounded-lg bg-red-50 text-red-600 ml-auto"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Add new payout date */}
              <div className="rounded-3xl bg-white p-7 border border-[#132238]/8">
                <h3 className="font-display font-bold text-base text-[#132238] mb-4">Add Payout Date or Special Batch</h3>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    addPayoutDay({
                      dayOfMonth: Math.max(1, Math.min(31, Number(newDayNum) || 20)),
                      label: newDayLabel.trim() || `${ordinalSuffix(Number(newDayNum) || 20)} Batch`,
                      cutoffDaysBefore: Math.max(0, Number(newDayCutoff) || 1),
                      payoutTime: newDayTime,
                      maxUsers: Number(newDayMax) || 2000,
                      note: newDayNote,
                      enabled: true,
                      closedEarly: false,
                      isSpecialDate: newDayIsSpecial,
                      specificDateISO: newDayIsSpecial ? newDayISO : undefined,
                    });
                    setNewDayNote('');
                  }}
                  className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4"
                >
                  <input value={newDayLabel} onChange={(e) => setNewDayLabel(e.target.value)} placeholder="Batch Label" className="rounded-xl border border-[#132238]/15 px-3.5 py-2.5 text-sm" />
                  {newDayIsSpecial ? (
                    <input type="date" value={newDayISO} onChange={(e) => setNewDayISO(e.target.value)} className="rounded-xl border border-[#132238]/15 px-3.5 py-2.5 text-sm" />
                  ) : (
                    <input type="number" min={1} max={31} value={newDayNum} onChange={(e) => setNewDayNum(e.target.value)} placeholder="Day (1-31)" className="rounded-xl border border-[#132238]/15 px-3.5 py-2.5 text-sm" />
                  )}
                  <input type="number" min={0} max={7} value={newDayCutoff} onChange={(e) => setNewDayCutoff(e.target.value)} placeholder="Cut-off days before" className="rounded-xl border border-[#132238]/15 px-3.5 py-2.5 text-sm" />
                  <input value={newDayTime} onChange={(e) => setNewDayTime(e.target.value)} placeholder="Payout Time" className="rounded-xl border border-[#132238]/15 px-3.5 py-2.5 text-sm" />
                  <input type="number" value={newDayMax} onChange={(e) => setNewDayMax(e.target.value)} placeholder="Max Users" className="rounded-xl border border-[#132238]/15 px-3.5 py-2.5 text-sm" />
                  <input value={newDayNote} onChange={(e) => setNewDayNote(e.target.value)} placeholder="Note for users" className="rounded-xl border border-[#132238]/15 px-3.5 py-2.5 text-sm lg:col-span-2" />
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-[#132238]">
                    <input type="checkbox" checked={newDayIsSpecial} onChange={(e) => setNewDayIsSpecial(e.target.checked)} className="accent-[#00A651]" />
                    Special one-off date
                  </label>
                  <button type="submit" className="sm:col-span-2 lg:col-span-4 py-3 rounded-xl bg-[#00A651] hover:bg-[#008A43] text-white text-xs font-semibold">
                    Add Payout Date
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* USERS */}
          {tab === 'users' && (
            <div className="space-y-4">
              <div className="relative max-w-sm">
                <Search className="w-4 h-4 text-[#132238]/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Search user name, email, or country..."
                  className="w-full rounded-xl bg-white border border-[#132238]/12 pl-10 pr-4 py-2.5 text-xs"
                />
              </div>
              <div className="rounded-3xl bg-white p-6 border border-[#132238]/8 overflow-x-auto">
                <table className="w-full text-left text-xs min-w-[780px]">
                  <thead className="text-[#101613]/55 border-b border-[#132238]/8">
                    <tr>
                      <th className="py-2.5 pr-4 font-semibold">Member</th>
                      <th className="py-2.5 pr-4 font-semibold">Country</th>
                      <th className="py-2.5 pr-4 font-semibold">Plan</th>
                      <th className="py-2.5 pr-4 font-semibold">Points</th>
                      <th className="py-2.5 pr-4 font-semibold">Balance</th>
                      <th className="py-2.5 pr-4 font-semibold">Status</th>
                      <th className="py-2.5 text-right font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#132238]/6">
                    {state.users
                      .filter(
                        (u) =>
                          !userSearch.trim() ||
                          u.name.toLowerCase().includes(userSearch.toLowerCase()) ||
                          u.email.toLowerCase().includes(userSearch.toLowerCase()) ||
                          u.country.toLowerCase().includes(userSearch.toLowerCase())
                      )
                      .map((u) => (
                        <tr key={u.id}>
                          <td className="py-3 pr-4">
                            <p className="font-semibold text-[#132238]">{u.name}</p>
                            <p className="text-[11px] text-[#101613]/55">{u.email}</p>
                          </td>
                          <td className="py-3 pr-4">{COUNTRIES[u.country].name}</td>
                          <td className="py-3 pr-4 capitalize font-medium">{u.plan}</td>
                          <td className="py-3 pr-4 tabular-nums">{u.points.toLocaleString()}</td>
                          <td className="py-3 pr-4 font-bold tabular-nums">{formatMoney(u.balanceNGN)}</td>
                          <td
                            className={`py-3 pr-4 font-semibold ${
                              u.status === 'Active' ? 'text-[#00A651]' : u.status === 'Frozen' ? 'text-[#FF8A00]' : 'text-red-500'
                            }`}
                          >
                            {u.status}
                          </td>
                          <td className="py-3 text-right space-x-1.5 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => updateUserByAdmin(u.id, {}, 500)}
                              className="px-2.5 py-1 rounded-lg bg-[#00A651]/12 text-[#00A651] font-semibold"
                            >
                              +₦500
                            </button>
                            <button
                              type="button"
                              onClick={() => updateUserByAdmin(u.id, { status: u.status === 'Frozen' ? 'Active' : 'Frozen' })}
                              className="px-2.5 py-1 rounded-lg bg-[#F7F9F5] text-[#132238] font-semibold"
                            >
                              {u.status === 'Frozen' ? 'Unfreeze' : 'Freeze'}
                            </button>
                            <button
                              type="button"
                              onClick={() => updateUserByAdmin(u.id, { status: u.status === 'Banned' ? 'Active' : 'Banned' })}
                              className="px-2.5 py-1 rounded-lg bg-red-50 text-red-600 font-semibold"
                            >
                              {u.status === 'Banned' ? 'Restore' : 'Ban'}
                            </button>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ACTIVATION CODES */}
          {tab === 'codes' && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-3 items-center justify-between">
                <input
                  value={codeSearch}
                  onChange={(e) => setCodeSearch(e.target.value)}
                  placeholder="Search code, vendor, or user..."
                  className="rounded-xl bg-white border border-[#132238]/12 px-4 py-2.5 text-sm sm:text-xs w-full sm:w-72"
                />
                <div className="flex flex-wrap items-center gap-1 p-1 bg-white rounded-xl border border-[#132238]/10 w-full sm:w-auto">
                  {['ALL', 'Unused', 'Used', 'Expired', 'Cancelled'].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setCodeStatusFilter(s)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                        codeStatusFilter === s ? 'bg-[#132238] text-white' : 'text-[#132238]/70'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-3xl bg-white p-6 border border-[#132238]/8 overflow-x-auto">
                <table className="w-full text-left text-xs min-w-[780px]">
                  <thead className="text-[#101613]/55 border-b border-[#132238]/8">
                    <tr>
                      <th className="py-2.5 pr-4 font-semibold">Code</th>
                      <th className="py-2.5 pr-4 font-semibold">Plan</th>
                      <th className="py-2.5 pr-4 font-semibold">Country</th>
                      <th className="py-2.5 pr-4 font-semibold">Source / Vendor</th>
                      <th className="py-2.5 pr-4 font-semibold">Status</th>
                      <th className="py-2.5 pr-4 font-semibold">Used By</th>
                      <th className="py-2.5 text-right font-semibold">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#132238]/6">
                    {state.codes
                      .filter(
                        (c) =>
                          (codeStatusFilter === 'ALL' || c.status === codeStatusFilter) &&
                          (!codeSearch.trim() ||
                            c.code.toLowerCase().includes(codeSearch.toLowerCase()) ||
                            c.vendorName.toLowerCase().includes(codeSearch.toLowerCase()) ||
                            (c.usedByUserName ?? '').toLowerCase().includes(codeSearch.toLowerCase()))
                      )
                      .map((c) => (
                        <tr key={c.code}>
                          <td className="py-3 pr-4 font-mono font-bold text-[#132238]">{c.code}</td>
                          <td className="py-3 pr-4 capitalize">{c.plan}</td>
                          <td className="py-3 pr-4">{c.country}</td>
                          <td className="py-3 pr-4 text-[#101613]/70">{c.vendorName}</td>
                          <td className={`py-3 pr-4 font-semibold ${c.status === 'Unused' ? 'text-[#00A651]' : c.status === 'Used' ? 'text-[#132238]' : 'text-red-500'}`}>
                            {c.status}
                          </td>
                          <td className="py-3 pr-4 text-[#101613]/65">
                            {c.usedByUserName ? `${c.usedByUserName} (${c.usedAt?.slice(0, 10)})` : '—'}
                          </td>
                          <td className="py-3 text-right">
                            {c.status === 'Unused' && (
                              <button
                                type="button"
                                onClick={() => cancelActivationCode(c.code)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-50 text-red-600 font-semibold"
                              >
                                <Ban className="w-3 h-3" /> Cancel
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* VENDORS */}
          {tab === 'vendors' && (
            <div className="space-y-6">
              <div className="rounded-3xl bg-white p-7 border border-[#132238]/8">
                <h2 className="font-display font-bold text-lg text-[#132238] mb-4">Add New Verified Vendor</h2>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!newVName.trim() || !newVBiz.trim()) return;
                    addVendor({
                      name: newVName.trim(),
                      businessName: newVBiz.trim(),
                      country: newVCountry,
                      whatsapp: newVWa.trim(),
                      email: newVEmail.trim() || 'vendor@afriearn.live',
                      city: newVCity.trim() || COUNTRIES[newVCountry].name,
                      active: true,
                      frozen: false,
                      walletBalanceNGN: 10000,
                    });
                    setNewVName('');
                    setNewVBiz('');
                    setNewVWa('');
                    setNewVCity('');
                    setNewVEmail('');
                  }}
                  className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4"
                >
                  <input required value={newVName} onChange={(e) => setNewVName(e.target.value)} placeholder="Contact Name" className="rounded-xl border border-[#132238]/15 px-3.5 py-2.5 text-sm" />
                  <input required value={newVBiz} onChange={(e) => setNewVBiz(e.target.value)} placeholder="Business Name" className="rounded-xl border border-[#132238]/15 px-3.5 py-2.5 text-sm" />
                  <select value={newVCountry} onChange={(e) => setNewVCountry(e.target.value as CountryCode)} className="rounded-xl border border-[#132238]/15 px-3.5 py-2.5 text-sm">
                    {COUNTRY_LIST.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
                  </select>
                  <input required value={newVWa} onChange={(e) => setNewVWa(e.target.value)} placeholder="WhatsApp Number" className="rounded-xl border border-[#132238]/15 px-3.5 py-2.5 text-sm" />
                  <input value={newVCity} onChange={(e) => setNewVCity(e.target.value)} placeholder="City" className="rounded-xl border border-[#132238]/15 px-3.5 py-2.5 text-sm" />
                  <input value={newVEmail} onChange={(e) => setNewVEmail(e.target.value)} placeholder="Email" className="rounded-xl border border-[#132238]/15 px-3.5 py-2.5 text-sm" />
                  <button type="submit" className="sm:col-span-2 lg:col-span-3 py-3 rounded-xl bg-[#00A651] text-white text-xs font-semibold">
                    Create Vendor Account
                  </button>
                </form>
              </div>

              <div className="rounded-3xl bg-white p-6 border border-[#132238]/8 overflow-x-auto">
                <table className="w-full text-left text-xs min-w-[740px]">
                  <thead className="text-[#101613]/55 border-b border-[#132238]/8">
                    <tr>
                      <th className="py-2.5 pr-4 font-semibold">Vendor</th>
                      <th className="py-2.5 pr-4 font-semibold">Country</th>
                      <th className="py-2.5 pr-4 font-semibold">Wallet</th>
                      <th className="py-2.5 pr-4 font-semibold">Stock Bought</th>
                      <th className="py-2.5 pr-4 font-semibold">Status</th>
                      <th className="py-2.5 text-right font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#132238]/6">
                    {state.vendors.map((v) => (
                      <tr key={v.id}>
                        <td className="py-3 pr-4">
                          <p className="font-semibold text-[#132238]">{v.businessName}</p>
                          <p className="text-[11px] text-[#101613]/55">{v.name} · {v.whatsapp}</p>
                        </td>
                        <td className="py-3 pr-4">{COUNTRIES[v.country].name}</td>
                        <td className="py-3 pr-4 font-bold tabular-nums">{formatMoney(v.walletBalanceNGN)}</td>
                        <td className="py-3 pr-4 tabular-nums">{v.totalCodesPurchased}</td>
                        <td className={`py-3 pr-4 font-semibold ${v.frozen ? 'text-red-500' : v.active ? 'text-[#00A651]' : 'text-[#101613]/50'}`}>
                          {v.frozen ? 'Frozen' : v.active ? 'Active' : 'Inactive'}
                        </td>
                        <td className="py-3 text-right space-x-1.5 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => updateVendor(v.id, { frozen: !v.frozen })}
                            className="px-2.5 py-1 rounded-lg bg-[#F7F9F5] text-[#132238] font-semibold"
                          >
                            {v.frozen ? 'Unfreeze' : 'Freeze'}
                          </button>
                          <button
                            type="button"
                            onClick={() => updateVendor(v.id, { active: !v.active })}
                            className="px-2.5 py-1 rounded-lg bg-red-50 text-red-600 font-semibold"
                          >
                            {v.active ? 'Deactivate' : 'Activate'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* CONTENT MANAGER (TASKS / VIDEOS / COURSES) */}
          {tab === 'content' && <AdminContentManager />}

          {/* LIVE SETTINGS */}
          {tab === 'settings' && (
            <div className="space-y-6">
              <div className="rounded-3xl bg-white p-7 border border-[#132238]/8 space-y-5">
                <h2 className="font-display font-bold text-lg text-[#132238] flex items-center gap-2">
                  <SlidersHorizontal className="w-5 h-5 text-[#00A651]" /> Plan Prices & Vendor Wholesale (Instant Sync)
                </h2>
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#132238] mb-1">Starter Retail (NGN)</label>
                    <input
                      type="number"
                      value={state.settings.planPrices.starter.NGN}
                      onChange={(e) =>
                        updateSettings((s) => ({
                          ...s,
                          planPrices: { ...s.planPrices, starter: { ...s.planPrices.starter, NGN: Number(e.target.value) || 0 } },
                        }))
                      }
                      className="w-full rounded-xl border border-[#132238]/15 px-3 py-2 text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#132238] mb-1">Pro Retail (NGN)</label>
                    <input
                      type="number"
                      value={state.settings.planPrices.pro.NGN}
                      onChange={(e) =>
                        updateSettings((s) => ({
                          ...s,
                          planPrices: { ...s.planPrices, pro: { ...s.planPrices.pro, NGN: Number(e.target.value) || 0 } },
                        }))
                      }
                      className="w-full rounded-xl border border-[#132238]/15 px-3 py-2 text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#132238] mb-1">Starter Wholesale (NGN)</label>
                    <input
                      type="number"
                      value={state.settings.vendorWholesalePrices.starter.NGN}
                      onChange={(e) =>
                        updateSettings((s) => ({
                          ...s,
                          vendorWholesalePrices: {
                            ...s.vendorWholesalePrices,
                            starter: { ...s.vendorWholesalePrices.starter, NGN: Number(e.target.value) || 0 },
                          },
                        }))
                      }
                      className="w-full rounded-xl border border-[#132238]/15 px-3 py-2 text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#132238] mb-1">Pro Wholesale (NGN)</label>
                    <input
                      type="number"
                      value={state.settings.vendorWholesalePrices.pro.NGN}
                      onChange={(e) =>
                        updateSettings((s) => ({
                          ...s,
                          vendorWholesalePrices: {
                            ...s.vendorWholesalePrices,
                            pro: { ...s.vendorWholesalePrices.pro, NGN: Number(e.target.value) || 0 },
                          },
                        }))
                      }
                      className="w-full rounded-xl border border-[#132238]/15 px-3 py-2 text-sm tabular-nums"
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-4 border-t border-[#132238]/8">
                  <div>
                    <label className="block text-xs font-semibold text-[#132238] mb-1">Points Block</label>
                    <input
                      type="number"
                      value={state.settings.pointsPerCashUnit}
                      onChange={(e) => updateSettings((s) => ({ ...s, pointsPerCashUnit: Number(e.target.value) || 100 }))}
                      className="w-full rounded-xl border border-[#132238]/15 px-3 py-2 text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#132238] mb-1">Cash Per Block (NGN)</label>
                    <input
                      type="number"
                      value={state.settings.cashPerPointsBlockNGN}
                      onChange={(e) => updateSettings((s) => ({ ...s, cashPerPointsBlockNGN: Number(e.target.value) || 10 }))}
                      className="w-full rounded-xl border border-[#132238]/15 px-3 py-2 text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#132238] mb-1">Starter Daily Limit (pts)</label>
                    <input
                      type="number"
                      value={state.settings.dailyLimits.starter}
                      onChange={(e) => updateSettings((s) => ({ ...s, dailyLimits: { ...s.dailyLimits, starter: Number(e.target.value) || 0 } }))}
                      className="w-full rounded-xl border border-[#132238]/15 px-3 py-2 text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#132238] mb-1">Pro Daily Limit (pts)</label>
                    <input
                      type="number"
                      value={state.settings.dailyLimits.pro}
                      onChange={(e) => updateSettings((s) => ({ ...s, dailyLimits: { ...s.dailyLimits, pro: Number(e.target.value) || 0 } }))}
                      className="w-full rounded-xl border border-[#132238]/15 px-3 py-2 text-sm tabular-nums"
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-4 border-t border-[#132238]/8">
                  <div>
                    <label className="block text-xs font-semibold text-[#132238] mb-1">Min Withdrawal (NGN)</label>
                    <input
                      type="number"
                      value={state.settings.minWithdrawal.NGN}
                      onChange={(e) =>
                        updateSettings((s) => ({
                          ...s,
                          minWithdrawal: { ...s.minWithdrawal, NGN: Number(e.target.value) || 500 },
                        }))
                      }
                      className="w-full rounded-xl border border-[#132238]/15 px-3 py-2 text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#132238] mb-1">Withdrawal Fee (%)</label>
                    <input
                      type="number"
                      value={state.settings.withdrawalFeePct}
                      onChange={(e) => updateSettings((s) => ({ ...s, withdrawalFeePct: Number(e.target.value) || 0 }))}
                      className="w-full rounded-xl border border-[#132238]/15 px-3 py-2 text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#132238] mb-1">KES Rate (per 1 NGN)</label>
                    <input
                      type="number"
                      step="0.001"
                      value={state.settings.exchangeRates.KES}
                      onChange={(e) =>
                        updateSettings((s) => ({
                          ...s,
                          exchangeRates: { ...s.exchangeRates, KES: Number(e.target.value) || 0.084 },
                        }))
                      }
                      className="w-full rounded-xl border border-[#132238]/15 px-3 py-2 text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#132238] mb-1">ZAR Rate (per 1 NGN)</label>
                    <input
                      type="number"
                      step="0.001"
                      value={state.settings.exchangeRates.ZAR}
                      onChange={(e) =>
                        updateSettings((s) => ({
                          ...s,
                          exchangeRates: { ...s.exchangeRates, ZAR: Number(e.target.value) || 0.012 },
                        }))
                      }
                      className="w-full rounded-xl border border-[#132238]/15 px-3 py-2 text-sm tabular-nums"
                    />
                  </div>
                </div>
              </div>

              {/* Primary Domain & Contact Emails */}
              <div className="rounded-3xl bg-white p-7 border border-[#132238]/8 space-y-5">
                <div>
                  <h3 className="font-display font-bold text-lg text-[#132238] flex items-center gap-2">
                    <Mail className="w-5 h-5 text-[#00A651]" /> Primary Domain & Email Addresses
                  </h3>
                  <p className="text-xs text-[#101613]/65 mt-1 leading-relaxed">
                    Primary domain: <strong className="text-[#132238]">afriearn.live</strong>. Future domain{' '}
                    <strong className="text-[#132238]">afriearn.com</strong> can be added later and emails updated here in
                    Settings. Changes sync instantly across footer contact links, Support, receipts, payment screens, and Email Templates.
                  </p>
                </div>
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div>
                    <label htmlFor="set-domain" className="block text-xs font-semibold text-[#132238] mb-1">Primary Domain</label>
                    <input
                      id="set-domain"
                      type="text"
                      value={state.settings.domain}
                      onChange={(e) => updateSettings((s) => ({ ...s, domain: e.target.value.trim() || 'afriearn.live' }))}
                      className="w-full rounded-xl border border-[#132238]/15 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="set-support-email" className="block text-xs font-semibold text-[#132238] mb-1">Support Email</label>
                    <input
                      id="set-support-email"
                      type="email"
                      value={state.settings.supportEmail}
                      onChange={(e) => updateSettings((s) => ({ ...s, supportEmail: e.target.value }))}
                      className="w-full rounded-xl border border-[#132238]/15 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="set-payments-email" className="block text-xs font-semibold text-[#132238] mb-1">Payments Email</label>
                    <input
                      id="set-payments-email"
                      type="email"
                      value={state.settings.paymentsEmail}
                      onChange={(e) => updateSettings((s) => ({ ...s, paymentsEmail: e.target.value }))}
                      className="w-full rounded-xl border border-[#132238]/15 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="set-vendors-email" className="block text-xs font-semibold text-[#132238] mb-1">Vendors Email</label>
                    <input
                      id="set-vendors-email"
                      type="email"
                      value={state.settings.vendorsEmail}
                      onChange={(e) => updateSettings((s) => ({ ...s, vendorsEmail: e.target.value }))}
                      className="w-full rounded-xl border border-[#132238]/15 px-3 py-2 text-sm"
                    />
                  </div>
                </div>
              </div>

              {/* System Pause Toggles */}
              <div className="rounded-3xl bg-white p-7 border border-[#132238]/8">
                <h3 className="font-display font-bold text-base text-[#132238] mb-4">Operational Controls</h3>
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {(
                    [
                      ['pauseWithdrawals', 'Pause Withdrawals'],
                      ['pauseEarning', 'Pause Earning'],
                      ['pauseGames', 'Pause Mini Games'],
                    ] as const
                  ).map(([key, label]) => {
                    const active = state.settings[key];
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => updateSettings((s) => ({ ...s, [key]: !s[key] }))}
                        className={`rounded-2xl p-4 border text-left transition-all ${
                          active ? 'bg-red-50 border-red-200 text-red-700' : 'bg-[#F7F9F5] border-[#132238]/10 text-[#132238]'
                        }`}
                      >
                        <p className="font-semibold text-sm">{label}</p>
                        <p className="text-xs mt-1">{active ? 'Paused (Click to resume)' : 'Running normally'}</p>
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() =>
                      updateSettings((s) => ({ ...s, dailyLimits: { ...s.dailyLimits, unlimited: !s.dailyLimits.unlimited } }))
                    }
                    className={`rounded-2xl p-4 border text-left transition-all ${
                      state.settings.dailyLimits.unlimited
                        ? 'bg-[#00A651]/10 border-[#00A651]/40 text-[#006B34]'
                        : 'bg-[#F7F9F5] border-[#132238]/10 text-[#132238]'
                    }`}
                  >
                    <p className="font-semibold text-sm">Remove Daily Caps</p>
                    <p className="text-xs mt-1">
                      {state.settings.dailyLimits.unlimited ? 'Unlimited earning ON' : 'Caps active'}
                    </p>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* EMAIL TEMPLATES */}
          {tab === 'emails' && (
            <div className="grid lg:grid-cols-12 gap-6">
              <div className="lg:col-span-4 space-y-2">
                <p className="text-xs font-semibold text-[#132238]/60 mb-2">
                  Domain: {state.settings.domain} · {emailTemplates.length} templates
                </p>
                {emailTemplates.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => setSelectedEmailId(tpl.id)}
                    className={`w-full text-left rounded-2xl p-4 border transition-all ${
                      selectedEmailId === tpl.id
                        ? 'bg-[#132238] text-white border-[#132238]'
                        : 'bg-white text-[#132238] border-[#132238]/8 hover:border-[#00A651]/40'
                    }`}
                  >
                    <p className="font-display font-bold text-sm">{tpl.name}</p>
                    <p className={`text-[11px] mt-0.5 ${selectedEmailId === tpl.id ? 'text-[#FFD400]' : 'text-[#00A651]'}`}>
                      {tpl.from}
                    </p>
                  </button>
                ))}
              </div>
              <div className="lg:col-span-8">
                {(() => {
                  const tpl = emailTemplates.find((t) => t.id === selectedEmailId) ?? emailTemplates[0];
                  return (
                    <div className="rounded-3xl bg-white border border-[#132238]/8 overflow-hidden shadow-sm">
                      <div className="bg-[#132238] text-white px-7 py-5 flex items-center justify-between gap-4">
                        <BrandLogo variant="dark" size="sm" />
                        <span className="text-xs text-white/65 truncate">{tpl.from}</span>
                      </div>
                      <div className="p-7 space-y-4">
                        <div className="pb-4 border-b border-[#132238]/8 text-xs space-y-1">
                          <p><strong>From:</strong> {tpl.from}</p>
                          <p><strong>Subject:</strong> {tpl.subject}</p>
                        </div>
                        <pre className="whitespace-pre-wrap font-sans text-sm text-[#101613]/80 leading-relaxed">
                          {tpl.preview}
                        </pre>
                        <div className="pt-4 border-t border-[#132238]/8 flex items-center justify-between text-xs text-[#101613]/55">
                          <span>© {new Date().getFullYear()} AfriEarn · Earn. Learn. Rise.</span>
                          <span className="inline-flex items-center gap-1 text-[#00A651] font-semibold">
                            <Check className="w-3.5 h-3.5" /> Ready for Dispatch
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
