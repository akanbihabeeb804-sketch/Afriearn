import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  Check,
  ChevronDown,
  Gamepad2,
  Menu,
  Play,
  ShieldCheck,
  Smartphone,
  Star,
  Store,
  TrendingUp,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useAfriEarn } from '../context/AfriEarnContext';
import { BrandLogo, AfricaMapIcon } from './BrandLogo';
import { CountrySelector } from './CountrySelector';
import { COUNTRIES, getPlanPriceLocal, formatLocalAmount, getUpcomingPayoutBatches } from '../utils/coreLogic';

const TESTIMONIALS = [
  {
    name: 'Ifeoma Adeyemi',
    city: 'Lagos, Nigeria',
    flag: 'NG',
    role: 'Freelance Designer',
    quote:
      'I started on Starter with ₦1,000, used my earned balance to unlock Graphic Design with Canva, and withdrew my first earnings right on the 15th payout batch.',
    result: '₦42,800 earned & withdrawn',
  },
  {
    name: 'Kevin Otieno',
    city: 'Nairobi, Kenya',
    flag: 'KE',
    role: 'University Student',
    quote:
      'Switching to KES lets me track everything in Shillings. Daily quizzes and video tasks fit cleanly between lectures, and M-Pesa payouts land right on schedule.',
    result: 'KSh 6,400 withdrawn on time',
  },
  {
    name: 'Abena Osei',
    city: 'Kumasi, Ghana',
    flag: 'GH',
    role: 'Social Media Manager',
    quote:
      'I bought my Pro code from a verified vendor on WhatsApp and activated it in under a minute. The 30% course discount paid for the plan immediately.',
    result: 'GH₵ 510 saved & earned',
  },
  {
    name: 'Sipho Nkosi',
    city: 'Cape Town, South Africa',
    flag: 'ZA',
    role: 'Content Creator',
    quote:
      'The Video Editing course and daily task streak gave me both structure and income. Having fixed payout dates makes planning my monthly budget effortless.',
    result: 'R 980 settled to Capitec',
  },
];

const FAQS = [
  {
    q: 'How do I activate my Starter or Pro plan?',
    a: 'Choose Starter (₦1,000 / KSh 84 / GH₵8 / R12) or Pro (₦1,500 / KSh 126 / GH₵12 / R18) and visit our payment portal to pay directly or purchase from a verified local vendor in your country. You receive a unique single-use activation code (such as AFRI-PRO-XXXXXX) which you enter at /activate.',
  },
  {
    q: 'Can I switch currencies between Nigeria, Kenya, Ghana, and South Africa?',
    a: 'Yes. Use the country selector in the pricing section or inside your dashboard. Every plan price, wallet balance, course fee, and minimum withdrawal converts instantly into NGN, KES, GHS, or ZAR.',
  },
  {
    q: 'When are withdrawals paid out?',
    a: 'AfriEarn processes payouts on scheduled monthly batches (by default the 5th, 15th, and 25th of every month). Requests placed before the cut-off time join the next batch automatically, and late requests roll into the following date.',
  },
  {
    q: 'Can I spend my earned balance without withdrawing?',
    a: 'Yes. Convert your points into wallet cash and spend directly on digital courses, 24-hour earning boosts, extra game lives, templates, ebooks, and caption packs inside the app.',
  },
  {
    q: 'How do verified vendors work?',
    a: 'Approved vendors buy activation code packs at a wholesale discount inside the Vendor Portal and sell them locally to members via WhatsApp and mobile transfers.',
  },
];

