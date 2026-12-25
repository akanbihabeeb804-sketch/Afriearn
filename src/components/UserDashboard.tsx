import React, { useEffect, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Flame,
  Gamepad2,
  Gift,
  KeyRound,
  LayoutDashboard,
  LifeBuoy,
  Lock,
  LogOut,
  Menu,
  Play,
  RefreshCw,
  ShoppingBag,
  Star,
  User,
  Users,
  Wallet,
  X,
  Zap,
} from 'lucide-react';
import { useAfriEarn } from '../context/AfriEarnContext';
import { BrandLogo } from './BrandLogo';
import { CountrySelector } from './CountrySelector';
import { MediaBanner, VideoPlayerEmbed } from './MediaInputs';
import { MiniGames } from './MiniGames';
import {
  COUNTRIES,
  COUNTRY_LIST,
  assignRequestToNextBatch,
  calculateWithdrawalBreakdown,
  convertToNGN,
  formatCountdownParts,
  getEffectiveCoursePriceNGN,
  getUpcomingPayoutBatches,
  pointsToCashNGN,
} from '../utils/coreLogic';
import type { CountryCode, CourseItem } from '../types/afriearn';

type DashSection =
  | 'overview'
  | 'tasks'
  | 'videos'
  | 'games'
  | 'courses'
  | 'wallet'
  | 'referrals'
  | 'activate'
  | 'profile'
  | 'support';

const NAV_ITEMS: { id: DashSection; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'tasks', label: 'Earn Tasks', icon: CheckCircle2 },
  { id: 'videos', label: 'Watch Videos', icon: Play },
  { id: 'games', label: 'Mini Games', icon: Gamepad2 },
  { id: 'courses', label: 'Courses', icon: BookOpen },
  { id: 'wallet', label: 'Wallet', icon: Wallet },
  { id: 'referrals', label: 'Referrals', icon: Users },
  { id: 'activate', label: 'Activate Code', icon: KeyRound },
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'support', label: 'Support', icon: LifeBuoy },
];