export function LandingPage() {
  const { state, navigate, setCountry, startCheckout, openVendorsForCountry, formatMoney } = useAfriEarn();
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const country = state.selectedCountry;
  const info = COUNTRIES[country];
  const starterPrice = getPlanPriceLocal('starter', country, state.settings);
  const proPrice = getPlanPriceLocal('pro', country, state.settings);
  const nextBatch = getUpcomingPayoutBatches(state.payoutSchedule, new Date(), 1)[0];

  const courseThemeBg: Record<string, string> = {
    green: 'from-[#00A651] to-[#00773B]',
    navy: 'from-[#132238] to-[#243B5E]',
    orange: 'from-[#FF8A00] to-[#D96A00]',
    gold: 'from-[#D4A400] to-[#FF8A00]',
    teal: 'from-[#0C5A55] to-[#00A651]',
  };

  return (
    <div className="min-h-screen bg-[#F7F9F5] text-[#101613]">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#132238]/8">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-3 sm:gap-6">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A651] rounded-xl"
            aria-label="AfriEarn Home"
          >
            <BrandLogo variant="light" size="sm" className="sm:hidden" />
            <BrandLogo variant="light" size="md" className="hidden sm:block" />
          </button>

          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-[#132238]/80">
            <a href="#top" className="hover:text-[#00A651] transition-colors whitespace-nowrap shrink-0">
              Home
            </a>
            <a href="#how-it-works" className="hover:text-[#00A651] transition-colors whitespace-nowrap shrink-0">
              How It Works
            </a>
            <a href="#earn" className="hover:text-[#00A651] transition-colors whitespace-nowrap shrink-0">
              Earn
            </a>
            <a href="#pricing" className="hover:text-[#00A651] transition-colors whitespace-nowrap shrink-0">
              Pricing
            </a>
            <button
              type="button"
              onClick={() => navigate('/pay')}
              className="hover:text-[#00A651] transition-colors whitespace-nowrap shrink-0"
            >
              Pay
            </button>
            <button
              type="button"
              onClick={() => openVendorsForCountry('ALL')}
              className="hover:text-[#00A651] transition-colors whitespace-nowrap shrink-0"
            >
              Vendors
            </button>
            <a href="#faq" className="hover:text-[#00A651] transition-colors whitespace-nowrap shrink-0">
              FAQ
            </a>
          </nav>

          <div className="hidden md:flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="px-4 py-2.5 text-sm font-semibold text-[#132238] hover:text-[#00A651] transition-colors whitespace-nowrap shrink-0"
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => navigate('/register')}
              className="px-5 py-2.5 rounded-2xl bg-[#00A651] hover:bg-[#008A43] text-white text-sm font-semibold shadow-sm shadow-[#00A651]/25 transition-all whitespace-nowrap shrink-0"
            >
              Get Started
            </button>
          </div>

          <div className="flex md:hidden items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-[#F7F9F5] text-[#132238] border border-[#132238]/10"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-white border-t border-[#132238]/10 px-4 py-4 space-y-1 shadow-lg">
            <a href="#top" onClick={() => setMobileMenuOpen(false)} className="flex items-center min-h-[48px] px-3 rounded-xl hover:bg-[#F7F9F5] text-base font-medium text-[#132238]">
              Home
            </a>
            <a href="#how-it-works" onClick={() => setMobileMenuOpen(false)} className="flex items-center min-h-[48px] px-3 rounded-xl hover:bg-[#F7F9F5] text-base font-medium text-[#132238]">
              How It Works
            </a>
            <a href="#earn" onClick={() => setMobileMenuOpen(false)} className="flex items-center min-h-[48px] px-3 rounded-xl hover:bg-[#F7F9F5] text-base font-medium text-[#132238]">
              Earn
            </a>
            <a href="#pricing" onClick={() => setMobileMenuOpen(false)} className="flex items-center min-h-[48px] px-3 rounded-xl hover:bg-[#F7F9F5] text-base font-medium text-[#132238]">
              Pricing
            </a>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                navigate('/pay');
              }}
              className="flex items-center w-full text-left min-h-[48px] px-3 rounded-xl hover:bg-[#F7F9F5] text-base font-medium text-[#132238]"
            >
              Pay
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                openVendorsForCountry('ALL');
              }}
              className="flex items-center w-full text-left min-h-[48px] px-3 rounded-xl hover:bg-[#F7F9F5] text-base font-medium text-[#132238]"
            >
              Vendors
            </button>
            <a href="#faq" onClick={() => setMobileMenuOpen(false)} className="flex items-center min-h-[48px] px-3 rounded-xl hover:bg-[#F7F9F5] text-base font-medium text-[#132238]">
              FAQ
            </a>
            <div className="pt-3 mt-2 flex flex-col sm:flex-row gap-2.5 border-t border-[#132238]/10">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  navigate('/login');
                }}
                className="w-full min-h-[48px] rounded-xl border border-[#132238]/15 text-base font-semibold text-[#132238]"
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  navigate('/register');
                }}
                className="w-full min-h-[48px] rounded-xl bg-[#00A651] text-white text-base font-semibold"
              >
                Get Started
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Dark Navy Hero */}
      <section id="top" className="relative bg-[#132238] text-white overflow-hidden">
        <div
          className="absolute -top-28 -right-24 w-[520px] h-[520px] rounded-full opacity-20 blur-3xl pointer-events-none"
          style={{ background: 'linear-gradient(135deg, #00A651 0%, #FFD400 55%, #FF8A00 100%)' }}
        />
        <div
          className="absolute bottom-0 -left-32 w-[380px] h-[380px] rounded-full opacity-15 blur-3xl pointer-events-none"
          style={{ background: '#00A651' }}
        />

        <div className="relative max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-14 sm:pt-14 sm:pb-16 lg:pt-20 lg:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-10 items-center">
            {/* Hero Left */}
            <div className="lg:col-span-7 space-y-5 sm:space-y-6 min-w-0">
              <BrandLogo variant="dark" size="sm" />

              <h1
                className="font-display font-extrabold text-white tracking-tight leading-[1.1]"
                style={{ fontSize: 'clamp(1.85rem, 4.8vw, 3.85rem)', textWrap: 'balance' }}
              >
                Turn daily tasks into{' '}
                <span className="afri-gradient-text">real income</span> and in-demand skills.
              </h1>

              <p className="text-[15px] sm:text-lg text-white/75 leading-relaxed max-w-xl">
                Built for Nigeria, Kenya, Ghana, and South Africa. Complete verified daily tasks, watch short skill videos, play mini games, unlock practical digital courses, and withdraw straight to local banks on fixed payout dates.
              </p>

              <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => startCheckout('pro', country)}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[48px] px-7 py-3.5 rounded-2xl bg-[#00A651] hover:bg-[#008A43] text-white font-semibold text-base shadow-lg shadow-[#00A651]/30 transition-all"
                >
                  Start Earning Today
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/activate')}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-3.5 rounded-2xl glass-navy hover:bg-white/12 text-white font-semibold text-base transition-all"
                >
                  Activate a Code
                </button>
              </div>

              <div className="pt-3 text-xs sm:text-sm text-white/65 flex flex-wrap items-center gap-x-3 gap-y-1.5">
                <span>Nigeria (₦)</span>
                <span aria-hidden="true">·</span>
                <span>Kenya (KSh)</span>
                <span aria-hidden="true">·</span>
                <span>Ghana (GH₵)</span>
                <span aria-hidden="true">·</span>
                <span>South Africa (R)</span>
                <span aria-hidden="true">·</span>
                <span>Scheduled Payouts</span>
              </div>
            </div>

            {/* Hero Right: Phone Mockup */}
            <div className="lg:col-span-5 flex justify-center lg:justify-end">
              <div className="relative w-full max-w-[330px]">
                {/* Outer phone shell */}
                <div className="rounded-[40px] bg-[#0B1524] p-3 border border-white/15 shadow-2xl shadow-black/50">
                  <div className="rounded-[30px] bg-[#F7F9F5] text-[#101613] overflow-hidden">
                    {/* Top notch bar */}
                    <div className="bg-[#132238] text-white px-5 pt-4 pb-6">
                      <div className="flex items-center justify-between mb-5">
                        <div className="flex items-center gap-2">
                          <AfricaMapIcon className="w-6 h-6" />
                          <span className="font-display font-bold text-sm">
                            Afri<span className="text-[#00A651]">Earn</span>
                          </span>
                        </div>
                        <span className="text-[11px] font-semibold text-[#FFD400] tabular-nums">
                          {info.currency} Wallet
                        </span>
                      </div>

                      <p className="text-[11px] text-white/65">Available Balance</p>
                      <p className="font-display font-extrabold text-3xl text-white tabular-nums mt-1">
                        {formatMoney(18400)}
                      </p>
                      <div className="mt-4 pt-3 border-t border-white/12 flex items-center justify-between text-xs">
                        <span className="text-white/75">Reward Points</span>
                        <span className="font-semibold text-[#FFD400] tabular-nums">1,420 pts</span>
                      </div>
                    </div>

                    {/* Phone body */}
                    <div className="p-4 space-y-3">
                      <div className="rounded-2xl bg-white p-3.5 shadow-sm border border-[#132238]/6 flex items-center justify-between">
                        <div>
                          <p className="text-[11px] text-[#101613]/60">Next Payout Batch</p>
                          <p className="font-display font-bold text-sm text-[#132238]">
                            {nextBatch ? nextBatch.label : '5th Batch'}
                          </p>
                        </div>
                        <span className="text-xs font-semibold text-[#00A651] tabular-nums">
                          {nextBatch ? nextBatch.payoutDateISO : 'Scheduled'}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          onClick={() => navigate('/dashboard')}
                          className="rounded-2xl bg-[#00A651] text-white p-3 text-left transition-transform active:scale-95"
                        >
                          <Play className="w-4 h-4 mb-2" />
                          <p className="text-xs font-semibold">Watch & Earn</p>
                          <p className="text-[10px] text-white/80">Up to 2x Pro</p>
                        </button>
                        <button
                          type="button"
                          onClick={() => navigate('/dashboard')}
                          className="rounded-2xl afri-gradient text-[#132238] p-3 text-left transition-transform active:scale-95"
                        >
                          <Gamepad2 className="w-4 h-4 mb-2" />
                          <p className="text-xs font-bold">Mini Games</p>
                          <p className="text-[10px] font-medium text-[#132238]/80">Spin · Quiz · Match</p>
                        </button>
                      </div>

                      <div className="rounded-2xl bg-white p-3.5 shadow-sm border border-[#132238]/6 space-y-2.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-[#132238]">Recent Activity</span>
                          <span className="text-[#00A651] font-medium">Completed</span>
                        </div>
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-[#101613]/75">Daily Check-In</span>
                          <span className="font-semibold text-[#00A651] tabular-nums">+40 pts</span>
                        </div>
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-[#101613]/75">Spin Wheel Bonus</span>
                          <span className="font-semibold text-[#FF8A00] tabular-nums">+75 pts</span>
                        </div>
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-[#101613]/75">Course Unlocked</span>
                          <span className="font-semibold text-[#132238] tabular-nums">Canva Design</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 lg:py-24">
        <div className="max-w-2xl mb-10 sm:mb-14">
          <p className="text-sm font-semibold text-[#00A651] mb-2">How It Works</p>
          <h2
            className="font-display font-extrabold text-[#132238] tracking-tight leading-tight"
            style={{ fontSize: 'clamp(1.65rem, 3.5vw, 2.35rem)' }}
          >
            Three steps from activation to scheduled payout
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6">
          {[
            {
              num: '01',
              title: 'Choose a Plan & Activate',
              desc: 'Pick Starter or Pro in your local currency. Pay directly online or buy a unique single-use code from a verified vendor in your country, then redeem at /activate.',
              cta: 'View Plans',
              onClick: () => document.getElementById('pricing')?.scrollIntoView({ behavior: 'smooth' }),
            },
            {
              num: '02',
              title: 'Complete Tasks, Watch & Play',
              desc: 'Earn reward points every day through social tasks, check-ins, short skill videos, Spin Wheel, Daily Quiz, and Memory Match — boosted by Pro multipliers.',
              cta: 'Explore Dashboard',
              onClick: () => navigate('/dashboard'),
            },
            {
              num: '03',
              title: 'Withdraw Cash',
              desc: 'Convert your points to wallet balance and request payout to your local bank or mobile money on scheduled batch payout dates.',
              cta: 'See Payout Dates',
              onClick: () => {
                setOpenFaq(2);
                document.getElementById('faq')?.scrollIntoView({ behavior: 'smooth' });
              },
            },
          ].map((step) => (
            <div
              key={step.num}
              className="rounded-3xl bg-white p-8 shadow-sm shadow-[#132238]/5 border border-[#132238]/6 flex flex-col justify-between"
            >
              <div>
                <span className="font-display font-extrabold text-3xl afri-gradient-text tabular-nums">{step.num}</span>
                <h3 className="font-display font-bold text-xl text-[#132238] mt-4 mb-3">{step.title}</h3>
                <p className="text-sm text-[#101613]/72 leading-relaxed">{step.desc}</p>
              </div>
              <button
                type="button"
                onClick={step.onClick}
                className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-[#00A651] hover:text-[#132238] transition-colors self-start"
              >
                {step.cta}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Core Features */}
      <section id="earn" className="bg-white border-y border-[#132238]/6 py-14 sm:py-20 lg:py-24">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 mb-10 sm:mb-14">
            <div className="max-w-xl">
              <p className="text-sm font-semibold text-[#00A651] mb-2">Built for Everyday Growth</p>
              <h2
                className="font-display font-extrabold text-[#132238] tracking-tight leading-tight"
                style={{ fontSize: 'clamp(1.65rem, 3.5vw, 2.35rem)' }}
              >
                One wallet to earn, learn, and withdraw locally
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/pay/vendors')}
              className="inline-flex items-center gap-2 min-h-[44px] text-sm font-semibold text-[#132238] hover:text-[#00A651] transition-colors self-start md:self-auto"
            >
              <Store className="w-4 h-4 text-[#00A651]" />
              Find a Local Vendor
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
            {[
              {
                icon: TrendingUp,
                title: 'Multi-Currency Wallets',
                desc: 'Switch seamlessly between NGN, KES, GHS, and ZAR. Every balance, task value, course fee, and withdrawal minimum updates instantly.',
              },
              {
                icon: ShieldCheck,
                title: 'Single-Use Activation Codes',
                desc: 'Every code follows AFRI-STARTER-XXXXXX or AFRI-PRO-XXXXXX format with expiry validation, duplicate prevention, and brute-force lockout protection.',
              },
              {
                icon: Calendar,
                title: 'Transparent Payout Batches',
                desc: 'Live countdowns to the next 3 payout cut-offs so you always know exactly which scheduled settlement batch your request joins.',
              },
              {
                icon: Gamepad2,
                title: 'Playable Daily Mini Games',
                desc: 'Spin Wheel, 5-question Daily Quiz, and Memory Match turn spare minutes into extra points with plan-based free plays.',
              },
              {
                icon: BookOpen,
                title: 'Practical African Courses',
                desc: 'Master Canva, Email Marketing, Social Media Marketing, Video Editing, and Freelancing directly from your earned balance.',
              },
              {
                icon: Users,
                title: 'Verified Vendor Network',
                desc: 'Trusted local partners stock wholesale codes across Lagos, Abuja, Nairobi, Accra, and Johannesburg for instant WhatsApp fulfillment.',
              },
            ].map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="rounded-3xl bg-[#F7F9F5] p-7 border border-[#132238]/6 hover:border-[#00A651]/35 transition-colors"
                >
                  <div className="w-11 h-11 rounded-2xl bg-[#132238] text-[#FFD400] flex items-center justify-center mb-5">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-display font-bold text-lg text-[#132238] mb-2">{feat.title}</h3>
                  <p className="text-sm text-[#101613]/72 leading-relaxed">{feat.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 lg:py-24">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 mb-10 sm:mb-12">
          <div className="max-w-xl">
            <p className="text-sm font-semibold text-[#00A651] mb-2">Membership Plans</p>
            <h2
              className="font-display font-extrabold text-[#132238] tracking-tight leading-tight"
              style={{ fontSize: 'clamp(1.65rem, 3.5vw, 2.35rem)' }}
            >
              Simple one-time activation in {info.name}
            </h2>
          </div>
          <div className="w-full sm:w-auto">
            <CountrySelector value={country} onChange={setCountry} />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8 max-w-4xl">
          {/* Starter Plan */}
          <div className="rounded-3xl bg-white p-6 sm:p-10 shadow-sm shadow-[#132238]/5 border border-[#132238]/10 flex flex-col justify-between min-w-0">
            <div>
              <h3 className="font-display font-extrabold text-2xl text-[#132238]">Starter Plan</h3>
              <p className="text-[15px] sm:text-sm text-[#101613]/65 mt-1">Ideal for getting started with daily tasks and mini games.</p>
              <div className="mt-6 pb-6 border-b border-[#132238]/8 flex flex-wrap items-baseline gap-x-2 gap-y-1">
                <span className="font-display font-extrabold text-4xl sm:text-5xl text-[#132238] tabular-nums">
                  {formatLocalAmount(starterPrice, country)}
                </span>
                <span className="text-sm text-[#101613]/60">one-time activation</span>
              </div>

              <ul className="mt-6 space-y-3.5 text-[15px] sm:text-sm text-[#101613]/80">
                {[
                  'Daily earning tasks & social campaigns',
                  `${state.settings.planRewards.starterVideosPerDay} reward videos every day`,
                  `${state.settings.planRewards.starterGamePlays} free mini game plays per day`,
                  `Up to ${state.settings.dailyLimits.unlimited ? 'Unlimited' : state.settings.dailyLimits.starter} points daily cap`,
                  'Standard scheduled batch payouts (5th, 15th, 25th)',
                  'Full access to Courses, Boosts & Digital Packs store',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-[#00A651] shrink-0 mt-1" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-8 space-y-2.5">
              <button
                type="button"
                onClick={() => startCheckout('starter', country)}
                className="w-full min-h-[48px] py-3.5 px-4 rounded-2xl bg-[#132238] hover:bg-[#1c3150] text-white font-semibold text-base sm:text-sm transition-colors"
              >
                Choose Starter — {formatLocalAmount(starterPrice, country)}
              </button>
              <button
                type="button"
                onClick={() => openVendorsForCountry(country)}
                className="w-full min-h-[44px] py-2.5 text-sm sm:text-xs font-semibold text-[#132238]/70 hover:text-[#00A651] transition-colors"
              >
                Or buy from a local vendor
              </button>
            </div>
          </div>

          {/* Pro Plan */}
          <div className="relative rounded-3xl bg-[#132238] text-white p-6 sm:p-10 shadow-xl shadow-[#132238]/20 overflow-hidden flex flex-col justify-between min-w-0">
            <div className="absolute top-0 left-0 right-0 h-1.5 afri-gradient" />
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display font-extrabold text-2xl text-white">Pro Plan</h3>
                <span className="text-xs font-semibold text-[#FFD400]">Most Popular</span>
              </div>
              <p className="text-[15px] sm:text-sm text-white/70 mt-1">Maximum daily rewards, priority settlement, and course savings.</p>
              <div className="mt-6 pb-6 border-b border-white/12 flex flex-wrap items-baseline gap-x-2 gap-y-1">
                <span className="font-display font-extrabold text-4xl sm:text-5xl text-white tabular-nums">
                  {formatLocalAmount(proPrice, country)}
                </span>
                <span className="text-sm text-white/60">one-time activation</span>
              </div>

              <ul className="mt-6 space-y-3.5 text-[15px] sm:text-sm text-white/85">
                {[
                  `${state.settings.planRewards.proRewardMultiplier}x reward points on tasks, videos & games`,
                  state.settings.planRewards.proVideosUnlimited ? 'Unlimited daily reward videos' : 'Expanded daily video quota',
                  `${state.settings.planRewards.proGamePlays} free mini game plays per day`,
                  `Up to ${state.settings.dailyLimits.unlimited ? 'Unlimited' : state.settings.dailyLimits.pro} points daily cap`,
                  'Priority batch payout processing',
                  `${state.settings.planRewards.proCourseDiscountPct}% instant discount on every course`,
                  'Access to high-reward premium partner tasks',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-[#FFD400] shrink-0 mt-1" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-8 space-y-2.5">
              <button
                type="button"
                onClick={() => startCheckout('pro', country)}
                className="w-full min-h-[48px] py-3.5 px-4 rounded-2xl bg-[#00A651] hover:bg-[#008A43] text-white font-semibold text-base sm:text-sm shadow-lg shadow-[#00A651]/25 transition-colors"
              >
                Choose Pro — {formatLocalAmount(proPrice, country)}
              </button>
              <button
                type="button"
                onClick={() => openVendorsForCountry(country)}
                className="w-full min-h-[44px] py-2.5 text-sm sm:text-xs font-semibold text-white/70 hover:text-[#FFD400] transition-colors"
              >
                Or buy Pro code via WhatsApp vendor
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Members-Only Learning Teaser */}
      <section className="bg-white border-y border-[#132238]/6 py-14 sm:py-20 lg:py-24">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-12">
            <p className="text-sm font-semibold text-[#00A651] mb-2">Members Only</p>
            <h2
              className="font-display font-extrabold text-[#132238] tracking-tight"
              style={{ fontSize: 'clamp(1.65rem, 3.5vw, 2.35rem)' }}
            >
              Learn & Earn More Inside
            </h2>
            <p className="text-[15px] sm:text-base text-[#101613]/70 mt-3 leading-relaxed">
              Practical digital skill courses, templates, and earning boosts are unlocked inside your member dashboard after registration.
            </p>
          </div>

          <div className="relative min-h-[300px] sm:min-h-[320px] flex items-center justify-center">
            <div
              className="absolute inset-0 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 blur-sm select-none pointer-events-none opacity-75 overflow-hidden"
              aria-hidden="true"
            >
              {state.courses.slice(0, 3).map((course, idx) => (
                <div
                  key={course.id}
                  className={`rounded-3xl bg-[#F7F9F5] border border-[#132238]/8 overflow-hidden ${
                    idx === 1 ? 'hidden sm:block' : idx === 2 ? 'hidden lg:block' : ''
                  }`}
                >
                  <div className={`h-32 bg-gradient-to-br ${courseThemeBg[course.theme] ?? courseThemeBg.green} p-6 flex flex-col justify-between text-white`}>
                    <span className="text-xs font-medium text-white/85">{course.level} · {course.lessonsCount} Lessons</span>
                    <div className="h-5 w-4/5 rounded-lg bg-white/30" />
                  </div>
                  <div className="p-6 space-y-3">
                    <div className="h-3.5 w-full rounded bg-[#132238]/12" />
                    <div className="h-3.5 w-5/6 rounded bg-[#132238]/10" />
                    <div className="pt-3 flex items-center justify-between border-t border-[#132238]/6">
                      <div className="h-4 w-20 rounded bg-[#132238]/12" />
                      <div className="h-7 w-16 rounded-lg bg-[#132238]/18" />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="relative z-10 w-full max-w-md px-1 sm:px-0 py-6">
              <div className="rounded-3xl bg-white/95 backdrop-blur-md border border-[#132238]/12 shadow-xl shadow-[#132238]/10 px-6 sm:px-8 py-7 sm:py-8 text-center">
                <div className="w-12 h-12 rounded-2xl bg-[#132238] text-[#FFD400] flex items-center justify-center mx-auto mb-4">
                  <BookOpen className="w-6 h-6" />
                </div>
                <h3 className="font-display font-extrabold text-xl text-[#132238]">
                  Unlock the Member Library
                </h3>
                <p className="text-[15px] sm:text-sm text-[#101613]/70 mt-2 mb-6 leading-relaxed">
                  Create your account to browse courses, view member rates in your currency, and spend earned balance inside AfriEarn.
                </p>
                <button
                  type="button"
                  onClick={() => navigate('/register')}
                  className="inline-flex items-center justify-center gap-2 w-full sm:w-auto min-h-[48px] px-7 py-3.5 rounded-2xl bg-[#00A651] hover:bg-[#008A43] text-white font-semibold text-base sm:text-sm shadow-lg shadow-[#00A651]/25 transition-colors"
                >
                  Register to View Courses
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 lg:py-24">
        <div className="max-w-xl mb-10 sm:mb-12">
          <p className="text-sm font-semibold text-[#00A651] mb-2">Across Four Markets</p>
          <h2
            className="font-display font-extrabold text-[#132238] tracking-tight"
            style={{ fontSize: 'clamp(1.65rem, 3.5vw, 2.35rem)' }}
          >
            Trusted by earners in NG, KE, GH, and ZA
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
          {TESTIMONIALS.map((t) => (
            <div
              key={t.name}
              className="rounded-3xl bg-white p-6 shadow-sm shadow-[#132238]/5 border border-[#132238]/6 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="text-xs font-semibold text-[#132238]/70">{t.city}</span>
                  <div className="flex gap-0.5">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star key={n} className="w-3.5 h-3.5 fill-[#FFD400] text-[#FFD400]" />
                    ))}
                  </div>
                </div>
                <p className="text-sm text-[#101613]/80 leading-relaxed">“{t.quote}”</p>
              </div>
              <div className="mt-6 pt-4 border-t border-[#132238]/6">
                <p className="font-display font-bold text-sm text-[#132238]">{t.name}</p>
                <p className="text-xs text-[#101613]/60">{t.role}</p>
                <p className="text-xs font-semibold text-[#00A651] mt-2 tabular-nums">{t.result}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="bg-white border-t border-[#132238]/6 py-14 sm:py-20 lg:py-24">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10 sm:mb-12">
            <p className="text-sm font-semibold text-[#00A651] mb-2">Common Questions</p>
            <h2
              className="font-display font-extrabold text-[#132238] tracking-tight"
              style={{ fontSize: 'clamp(1.65rem, 3.5vw, 2.35rem)' }}
            >
              Frequently asked questions
            </h2>
          </div>

          <div className="divide-y divide-[#132238]/10 border-y border-[#132238]/10">
            {FAQS.map((item, idx) => {
              const open = openFaq === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(open ? null : idx)}
                    aria-expanded={open}
                    className="w-full min-h-[52px] py-4 sm:py-5 flex items-center justify-between gap-4 text-left"
                  >
                    <span className="font-display font-bold text-[15px] sm:text-base text-[#132238]">{item.q}</span>
                    <ChevronDown
                      className={`w-5 h-5 text-[#00A651] shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}
                    />
                  </button>
                  {open && (
                    <p className="pb-5 text-[15px] sm:text-sm text-[#101613]/72 leading-relaxed pr-2 sm:pr-8">{item.a}</p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Bottom CTA Band */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="rounded-3xl bg-[#132238] text-white px-6 py-10 sm:px-14 sm:py-16 relative overflow-hidden">
          <div
            className="absolute right-0 top-0 bottom-0 w-1/2 opacity-20 pointer-events-none"
            style={{ background: 'radial-gradient(circle at 80% 50%, #FFD400, #00A651 55%, transparent 75%)' }}
          />
          <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-6 sm:gap-8">
            <div className="max-w-xl">
              <h2
                className="font-display font-extrabold text-white tracking-tight leading-tight"
                style={{ fontSize: 'clamp(1.6rem, 3.5vw, 2.35rem)' }}
              >
                Ready to earn, learn, and rise?
              </h2>
              <p className="text-white/75 text-[15px] sm:text-base mt-3 leading-relaxed">
                Activate your Starter or Pro plan today and join the upcoming scheduled payout batch in {info.name}.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row sm:flex-wrap gap-3 shrink-0 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => navigate('/register')}
                className="w-full sm:w-auto min-h-[48px] px-6 py-3.5 rounded-2xl bg-[#00A651] hover:bg-[#008A43] text-white font-semibold text-base sm:text-sm transition-colors text-center"
              >
                Create Free Account
              </button>
              <button
                type="button"
                onClick={() => navigate('/pay')}
                className="w-full sm:w-auto min-h-[48px] px-6 py-3.5 rounded-2xl bg-white text-[#132238] hover:bg-[#FFD400] font-semibold text-base sm:text-sm transition-colors text-center"
              >
                Go to Payment Portal
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Dark Footer */}
      <footer className="bg-[#132238] text-white pt-12 sm:pt-16 pb-10">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 sm:gap-10 pb-10 sm:pb-12 border-b border-white/10">
            <div className="space-y-4">
              <BrandLogo variant="dark" size="md" />
              <p className="text-sm text-white/65 leading-relaxed">
                Task-based earning, digital skills learning, and scheduled local currency payouts across Nigeria, Kenya, Ghana, and South Africa.
              </p>
            </div>

            <div>
              <h4 className="font-display font-bold text-sm text-white mb-4">Platform</h4>
              <ul className="space-y-1 text-sm text-white/70">
                <li><button type="button" onClick={() => navigate('/dashboard')} className="min-h-[38px] inline-flex items-center hover:text-[#00A651] transition-colors">Member Dashboard</button></li>
                <li><button type="button" onClick={() => navigate('/pay')} className="min-h-[38px] inline-flex items-center hover:text-[#00A651] transition-colors">Payment Portal</button></li>
                <li><button type="button" onClick={() => navigate('/pay/vendors')} className="min-h-[38px] inline-flex items-center hover:text-[#00A651] transition-colors">Verified Vendors</button></li>
                <li><button type="button" onClick={() => navigate('/activate')} className="min-h-[38px] inline-flex items-center hover:text-[#00A651] transition-colors">Activate Code</button></li>
              </ul>
            </div>

            <div>
              <h4 className="font-display font-bold text-sm text-white mb-4">Account</h4>
              <ul className="space-y-1 text-sm text-white/70">
                <li><button type="button" onClick={() => navigate('/login')} className="min-h-[38px] inline-flex items-center hover:text-[#00A651] transition-colors">Member Login</button></li>
                <li><button type="button" onClick={() => navigate('/register')} className="min-h-[38px] inline-flex items-center hover:text-[#00A651] transition-colors">Create Account</button></li>
                <li><button type="button" onClick={() => navigate('/pay')} className="min-h-[38px] inline-flex items-center hover:text-[#00A651] transition-colors">AfriEarn Pay</button></li>
                <li><a href="#faq" className="min-h-[38px] inline-flex items-center hover:text-[#00A651] transition-colors">Help & FAQ</a></li>
              </ul>
            </div>

            <div className="min-w-0">
              <h4 className="font-display font-bold text-sm text-white mb-4">Contact</h4>
              <ul className="space-y-1 text-sm text-white/70">
                <li><a href={`mailto:${state.settings.supportEmail}`} className="min-h-[38px] inline-flex items-center break-anywhere hover:text-[#FFD400] transition-colors">{state.settings.supportEmail}</a></li>
                <li><a href={`mailto:${state.settings.paymentsEmail}`} className="min-h-[38px] inline-flex items-center break-anywhere hover:text-[#FFD400] transition-colors">{state.settings.paymentsEmail}</a></li>
                <li><a href={`mailto:${state.settings.vendorsEmail}`} className="min-h-[38px] inline-flex items-center break-anywhere hover:text-[#FFD400] transition-colors">{state.settings.vendorsEmail}</a></li>
                <li className="text-white/50 text-xs pt-1 break-anywhere">{state.settings.domain}</li>
              </ul>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-white/55 text-center sm:text-left">
            <p>© {new Date().getFullYear()} AfriEarn. All rights reserved.</p>
            <div className="flex flex-wrap items-center justify-center gap-4">
              <span className="inline-flex items-center gap-1.5"><Wallet className="w-3.5 h-3.5 text-[#00A651]" /> Local Bank Payouts</span>
              <span className="inline-flex items-center gap-1.5"><Smartphone className="w-3.5 h-3.5 text-[#FFD400]" /> Mobile-First</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