export function UserDashboard({ initialSection = 'overview' }: { initialSection?: DashSection } = {}) {
  const {
    state,
    currentUser,
    navigate,
    setCountry,
    formatMoney,
    logout,
    performDailyCheckIn,
    completeTask,
    completeVideo,
    purchaseCourse,
    purchaseBoost,
    purchaseProduct,
    convertPointsToCash,
    depositToWallet,
    requestWithdrawal,
    redeemActivationCode,
    updateProfile,
    createSupportTicket,
    pushToast,
  } = useAfriEarn();

  const [section, setSection] = useState<DashSection>(initialSection);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [taskCategory, setTaskCategory] = useState<string>('All');
  const [watchingVideoId, setWatchingVideoId] = useState<string | null>(null);
  const [watchElapsedSec, setWatchElapsedSec] = useState(0);
  const [storeTab, setStoreTab] = useState<'courses' | 'boosts' | 'products'>('courses');
  const [activeCourseModal, setActiveCourseModal] = useState<CourseItem | null>(null);
  const [activeLessonId, setActiveLessonId] = useState<string>('intro');

  // Wallet states
  const [convertPtsInput, setConvertPtsInput] = useState('100');
  const [depositLocalInput, setDepositLocalInput] = useState('2000');
  const [withdrawLocalInput, setWithdrawLocalInput] = useState('1500');
  const [wdBank, setWdBank] = useState(currentUser.bankName || COUNTRIES[state.selectedCountry].banks[0]);
  const [wdAccountNum, setWdAccountNum] = useState(currentUser.accountNumber || '');
  const [wdAccountName, setWdAccountName] = useState(currentUser.accountName || currentUser.name);
  const [nowTick, setNowTick] = useState(new Date());

  // Activate inline
  const [inlineCode, setInlineCode] = useState('');
  const [inlineCodeMsg, setInlineCodeMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Profile form
  const [profName, setProfName] = useState(currentUser.name);
  const [profEmail, setProfEmail] = useState(currentUser.email);
  const [profPhone, setProfPhone] = useState(currentUser.phone);
  const [profCountry, setProfCountry] = useState<CountryCode>(currentUser.country);
  const [profBank, setProfBank] = useState(currentUser.bankName);
  const [profAcctNo, setProfAcctNo] = useState(currentUser.accountNumber);

  // Support form
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketMsg, setTicketMsg] = useState('');

  useEffect(() => {
    const id = window.setInterval(() => setNowTick(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    setWdBank(COUNTRIES[state.selectedCountry].banks[0]);
  }, [state.selectedCountry]);

  // Video watch-time countdown tracker
  useEffect(() => {
    if (!watchingVideoId) return;
    const vid = state.videos.find((v) => v.id === watchingVideoId);
    if (!vid) return;
    const reqSec = Math.max(3, vid.watchTimeRequiredSeconds ?? vid.durationSeconds);
    const stepMs = 250;
    const id = window.setInterval(() => {
      setWatchElapsedSec((prev) => {
        const next = prev + stepMs / 1000;
        if (next >= reqSec) {
          window.clearInterval(id);
          return reqSec;
        }
        return next;
      });
    }, stepMs);
    return () => window.clearInterval(id);
  }, [watchingVideoId, state.videos]);

  const todayISO = new Date().toISOString().slice(0, 10);
  const checkedInToday = currentUser.lastCheckInDate === todayISO;
  const dailyCap = state.settings.dailyLimits.unlimited
    ? null
    : currentUser.plan === 'pro'
    ? state.settings.dailyLimits.pro
    : state.settings.dailyLimits.starter;
  const earnedToday = currentUser.lastEarnDate === todayISO ? currentUser.pointsEarnedToday : 0;
  const next3Batches = getUpcomingPayoutBatches(state.payoutSchedule, nowTick, 3);
  const nextEligibleBatch = assignRequestToNextBatch(state.payoutSchedule, nowTick);
  const userTxs = state.transactions.filter((t) => t.userId === currentUser.id);
  const userWithdrawals = state.withdrawals.filter((w) => w.userId === currentUser.id);
  const countryInfo = COUNTRIES[state.selectedCountry];
  const hasDoubleBoost = Boolean(
    currentUser.activeBoosts.doubleEarningsUntil &&
      new Date(currentUser.activeBoosts.doubleEarningsUntil).getTime() > Date.now()
  );

  const copyText = (val: string, label: string) => {
    navigator.clipboard?.writeText(val).catch(() => undefined);
    pushToast({ type: 'success', title: label });
  };

  const handleWithdrawSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const localNum = Number(withdrawLocalInput);
    if (!Number.isFinite(localNum) || localNum <= 0) return;
    const ngnAmt = Math.round(convertToNGN(localNum, state.selectedCountry, state.settings));
    const res = requestWithdrawal({
      amountNGN: ngnAmt,
      bankName: wdBank,
      accountNumber: wdAccountNum,
      accountName: wdAccountName,
    });
    if (res.ok) setWithdrawLocalInput('');
  };

  const withdrawNGNPreview = Math.round(
    convertToNGN(Number(withdrawLocalInput) || 0, state.selectedCountry, state.settings)
  );
  const wdBreakdown = calculateWithdrawalBreakdown(withdrawNGNPreview, state.settings.withdrawalFeePct);

  const SidebarContent = (
    <div className="h-full flex flex-col bg-[#132238] text-white">
      <div className="px-5 py-6 border-b border-white/10">
        <button type="button" onClick={() => navigate('/')} className="focus-visible:outline-none">
          <BrandLogo variant="dark" size="sm" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = section === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setSection(item.id);
                setSidebarOpen(false);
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
          onClick={logout}
          className="w-full flex items-center gap-2.5 px-4 py-2.5 rounded-2xl text-sm text-white/70 hover:bg-white/8 hover:text-white transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F7F9F5] flex overflow-x-hidden">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">{SidebarContent}</aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 max-w-[85vw] h-full shadow-2xl">{SidebarContent}</div>
          <button
            type="button"
            aria-label="Close sidebar"
            onClick={() => setSidebarOpen(false)}
            className="flex-1 bg-black/50 backdrop-blur-xs"
          />
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#132238]/8 px-4 sm:px-6 lg:px-8 min-h-[64px] py-2.5 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
              className="lg:hidden min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-[#F7F9F5] text-[#132238] shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="font-display font-extrabold text-base sm:text-xl text-[#132238] truncate">
                {NAV_ITEMS.find((n) => n.id === section)?.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-4 shrink-0">
            <CountrySelector value={state.selectedCountry} onChange={setCountry} compact />
            <div className="hidden sm:flex items-center gap-4 text-xs border-l border-[#132238]/10 pl-4">
              <div>
                <p className="text-[#101613]/55 leading-none">Points</p>
                <p className="font-display font-bold text-sm text-[#FF8A00] tabular-nums mt-0.5">
                  {currentUser.points.toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-[#101613]/55 leading-none">Balance</p>
                <p className="font-display font-bold text-sm text-[#132238] tabular-nums mt-0.5">
                  {formatMoney(currentUser.balanceNGN)}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSection('profile')}
              aria-label="Open profile"
              className="w-10 h-10 rounded-xl bg-[#132238] text-[#FFD400] font-display font-bold text-xs flex items-center justify-center shrink-0"
            >
              {currentUser.avatarInitials}
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1200px] w-full mx-auto space-y-6 min-w-0">
          {/* Plan Not Activated Banner */}
          {currentUser.plan === 'none' && section !== 'activate' && (
            <div className="rounded-3xl bg-[#132238] text-white p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="font-display font-bold text-base">Activate a plan to unlock full daily rewards</h2>
                <p className="text-xs text-white/70 mt-0.5">
                  Choose Starter or Pro to enable scheduled payouts, course discounts, and full game quotas.
                </p>
              </div>
              <div className="flex gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => navigate('/pay')}
                  className="px-4 py-2.5 rounded-xl bg-[#00A651] text-white text-xs font-semibold"
                >
                  Buy Plan
                </button>
                <button
                  type="button"
                  onClick={() => setSection('activate')}
                  className="px-4 py-2.5 rounded-xl bg-white/10 text-white text-xs font-semibold"
                >
                  Enter Code
                </button>
              </div>
            </div>
          )}

          {/* OVERVIEW */}
          {section === 'overview' && (
            <div className="space-y-6">
              {/* Main Wallet Hero Card */}
              <div className="rounded-3xl bg-[#132238] text-white p-7 sm:p-9 relative overflow-hidden">
                <div
                  className="absolute -right-20 -top-20 w-72 h-72 rounded-full opacity-25 blur-3xl pointer-events-none"
                  style={{ background: 'linear-gradient(135deg, #00A651, #FFD400, #FF8A00)' }}
                />
                <div className="relative grid md:grid-cols-12 gap-6 items-end">
                  <div className="md:col-span-7">
                    <p className="text-xs text-white/70">
                      Hello {currentUser.name} ·{' '}
                      <span className="text-[#FFD400] font-semibold capitalize">
                        {currentUser.plan === 'none' ? 'Unactivated' : `${currentUser.plan} Plan`}
                      </span>
                      {hasDoubleBoost && <span className="text-[#00A651] font-semibold"> · 2x Boost Active</span>}
                    </p>
                    <p className="text-xs text-white/60 mt-4">Cash Wallet Balance ({countryInfo.currency})</p>
                    <p className="font-display font-extrabold text-4xl sm:text-5xl tabular-nums mt-1">
                      {formatMoney(currentUser.balanceNGN)}
                    </p>
                    <div className="mt-5 flex flex-wrap gap-3">
                      <button
                        type="button"
                        onClick={() => setSection('wallet')}
                        className="px-5 py-2.5 rounded-xl bg-[#00A651] hover:bg-[#008A43] text-white text-xs font-semibold transition-colors"
                      >
                        Withdraw / Convert
                      </button>
                      <button
                        type="button"
                        onClick={() => setSection('tasks')}
                        className="px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-semibold transition-colors"
                      >
                        Earn Points
                      </button>
                    </div>
                  </div>
                  <div className="md:col-span-5 glass-navy rounded-2xl p-5 space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-white/70">Reward Points</span>
                      <span className="font-display font-bold text-lg text-[#FFD400] tabular-nums">
                        {currentUser.points.toLocaleString()} pts
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-white/70">Cash Value</span>
                      <span className="font-semibold tabular-nums">
                        {formatMoney(pointsToCashNGN(currentUser.points, state.settings))}
                      </span>
                    </div>
                    <div className="pt-2 border-t border-white/12">
                      <div className="flex items-center justify-between text-[11px] text-white/70 mb-1.5">
                        <span>Today’s Point Limit</span>
                        <span className="tabular-nums">
                          {earnedToday} / {dailyCap === null ? '∞' : dailyCap}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                        <div
                          className="h-full afri-gradient"
                          style={{
                            width: `${dailyCap ? Math.min(100, (earnedToday / dailyCap) * 100) : 35}%`,
                          }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Row */}
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <button
                  type="button"
                  onClick={performDailyCheckIn}
                  disabled={checkedInToday}
                  className="text-left rounded-3xl bg-white p-5 border border-[#132238]/8 hover:border-[#00A651]/40 transition-colors disabled:opacity-75"
                >
                  <div className="flex items-center justify-between mb-3">
                    <Flame className={`w-5 h-5 ${checkedInToday ? 'text-[#00A651]' : 'text-[#FF8A00]'}`} />
                    <span className="text-xs font-semibold text-[#132238]/60 tabular-nums">
                      {currentUser.checkInStreak}d streak
                    </span>
                  </div>
                  <p className="font-display font-bold text-sm text-[#132238]">
                    {checkedInToday ? 'Checked In Today' : 'Daily Check-In'}
                  </p>
                  <p className="text-xs text-[#00A651] font-medium mt-1">
                    {checkedInToday ? 'Come back tomorrow' : `Claim +${state.settings.dailyCheckInPoints} base pts`}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setSection('games')}
                  className="text-left rounded-3xl bg-white p-5 border border-[#132238]/8 hover:border-[#00A651]/40 transition-colors"
                >
                  <Gamepad2 className="w-5 h-5 text-[#132238] mb-3" />
                  <p className="font-display font-bold text-sm text-[#132238]">Play Mini Games</p>
                  <p className="text-xs text-[#101613]/65 mt-1">Spin Wheel · Quiz · Match</p>
                </button>

                <button
                  type="button"
                  onClick={() => setSection('courses')}
                  className="text-left rounded-3xl bg-white p-5 border border-[#132238]/8 hover:border-[#00A651]/40 transition-colors"
                >
                  <BookOpen className="w-5 h-5 text-[#00A651] mb-3" />
                  <p className="font-display font-bold text-sm text-[#132238]">Courses Store</p>
                  <p className="text-xs text-[#101613]/65 mt-1 tabular-nums">
                    {currentUser.purchasedCourseIds.length} unlocked · {state.courses.filter((c) => c.published !== false).length} total
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setSection('wallet')}
                  className="text-left rounded-3xl bg-white p-5 border border-[#132238]/8 hover:border-[#00A651]/40 transition-colors"
                >
                  <Calendar className="w-5 h-5 text-[#FF8A00] mb-3" />
                  <p className="font-display font-bold text-sm text-[#132238]">
                    {nextEligibleBatch ? nextEligibleBatch.label : 'Next Payout'}
                  </p>
                  <p className="text-xs text-[#00A651] font-medium mt-1 tabular-nums">
                    {nextEligibleBatch ? nextEligibleBatch.payoutDateISO : 'Scheduled'}
                  </p>
                </button>
              </div>

              {/* Recent Activity */}
              <div className="rounded-3xl bg-white p-6 border border-[#132238]/8">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-display font-bold text-base text-[#132238]">Recent Transactions</h2>
                  <button
                    type="button"
                    onClick={() => setSection('wallet')}
                    className="text-xs font-semibold text-[#00A651] hover:underline"
                  >
                    View Wallet
                  </button>
                </div>
                <div className="divide-y divide-[#132238]/6">
                  {userTxs.slice(0, 5).map((tx) => (
                    <div key={tx.id} className="py-3.5 flex items-center justify-between gap-4 text-sm">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-[#F7F9F5] flex items-center justify-center shrink-0">
                          {tx.amountNGN >= 0 ? (
                            <ArrowDownLeft className="w-4 h-4 text-[#00A651]" />
                          ) : (
                            <ArrowUpRight className="w-4 h-4 text-[#132238]" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-[#132238] truncate">{tx.title}</p>
                          <p className="text-xs text-[#101613]/55">
                            {tx.createdAt.slice(0, 10)} · {tx.status}
                          </p>
                        </div>
                      </div>
                      <div className="text-right shrink-0 tabular-nums">
                        {tx.amountNGN !== 0 && (
                          <p className={`font-semibold ${tx.amountNGN > 0 ? 'text-[#00A651]' : 'text-[#132238]'}`}>
                            {tx.amountNGN > 0 ? '+' : ''}
                            {formatMoney(tx.amountNGN)}
                          </p>
                        )}
                        {tx.pointsDelta !== undefined && tx.pointsDelta !== 0 && (
                          <p className="text-xs font-semibold text-[#FF8A00]">
                            {tx.pointsDelta > 0 ? '+' : ''}
                            {tx.pointsDelta} pts
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* EARN TASKS */}
          {section === 'tasks' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="font-display font-extrabold text-2xl text-[#132238]">Daily & Social Tasks</h2>
                  <p className="text-sm text-[#101613]/65">
                    {currentUser.plan === 'pro'
                      ? `Pro multiplier active: ${state.settings.planRewards.proRewardMultiplier}x points on every task.`
                      : 'Complete tasks to earn points daily. Upgrade to Pro for 2x rewards.'}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-1 p-1 bg-white rounded-xl border border-[#132238]/10 self-start">
                  {['All', 'Daily', 'Social', 'Video', 'Learning', 'Partner'].map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setTaskCategory(cat)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                        taskCategory === cat ? 'bg-[#132238] text-white' : 'text-[#132238]/70'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-5">
                {state.tasks
                  .filter(
                    (t) =>
                      t.active !== false &&
                      (!t.targetCountry || t.targetCountry === 'ALL' || t.targetCountry === state.selectedCountry) &&
                      (taskCategory === 'All' || t.category === taskCategory)
                  )
                  .map((task) => {
                    const done = currentUser.completedTaskIds.includes(task.id);
                    const lockedPro = task.minPlan === 'pro' && currentUser.plan !== 'pro';
                    const planLabel =
                      task.minPlan === 'pro' ? 'Pro Task' : task.minPlan === 'starter' ? 'Starter' : 'Starter & Pro';
                    return (
                      <div
                        key={task.id}
                        className="rounded-3xl bg-white border border-[#132238]/8 overflow-hidden flex flex-col justify-between"
                      >
                        <div>
                          {task.bannerUrl && (
                            <MediaBanner src={task.bannerUrl} alt={task.title} className="h-36" />
                          )}
                          <div className="p-6 space-y-2">
                            <div className="flex items-center justify-between text-xs text-[#101613]/60">
                              <span>
                                {task.category} · {task.durationLabel}
                                {task.targetCountry && task.targetCountry !== 'ALL' ? ` · ${task.targetCountry}` : ''}
                              </span>
                              <span className="font-bold text-[#FF8A00] tabular-nums">
                                +{task.points} base pts
                              </span>
                            </div>
                            <h3 className="font-display font-bold text-base text-[#132238]">{task.title}</h3>
                            <p className="text-xs text-[#101613]/68 leading-relaxed">{task.description}</p>
                            {task.instructions && (
                              <p className="text-xs text-[#132238]/75 bg-[#F7F9F5] rounded-xl px-3 py-2 leading-relaxed">
                                <span className="font-semibold">Instructions:</span> {task.instructions}
                              </p>
                            )}
                            {task.expiryDate && (
                              <p className="text-[11px] text-[#101613]/55">Expires: {task.expiryDate}</p>
                            )}
                          </div>
                        </div>
                        <div className="px-6 pb-5 pt-3 border-t border-[#132238]/6 flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-medium text-[#132238]/60">{planLabel}</span>
                          <div className="flex items-center gap-2">
                            {task.taskUrl && (
                              <a
                                href={task.taskUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-[#132238]/15 text-[#132238] hover:bg-[#F7F9F5] text-xs font-semibold"
                              >
                                Open Task Link <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                            <button
                              type="button"
                              disabled={done || state.settings.pauseEarning}
                              onClick={() => (lockedPro ? navigate('/pay') : completeTask(task.id))}
                              className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors ${
                                done
                                  ? 'bg-[#00A651]/12 text-[#00A651]'
                                  : lockedPro
                                  ? 'bg-[#132238] text-[#FFD400]'
                                  : 'bg-[#00A651] hover:bg-[#008A43] text-white'
                              }`}
                            >
                              {done ? 'Completed' : lockedPro ? 'Upgrade to Pro' : task.actionLabel}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          )}

          {/* WATCH VIDEOS */}
          {section === 'videos' && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display font-extrabold text-2xl text-[#132238]">Watch & Earn Videos</h2>
                <p className="text-sm text-[#101613]/65 mt-1">
                  Watched today: <strong className="tabular-nums">{currentUser.watchedVideoIds.length}</strong> /{' '}
                  {currentUser.plan === 'pro' && state.settings.planRewards.proVideosUnlimited
                    ? 'Unlimited'
                    : state.settings.planRewards.starterVideosPerDay}
                </p>
              </div>

              {watchingVideoId && (() => {
                const vid = state.videos.find((v) => v.id === watchingVideoId);
                if (!vid) return null;
                const reqSec = Math.max(3, vid.watchTimeRequiredSeconds ?? vid.durationSeconds);
                const pct = Math.min(100, (watchElapsedSec / reqSec) * 100);
                const finished = watchElapsedSec >= reqSec;
                return (
                  <div className="rounded-3xl bg-[#132238] text-white p-6 sm:p-8 space-y-5">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="text-xs text-[#FFD400] font-semibold">Now Playing · {vid.category}</p>
                        <h3 className="font-display font-bold text-xl mt-1">{vid.title}</h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setWatchingVideoId(null);
                          setWatchElapsedSec(0);
                        }}
                        aria-label="Close video player"
                        className="p-2 rounded-xl bg-white/10 hover:bg-white/20"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="max-w-2xl mx-auto">
                      <VideoPlayerEmbed
                        url={vid.videoUrl}
                        title={vid.title}
                        emptyMessage="Lesson session active. Complete the required watch time below to claim your points."
                      />
                    </div>
                    <p className="text-sm text-white/75 leading-relaxed">{vid.description || vid.summary}</p>
                    <div className="space-y-2">
                      <div className="h-3 rounded-full bg-white/15 overflow-hidden">
                        <div className="h-full afri-gradient transition-all duration-200" style={{ width: `${pct}%` }} />
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <span className="text-xs text-white/75 tabular-nums">
                          {Math.min(reqSec, Math.floor(watchElapsedSec))}s / {reqSec}s required · {Math.round(pct)}%
                        </span>
                        <button
                          type="button"
                          disabled={!finished}
                          onClick={() => {
                            completeVideo(vid.id);
                            setWatchingVideoId(null);
                            setWatchElapsedSec(0);
                          }}
                          className="px-5 py-2.5 rounded-xl bg-[#00A651] hover:bg-[#008A43] text-white text-xs font-semibold disabled:opacity-40"
                        >
                          {finished ? `Claim Points (+${vid.points} Base Pts)` : `Keep Watching (${Math.ceil(reqSec - watchElapsedSec)}s left)`}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })()}

              <div className="grid sm:grid-cols-2 gap-5">
                {state.videos
                  .filter(
                    (v) =>
                      v.active !== false &&
                      (!v.targetCountry || v.targetCountry === 'ALL' || v.targetCountry === state.selectedCountry)
                  )
                  .map((vid) => {
                    const watched = currentUser.watchedVideoIds.includes(vid.id);
                    const lockedPro = vid.minPlan === 'pro' && currentUser.plan !== 'pro';
                    const reqSec = Math.max(3, vid.watchTimeRequiredSeconds ?? vid.durationSeconds);
                    const themeBg = {
                      green: 'from-[#00A651] to-[#007338]',
                      navy: 'from-[#132238] to-[#233b5d]',
                      orange: 'from-[#FF8A00] to-[#cc6b00]',
                      gold: 'from-[#C89D00] to-[#FF8A00]',
                    }[vid.thumbnailTheme];
                    return (
                      <div key={vid.id} className="rounded-3xl bg-white border border-[#132238]/8 overflow-hidden flex flex-col justify-between">
                        <div>
                          <MediaBanner src={vid.thumbnailUrl} alt={vid.title} fallbackClass={themeBg} className="h-44">
                            <span className="text-xs text-white/90 font-medium">
                              {vid.category} · {vid.durationSeconds}s ({reqSec}s req.)
                            </span>
                            <div className="flex items-end justify-between gap-3">
                              <h3 className="font-display font-bold text-lg leading-snug text-white">{vid.title}</h3>
                              <span className="font-display font-extrabold text-sm text-[#FFD400] shrink-0 tabular-nums">
                                +{vid.points} pts
                              </span>
                            </div>
                          </MediaBanner>
                          <p className="p-5 text-xs text-[#101613]/70 leading-relaxed">{vid.description || vid.summary}</p>
                        </div>
                        <div className="px-5 pb-5">
                          <button
                            type="button"
                            disabled={watched}
                            onClick={() => {
                              if (lockedPro) navigate('/pay');
                              else {
                                setWatchElapsedSec(0);
                                setWatchingVideoId(vid.id);
                              }
                            }}
                            className={`w-full py-3 rounded-xl text-xs font-semibold transition-colors inline-flex items-center justify-center gap-1.5 ${
                              watched
                                ? 'bg-[#00A651]/12 text-[#00A651]'
                                : lockedPro
                                ? 'bg-[#132238] text-[#FFD400]'
                                : 'bg-[#00A651] hover:bg-[#008A43] text-white'
                            }`}
                          >
                            {watched ? 'Reward Claimed' : lockedPro ? 'Pro Exclusive — Upgrade' : (
                              <>
                                <Play className="w-3.5 h-3.5" /> Watch Video
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          )}

          {/* MINI GAMES */}
          {section === 'games' && <MiniGames />}

          {/* COURSES / BOOSTS / DIGITAL PRODUCTS */}
          {section === 'courses' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="inline-flex items-center gap-1 p-1 bg-white rounded-2xl border border-[#132238]/10 self-start">
                  {(
                    [
                      ['courses', 'Courses', BookOpen],
                      ['boosts', 'Boosts', Zap],
                      ['products', 'Digital Products', ShoppingBag],
                    ] as const
                  ).map(([id, label, Icon]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setStoreTab(id)}
                      className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold ${
                        storeTab === id ? 'bg-[#132238] text-white' : 'text-[#132238]/70'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      {label}
                    </button>
                  ))}
                </div>
                <span className="text-xs text-[#132238]/75">
                  Wallet Balance: <strong className="text-[#00A651] tabular-nums">{formatMoney(currentUser.balanceNGN)}</strong>
                </span>
              </div>

              {storeTab === 'courses' && (
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {state.courses
                    .filter((c) => c.published !== false)
                    .map((course) => {
                      const owned = currentUser.purchasedCourseIds.includes(course.id);
                      const effPriceNGN = getEffectiveCoursePriceNGN(course.priceNGN, currentUser.plan, state.settings);
                      const discounted = effPriceNGN < course.priceNGN;
                      const lessonTotal = course.lessons?.length || course.lessonsCount || course.modules.length;
                      const themeFallback: Record<CourseItem['theme'], string> = {
                        navy: 'from-[#132238] to-[#233b5d]',
                        green: 'from-[#00A651] to-[#007338]',
                        orange: 'from-[#FF8A00] to-[#cc6b00]',
                        gold: 'from-[#C89D00] to-[#FF8A00]',
                        teal: 'from-[#0D9488] to-[#132238]',
                      };
                      const fallbackClass = themeFallback[course.theme];
                      return (
                        <div key={course.id} className="rounded-3xl bg-white border border-[#132238]/8 overflow-hidden flex flex-col justify-between">
                          <div>
                            <MediaBanner src={course.bannerUrl} alt={course.title} fallbackClass={fallbackClass} className="h-40">
                              <div className="flex items-center justify-between gap-2 text-xs text-white/90 font-semibold">
                                <span>{course.category || course.level}</span>
                                {course.featured && <span className="text-[#FFD400]">★ Featured</span>}
                              </div>
                              <div className="flex items-center justify-between text-xs text-white/90">
                                <span>{lessonTotal} lessons</span>
                                <span className="inline-flex items-center gap-1 font-semibold">
                                  <Star className="w-3.5 h-3.5 fill-[#FFD400] text-[#FFD400]" />
                                  {course.rating.toFixed(1)}
                                </span>
                              </div>
                            </MediaBanner>
                            <div className="p-6">
                              <button
                                type="button"
                                onClick={() => {
                                  setActiveLessonId('intro');
                                  setActiveCourseModal(course);
                                }}
                                className="text-left font-display font-bold text-lg text-[#132238] hover:text-[#00A651] transition-colors"
                              >
                                {course.title}
                              </button>
                              <p className="text-xs text-[#101613]/68 mt-1.5 leading-relaxed line-clamp-3">{course.description}</p>
                              <p className="text-xs text-[#132238]/55 mt-3">Instructor: {course.instructor}</p>
                            </div>
                          </div>
                          <div className="px-6 pb-6 pt-4 border-t border-[#132238]/6 flex items-center justify-between gap-3">
                            <div className="tabular-nums">
                              <p className="font-display font-extrabold text-xl text-[#132238]">{formatMoney(effPriceNGN)}</p>
                              {discounted && (
                                <p className="text-[11px] text-[#00A651] font-medium line-through opacity-75">
                                  {formatMoney(course.priceNGN)}
                                </p>
                              )}
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setActiveLessonId('intro');
                                  setActiveCourseModal(course);
                                }}
                                className="px-3.5 py-2.5 rounded-xl bg-[#F7F9F5] hover:bg-[#132238]/10 text-[#132238] text-xs font-semibold"
                              >
                                {owned ? 'Open Course' : 'Preview'}
                              </button>
                              {!owned && (
                                <button
                                  type="button"
                                  onClick={() => purchaseCourse(course)}
                                  className="px-3.5 py-2.5 rounded-xl bg-[#00A651] hover:bg-[#008A43] text-white text-xs font-semibold"
                                >
                                  Buy
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                </div>
              )}

              {storeTab === 'boosts' && (
                <div className="grid md:grid-cols-3 gap-5">
                  {state.boosts.map((boost) => (
                    <div key={boost.id} className="rounded-3xl bg-white p-6 border border-[#132238]/8 flex flex-col justify-between gap-5">
                      <div>
                        <div className="w-11 h-11 rounded-2xl afri-gradient text-[#132238] flex items-center justify-center mb-4">
                          <Zap className="w-5 h-5" />
                        </div>
                        <h3 className="font-display font-bold text-lg text-[#132238]">{boost.name}</h3>
                        <p className="text-xs font-semibold text-[#00A651] mt-0.5">{boost.durationLabel}</p>
                        <p className="text-xs text-[#101613]/70 mt-2 leading-relaxed">{boost.description}</p>
                      </div>
                      <div className="flex items-center justify-between pt-3 border-t border-[#132238]/6">
                        <span className="font-display font-extrabold text-xl text-[#132238] tabular-nums">
                          {formatMoney(boost.priceNGN)}
                        </span>
                        <button
                          type="button"
                          onClick={() => purchaseBoost(boost)}
                          className="px-4 py-2.5 rounded-xl bg-[#132238] hover:bg-[#00A651] text-white text-xs font-semibold transition-colors"
                        >
                          Activate Boost
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {storeTab === 'products' && (
                <div className="grid md:grid-cols-3 gap-5">
                  {state.products.map((prod) => {
                    const owned = currentUser.purchasedProductIds.includes(prod.id);
                    return (
                      <div key={prod.id} className="rounded-3xl bg-white p-6 border border-[#132238]/8 flex flex-col justify-between gap-5">
                        <div>
                          <span className="text-xs font-semibold text-[#FF8A00]">{prod.category} · {prod.itemCount}</span>
                          <h3 className="font-display font-bold text-lg text-[#132238] mt-1">{prod.title}</h3>
                          <p className="text-xs text-[#101613]/70 mt-2 leading-relaxed">{prod.description}</p>
                          <p className="text-[11px] text-[#132238]/55 mt-3">Format: {prod.format}</p>
                        </div>
                        <div className="flex items-center justify-between pt-3 border-t border-[#132238]/6">
                          <span className="font-display font-extrabold text-xl text-[#132238] tabular-nums">
                            {formatMoney(prod.priceNGN)}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              owned
                                ? pushToast({ type: 'success', title: 'Download ready', description: prod.title })
                                : purchaseProduct(prod)
                            }
                            className={`px-4 py-2.5 rounded-xl text-xs font-semibold ${
                              owned ? 'bg-[#132238] text-white' : 'bg-[#00A651] hover:bg-[#008A43] text-white'
                            }`}
                          >
                            {owned ? 'Download Pack' : 'Buy with Wallet'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* WALLET & WITHDRAWAL SCHEDULE */}
          {section === 'wallet' && (
            <div className="space-y-6">
              {/* Top Wallet Summary */}
              <div className="grid md:grid-cols-3 gap-5">
                <div className="rounded-3xl bg-[#132238] text-white p-6">
                  <p className="text-xs text-white/65">Available Cash Balance</p>
                  <p className="font-display font-extrabold text-3xl mt-1 tabular-nums">
                    {formatMoney(currentUser.balanceNGN)}
                  </p>
                  <p className="text-[11px] text-white/60 mt-2">
                    Min withdrawal: {formatMoney(state.settings.minWithdrawal.NGN)} · Fee: {state.settings.withdrawalFeePct}%
                  </p>
                </div>

                <div className="rounded-3xl bg-white p-6 border border-[#132238]/8">
                  <p className="text-xs text-[#101613]/60">Convertible Points</p>
                  <p className="font-display font-extrabold text-3xl text-[#FF8A00] mt-1 tabular-nums">
                    {currentUser.points.toLocaleString()} pts
                  </p>
                  <p className="text-[11px] text-[#101613]/60 mt-2 tabular-nums">
                    Rate: {state.settings.pointsPerCashUnit} pts = {formatMoney(state.settings.cashPerPointsBlockNGN)}
                  </p>
                </div>

                <div className="rounded-3xl bg-white p-6 border border-[#132238]/8">
                  <p className="text-xs text-[#101613]/60">Pending Withdrawals</p>
                  <p className="font-display font-extrabold text-3xl text-[#132238] mt-1 tabular-nums">
                    {formatMoney(
                      userWithdrawals
                        .filter((w) => w.status === 'Pending' || w.status === 'Approved')
                        .reduce((sum, w) => sum + w.amountNGN, 0)
                    )}
                  </p>
                  <p className="text-[11px] text-[#00A651] font-medium mt-2">
                    {userWithdrawals.filter((w) => w.status === 'Pending').length} awaiting batch payout
                  </p>
                </div>
              </div>

              {/* Withdrawal Schedule Widget (Next 3 payout dates + countdown) */}
              <div className="rounded-3xl bg-white p-6 sm:p-7 border border-[#132238]/8 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display font-extrabold text-lg text-[#132238]">Withdrawal Schedule</h2>
                    <p className="text-xs text-[#101613]/65">
                      Next 3 scheduled payout dates. Requests after cut-off automatically move to the next batch.
                    </p>
                  </div>
                  {nextEligibleBatch && (
                    <div className="text-right">
                      <p className="text-[11px] text-[#101613]/60">New requests join</p>
                      <p className="font-display font-bold text-sm text-[#00A651]">
                        {nextEligibleBatch.label} ({nextEligibleBatch.payoutDateISO})
                      </p>
                    </div>
                  )}
                </div>

                <div className="grid md:grid-cols-3 gap-4">
                  {next3Batches.map((batch) => {
                    const countdown = formatCountdownParts(batch.cutoffDate, nowTick);
                    const isJoining = nextEligibleBatch?.batchId === batch.batchId;
                    return (
                      <div
                        key={batch.batchId}
                        className={`rounded-2xl p-5 border ${
                          isJoining
                            ? 'bg-[#132238] text-white border-[#00A651]'
                            : 'bg-[#F7F9F5] text-[#132238] border-[#132238]/8'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span className="font-display font-bold text-sm">{batch.label}</span>
                          <span
                            className={`text-[11px] font-semibold ${
                              isJoining ? 'text-[#FFD400]' : batch.closedEarly || batch.isCutoffPassed ? 'text-red-500' : 'text-[#00A651]'
                            }`}
                          >
                            {batch.closedEarly
                              ? 'Closed'
                              : batch.isCutoffPassed
                              ? 'Cut-off Passed'
                              : isJoining
                              ? 'Current Batch'
                              : 'Upcoming'}
                          </span>
                        </div>
                        <p className={`text-xs ${isJoining ? 'text-white/80' : 'text-[#101613]/70'} tabular-nums`}>
                          Payout: {batch.payoutDateISO} · {batch.payoutTime}
                        </p>
                        <div className={`mt-3 pt-3 border-t ${isJoining ? 'border-white/12' : 'border-[#132238]/8'} flex items-center gap-2 text-xs font-mono font-semibold tabular-nums`}>
                          <Clock className={`w-3.5 h-3.5 ${isJoining ? 'text-[#FFD400]' : 'text-[#00A651]'}`} />
                          <span>{countdown.label}</span>
                        </div>
                        {batch.note && (
                          <p className={`text-[11px] mt-2 ${isJoining ? 'text-white/60' : 'text-[#101613]/55'}`}>
                            {batch.note}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Convert Points, Deposit, Request Withdrawal */}
              <div className="grid lg:grid-cols-12 gap-6">
                <div className="lg:col-span-5 space-y-6">
                  {/* Convert Points */}
                  <div className="rounded-3xl bg-white p-6 border border-[#132238]/8 space-y-4">
                    <h3 className="font-display font-bold text-base text-[#132238] flex items-center gap-2">
                      <RefreshCw className="w-4 h-4 text-[#00A651]" /> Convert Points to Cash
                    </h3>
                    <div>
                      <label htmlFor="conv-pts" className="block text-xs font-semibold text-[#132238] mb-1">
                        Points to Convert
                      </label>
                      <input
                        id="conv-pts"
                        type="number"
                        min={10}
                        step={10}
                        value={convertPtsInput}
                        onChange={(e) => setConvertPtsInput(e.target.value)}
                        className="w-full rounded-xl border border-[#132238]/15 bg-[#F7F9F5]/60 px-4 py-2.5 text-sm font-semibold tabular-nums"
                      />
                      <p className="text-xs text-[#00A651] font-medium mt-1.5 tabular-nums">
                        You receive: {formatMoney(pointsToCashNGN(Number(convertPtsInput) || 0, state.settings))}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => convertPointsToCash(Number(convertPtsInput) || 0)}
                      className="w-full py-3 rounded-xl bg-[#132238] hover:bg-[#00A651] text-white text-xs font-semibold transition-colors"
                    >
                      Convert Now
                    </button>
                  </div>

                  {/* Deposit */}
                  <div className="rounded-3xl bg-white p-6 border border-[#132238]/8 space-y-4">
                    <h3 className="font-display font-bold text-base text-[#132238]">Deposit to Wallet</h3>
                    <div>
                      <label htmlFor="dep-amt" className="block text-xs font-semibold text-[#132238] mb-1">
                        Amount ({countryInfo.currency})
                      </label>
                      <input
                        id="dep-amt"
                        type="number"
                        min={1}
                        value={depositLocalInput}
                        onChange={(e) => setDepositLocalInput(e.target.value)}
                        className="w-full rounded-xl border border-[#132238]/15 bg-[#F7F9F5]/60 px-4 py-2.5 text-sm font-semibold tabular-nums"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const valNGN = Math.round(
                          convertToNGN(Number(depositLocalInput) || 0, state.selectedCountry, state.settings)
                        );
                        depositToWallet(valNGN, countryInfo.paymentMethods[0]);
                      }}
                      className="w-full py-3 rounded-xl bg-[#00A651] hover:bg-[#008A43] text-white text-xs font-semibold transition-colors"
                    >
                      Add Funds via {countryInfo.paymentMethods[0]}
                    </button>
                  </div>
                </div>

                {/* Request Withdrawal */}
                <div className="lg:col-span-7 rounded-3xl bg-white p-6 sm:p-7 border border-[#132238]/8">
                  <h3 className="font-display font-bold text-lg text-[#132238]">Request Withdrawal</h3>
                  <p className="text-xs text-[#101613]/65 mt-0.5">
                    {state.settings.pauseWithdrawals
                      ? 'Withdrawals are currently paused.'
                      : nextEligibleBatch
                      ? `Requests submitted now join the ${nextEligibleBatch.label} (${nextEligibleBatch.payoutDateISO}).`
                      : 'Scheduled payout batches active.'}
                  </p>
                  <form onSubmit={handleWithdrawSubmit} className="mt-5 space-y-4">
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="wd-amount" className="block text-xs font-semibold text-[#132238] mb-1">
                          Amount ({countryInfo.currency})
                        </label>
                        <input
                          id="wd-amount"
                          type="number"
                          required
                          min={1}
                          value={withdrawLocalInput}
                          onChange={(e) => setWithdrawLocalInput(e.target.value)}
                          className="w-full rounded-xl border border-[#132238]/15 bg-[#F7F9F5]/60 px-4 py-2.5 text-sm font-semibold tabular-nums"
                        />
                      </div>
                      <div>
                        <label htmlFor="wd-bank" className="block text-xs font-semibold text-[#132238] mb-1">
                          Bank / Mobile Money
                        </label>
                        <select
                          id="wd-bank"
                          value={wdBank}
                          onChange={(e) => setWdBank(e.target.value)}
                          className="w-full rounded-xl border border-[#132238]/15 bg-[#F7F9F5]/60 px-4 py-2.5 text-sm font-medium"
                        >
                          {countryInfo.banks.map((b) => (
                            <option key={b} value={b}>
                              {b}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="wd-accnum" className="block text-xs font-semibold text-[#132238] mb-1">
                          Account / Mobile Number
                        </label>
                        <input
                          id="wd-accnum"
                          type="text"
                          required
                          value={wdAccountNum}
                          onChange={(e) => setWdAccountNum(e.target.value)}
                          className="w-full rounded-xl border border-[#132238]/15 bg-[#F7F9F5]/60 px-4 py-2.5 text-sm tabular-nums"
                        />
                      </div>
                      <div>
                        <label htmlFor="wd-accname" className="block text-xs font-semibold text-[#132238] mb-1">
                          Account Holder Name
                        </label>
                        <input
                          id="wd-accname"
                          type="text"
                          required
                          value={wdAccountName}
                          onChange={(e) => setWdAccountName(e.target.value)}
                          className="w-full rounded-xl border border-[#132238]/15 bg-[#F7F9F5]/60 px-4 py-2.5 text-sm"
                        />
                      </div>
                    </div>

                    <div className="rounded-2xl bg-[#F7F9F5] p-4 text-xs space-y-1.5 tabular-nums">
                      <div className="flex justify-between">
                        <span className="text-[#101613]/65">Fee ({state.settings.withdrawalFeePct}%)</span>
                        <span className="font-semibold text-[#132238]">{formatMoney(wdBreakdown.feeNGN)}</span>
                      </div>
                      <div className="flex justify-between pt-1.5 border-t border-[#132238]/8">
                        <span className="font-semibold text-[#132238]">Estimated Net Payout</span>
                        <span className="font-display font-bold text-[#00A651]">{formatMoney(wdBreakdown.netAmountNGN)}</span>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={state.settings.pauseWithdrawals}
                      className="w-full py-3.5 rounded-2xl bg-[#00A651] hover:bg-[#008A43] text-white font-semibold text-sm disabled:opacity-50"
                    >
                      Submit Withdrawal Request
                    </button>
                  </form>
                </div>
              </div>

              {/* Transaction History */}
              <div className="rounded-3xl bg-white p-6 border border-[#132238]/8 overflow-x-auto">
                <h3 className="font-display font-bold text-base text-[#132238] mb-4">Transaction History</h3>
                <table className="w-full text-left text-xs min-w-[600px]">
                  <thead className="text-[#101613]/55 border-b border-[#132238]/8">
                    <tr>
                      <th className="py-2.5 pr-4 font-semibold">Date</th>
                      <th className="py-2.5 pr-4 font-semibold">Description</th>
                      <th className="py-2.5 pr-4 font-semibold">Reference</th>
                      <th className="py-2.5 pr-4 font-semibold">Status</th>
                      <th className="py-2.5 text-right font-semibold">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#132238]/6">
                    {userTxs.map((tx) => (
                      <tr key={tx.id}>
                        <td className="py-3 pr-4 text-[#101613]/65 tabular-nums">{tx.createdAt.slice(0, 10)}</td>
                        <td className="py-3 pr-4 font-medium text-[#132238]">{tx.title}</td>
                        <td className="py-3 pr-4 font-mono text-[#101613]/65">{tx.reference}</td>
                        <td className="py-3 pr-4 font-semibold text-[#00A651]">{tx.status}</td>
                        <td className="py-3 text-right font-semibold tabular-nums">
                          {tx.amountNGN !== 0 ? `${tx.amountNGN > 0 ? '+' : ''}${formatMoney(tx.amountNGN)}` : ''}
                          {tx.pointsDelta ? ` ${tx.pointsDelta > 0 ? '+' : ''}${tx.pointsDelta} pts` : ''}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* REFERRALS */}
          {section === 'referrals' && (
            <div className="space-y-6">
              <div className="rounded-3xl bg-[#132238] text-white p-8 grid md:grid-cols-12 gap-6 items-center">
                <div className="md:col-span-7 space-y-3">
                  <Gift className="w-8 h-8 text-[#FFD400]" />
                  <h2 className="font-display font-extrabold text-3xl">Invite friends, earn bonus points</h2>
                  <p className="text-sm text-white/75 leading-relaxed">
                    Earn <strong>{state.settings.referralBonusPoints} points</strong> whenever a friend registers using your code and activates a Starter or Pro plan.
                  </p>
                </div>
                <div className="md:col-span-5 glass-navy rounded-2xl p-5 space-y-3">
                  <p className="text-xs text-white/65">Your Referral Code</p>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-bold text-2xl text-[#FFD400]">{currentUser.referralCode}</span>
                    <button
                      type="button"
                      onClick={() => copyText(currentUser.referralCode, 'Referral code copied')}
                      className="px-3.5 py-2 rounded-xl bg-[#00A651] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <Copy className="w-3.5 h-3.5" /> Copy
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      copyText(`https://${state.settings.domain}/register?ref=${currentUser.referralCode}`, 'Referral link copied')
                    }
                    className="w-full py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-medium"
                  >
                    Copy Invite Link
                  </button>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-5">
                <div className="rounded-3xl bg-white p-6 border border-[#132238]/8">
                  <p className="text-xs text-[#101613]/60">Total Referrals</p>
                  <p className="font-display font-extrabold text-4xl text-[#132238] tabular-nums mt-1">
                    {currentUser.referralCount}
                  </p>
                </div>
                <div className="rounded-3xl bg-white p-6 border border-[#132238]/8">
                  <p className="text-xs text-[#101613]/60">Referral Earnings</p>
                  <p className="font-display font-extrabold text-4xl text-[#00A651] tabular-nums mt-1">
                    {formatMoney(currentUser.referralEarningsNGN)}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* ACTIVATE CODE INLINE */}
          {section === 'activate' && (
            <div className="max-w-xl rounded-3xl bg-white p-8 border border-[#132238]/8 space-y-5">
              <h2 className="font-display font-extrabold text-2xl text-[#132238]">Redeem Activation Code</h2>
              <p className="text-sm text-[#101613]/70">
                Enter your unique code to activate or upgrade your account to Starter or Pro immediately.
              </p>
              {inlineCodeMsg && (
                <div
                  className={`rounded-xl px-4 py-3 text-xs font-medium border ${
                    inlineCodeMsg.ok
                      ? 'bg-[#00A651]/10 border-[#00A651]/30 text-[#006B34]'
                      : 'bg-red-50 border-red-200 text-red-700'
                  }`}
                >
                  {inlineCodeMsg.text}
                </div>
              )}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const r = redeemActivationCode(inlineCode);
                  setInlineCodeMsg({ ok: r.ok, text: r.message });
                  if (r.ok) setInlineCode('');
                }}
                className="space-y-4"
              >
                <input
                  type="text"
                  value={inlineCode}
                  onChange={(e) => setInlineCode(e.target.value.toUpperCase())}
                  placeholder="AFRI-PRO-XXXXXX"
                  className="w-full rounded-2xl border border-[#132238]/15 bg-[#F7F9F5]/70 px-4 py-3.5 font-mono text-base font-bold text-center uppercase tracking-wider"
                />
                <div className="flex flex-wrap gap-3">
                  <button
                    type="submit"
                    className="flex-1 py-3 rounded-xl bg-[#00A651] hover:bg-[#008A43] text-white text-sm font-semibold"
                  >
                    Activate Now
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/pay')}
                    className="px-5 py-3 rounded-xl border border-[#132238]/15 text-[#132238] text-sm font-semibold"
                  >
                    Buy Code
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* PROFILE */}
          {section === 'profile' && (
            <div className="max-w-2xl rounded-3xl bg-white p-8 border border-[#132238]/8">
              <h2 className="font-display font-extrabold text-2xl text-[#132238]">Profile & Payout Details</h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  updateProfile({
                    name: profName,
                    email: profEmail,
                    phone: profPhone,
                    country: profCountry,
                    bankName: profBank,
                    accountNumber: profAcctNo,
                    accountName: profName,
                  });
                }}
                className="mt-6 space-y-4"
              >
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="p-name" className="block text-xs font-semibold text-[#132238] mb-1">Full Name</label>
                    <input id="p-name" value={profName} onChange={(e) => setProfName(e.target.value)} className="w-full rounded-xl border border-[#132238]/15 px-4 py-2.5 text-sm" />
                  </div>
                  <div>
                    <label htmlFor="p-email" className="block text-xs font-semibold text-[#132238] mb-1">Email</label>
                    <input id="p-email" type="email" value={profEmail} onChange={(e) => setProfEmail(e.target.value)} className="w-full rounded-xl border border-[#132238]/15 px-4 py-2.5 text-sm" />
                  </div>
                  <div>
                    <label htmlFor="p-phone" className="block text-xs font-semibold text-[#132238] mb-1">Phone</label>
                    <input id="p-phone" value={profPhone} onChange={(e) => setProfPhone(e.target.value)} className="w-full rounded-xl border border-[#132238]/15 px-4 py-2.5 text-sm" />
                  </div>
                  <div>
                    <label htmlFor="p-country" className="block text-xs font-semibold text-[#132238] mb-1">Country</label>
                    <select id="p-country" value={profCountry} onChange={(e) => setProfCountry(e.target.value as CountryCode)} className="w-full rounded-xl border border-[#132238]/15 px-4 py-2.5 text-sm">
                      {COUNTRY_LIST.map((c) => (
                        <option key={c.code} value={c.code}>{c.name} ({c.currency})</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="p-bank" className="block text-xs font-semibold text-[#132238] mb-1">Default Bank / MoMo</label>
                    <input id="p-bank" value={profBank} onChange={(e) => setProfBank(e.target.value)} className="w-full rounded-xl border border-[#132238]/15 px-4 py-2.5 text-sm" />
                  </div>
                  <div>
                    <label htmlFor="p-acct" className="block text-xs font-semibold text-[#132238] mb-1">Account Number</label>
                    <input id="p-acct" value={profAcctNo} onChange={(e) => setProfAcctNo(e.target.value)} className="w-full rounded-xl border border-[#132238]/15 px-4 py-2.5 text-sm tabular-nums" />
                  </div>
                </div>
                <button type="submit" className="px-6 py-3 rounded-xl bg-[#00A651] hover:bg-[#008A43] text-white text-sm font-semibold">
                  Save Changes
                </button>
              </form>
            </div>
          )}

          {/* SUPPORT */}
          {section === 'support' && (
            <div className="grid lg:grid-cols-12 gap-6">
              <div className="lg:col-span-6 rounded-3xl bg-white p-7 border border-[#132238]/8">
                <h2 className="font-display font-extrabold text-xl text-[#132238]">Contact Support</h2>
                <p className="text-xs text-[#101613]/65 mt-1">
                  Direct email: <strong className="text-[#00A651]">{state.settings.supportEmail}</strong> · Payments: <strong>{state.settings.paymentsEmail}</strong>
                </p>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    createSupportTicket(ticketSubject, ticketMsg);
                    setTicketSubject('');
                    setTicketMsg('');
                  }}
                  className="mt-5 space-y-4"
                >
                  <div>
                    <label htmlFor="t-subj" className="block text-xs font-semibold text-[#132238] mb-1">Subject</label>
                    <input id="t-subj" required value={ticketSubject} onChange={(e) => setTicketSubject(e.target.value)} className="w-full rounded-xl border border-[#132238]/15 px-4 py-2.5 text-sm" />
                  </div>
                  <div>
                    <label htmlFor="t-msg" className="block text-xs font-semibold text-[#132238] mb-1">Message</label>
                    <textarea id="t-msg" required rows={4} value={ticketMsg} onChange={(e) => setTicketMsg(e.target.value)} className="w-full rounded-xl border border-[#132238]/15 px-4 py-2.5 text-sm" />
                  </div>
                  <button type="submit" className="px-6 py-3 rounded-xl bg-[#00A651] hover:bg-[#008A43] text-white text-sm font-semibold">
                    Submit Ticket
                  </button>
                </form>
              </div>
              <div className="lg:col-span-6 rounded-3xl bg-white p-7 border border-[#132238]/8 space-y-4">
                <h3 className="font-display font-bold text-base text-[#132238]">Your Tickets</h3>
                <div className="divide-y divide-[#132238]/8">
                  {state.tickets.filter((t) => t.userId === currentUser.id).map((t) => (
                    <div key={t.id} className="py-3.5">
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="font-semibold text-[#132238]">{t.subject}</span>
                        <span className={`font-semibold ${t.status === 'Resolved' ? 'text-[#00A651]' : 'text-[#FF8A00]'}`}>
                          {t.status}
                        </span>
                      </div>
                      <p className="text-xs text-[#101613]/65">{t.message}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Course Detail & Inline Player Modal */}
      {activeCourseModal && (() => {
        const latestCourse = state.courses.find((c) => c.id === activeCourseModal.id) ?? activeCourseModal;
        const owned = currentUser.purchasedCourseIds.includes(latestCourse.id);
        const effPriceNGN = getEffectiveCoursePriceNGN(latestCourse.priceNGN, currentUser.plan, state.settings);
        const sortedLessons = [...(latestCourse.lessons ?? [])].sort((a, b) => a.order - b.order);
        const currentLesson = activeLessonId !== 'intro' ? sortedLessons.find((l) => l.id === activeLessonId) : undefined;
        const canPlayCurrent =
          activeLessonId === 'intro' || owned || Boolean(currentLesson?.freePreview);
        const activeVideoUrl = currentLesson && canPlayCurrent ? currentLesson.videoUrl : latestCourse.introVideoUrl;
        const activeVideoTitle = currentLesson && canPlayCurrent ? currentLesson.title : `${latestCourse.title} — Intro`;
        const themeFallbackMap: Record<CourseItem['theme'], string> = {
          navy: 'from-[#132238] to-[#233b5d]',
          green: 'from-[#00A651] to-[#007338]',
          orange: 'from-[#FF8A00] to-[#cc6b00]',
          gold: 'from-[#C89D00] to-[#FF8A00]',
          teal: 'from-[#0D9488] to-[#132238]',
        };
        const themeFallback = themeFallbackMap[latestCourse.theme];

        return (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
            <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
              <MediaBanner src={latestCourse.bannerUrl} alt={latestCourse.title} fallbackClass={themeFallback} className="h-44 sm:h-52">
                <div className="flex items-start justify-between gap-4">
                  <span className="text-xs font-semibold text-[#FFD400]">
                    {owned ? 'Enrolled Course' : latestCourse.category || latestCourse.level}
                    {latestCourse.featured ? ' · Featured' : ''}
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveCourseModal(null)}
                    aria-label="Close course"
                    className="p-2 rounded-xl bg-white/20 hover:bg-white/30 text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div>
                  <h3 className="font-display font-extrabold text-2xl text-white leading-snug">{latestCourse.title}</h3>
                  <p className="text-xs text-white/85 mt-1">Instructor: {latestCourse.instructor}</p>
                </div>
              </MediaBanner>

              <div className="p-6 sm:p-7 space-y-6">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#132238]">{activeVideoTitle}</span>
                    {activeLessonId !== 'intro' && (
                      <button
                        type="button"
                        onClick={() => setActiveLessonId('intro')}
                        className="text-[#00A651] font-semibold hover:underline"
                      >
                        Back to Intro Video
                      </button>
                    )}
                  </div>
                  <VideoPlayerEmbed
                    url={activeVideoUrl}
                    title={activeVideoTitle}
                    emptyMessage="Video lesson is being prepared by the instructor."
                  />
                  {currentLesson?.description && (
                    <p className="text-xs text-[#101613]/70 leading-relaxed">{currentLesson.description}</p>
                  )}
                </div>

                <p className="text-sm text-[#101613]/75 leading-relaxed">{latestCourse.description}</p>

                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-[#132238]">
                      Course Curriculum ({sortedLessons.length > 0 ? sortedLessons.length : latestCourse.modules.length} lessons)
                    </p>
                    {!owned && (
                      <span className="text-[11px] font-medium text-[#FF8A00]">
                        Purchase to unlock all lessons
                      </span>
                    )}
                  </div>

                  {sortedLessons.length > 0 ? (
                    sortedLessons.map((lesson, idx) => {
                      const unlocked = owned || lesson.freePreview;
                      const isPlaying = activeLessonId === lesson.id;
                      return (
                        <button
                          key={lesson.id}
                          type="button"
                          disabled={!unlocked}
                          onClick={() => setActiveLessonId(lesson.id)}
                          className={`w-full text-left rounded-2xl px-4 py-3.5 border transition-colors flex items-center justify-between gap-3 ${
                            isPlaying
                              ? 'bg-[#132238] text-white border-[#132238]'
                              : unlocked
                              ? 'bg-[#F7F9F5] hover:border-[#00A651]/40 border-[#132238]/8 text-[#132238]'
                              : 'bg-[#F7F9F5]/60 border-[#132238]/6 text-[#132238]/55 cursor-not-allowed'
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-semibold truncate">
                              {String(idx + 1).padStart(2, '0')}. {lesson.title}
                            </p>
                            <p className={`text-[11px] mt-0.5 ${isPlaying ? 'text-white/75' : 'text-[#101613]/55'}`}>
                              {lesson.duration || 'Video Lesson'}
                              {lesson.freePreview && !owned ? ' · Free Preview' : ''}
                            </p>
                          </div>
                          {unlocked ? (
                            <Play className={`w-4 h-4 shrink-0 ${isPlaying ? 'text-[#FFD400]' : 'text-[#00A651]'}`} />
                          ) : (
                            <Lock className="w-4 h-4 shrink-0 text-[#132238]/40" />
                          )}
                        </button>
                      );
                    })
                  ) : (
                    latestCourse.modules.map((mod, i) => (
                      <div key={mod} className="rounded-xl bg-[#F7F9F5] px-4 py-3 text-xs font-medium text-[#132238] flex items-center justify-between">
                        <span>{String(i + 1).padStart(2, '0')}. {mod}</span>
                        {owned ? (
                          <CheckCircle2 className="w-4 h-4 text-[#00A651]" />
                        ) : (
                          <Lock className="w-4 h-4 text-[#132238]/40" />
                        )}
                      </div>
                    ))
                  )}
                </div>

                <div className="pt-4 border-t border-[#132238]/8 flex flex-wrap items-center justify-between gap-3">
                  {owned ? (
                    <span className="text-xs font-semibold text-[#00A651] inline-flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" /> All lessons unlocked
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => purchaseCourse(latestCourse)}
                      className="flex-1 py-3 px-5 rounded-xl bg-[#00A651] hover:bg-[#008A43] text-white text-xs font-semibold tabular-nums"
                    >
                      Buy with Wallet — {formatMoney(effPriceNGN)}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setActiveCourseModal(null)}
                    className="px-6 py-3 rounded-xl bg-[#132238] text-white text-xs font-semibold"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
