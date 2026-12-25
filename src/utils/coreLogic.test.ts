import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CODE_ALPHABET,
  assignRequestToNextBatch,
  calculateEarnedPoints,
  calculateVendorPackTotalNGN,
  calculateWithdrawalBreakdown,
  formatCountdownParts,
  formatMoneyFromNGN,
  generateUniqueCode,
  getEffectiveCoursePriceNGN,
  getUpcomingPayoutBatches,
  isValidCodeFormat,
  pointsToCashNGN,
  validateActivationAttempt,
} from './coreLogic';
import type { ActivationCode, AdminSettings, PayoutScheduleDay } from '../types/afriearn';

const baseSettings: AdminSettings = {
  planPrices: {
    starter: { NGN: 1000, KES: 84, GHS: 8, ZAR: 12 },
    pro: { NGN: 1500, KES: 126, GHS: 12, ZAR: 18 },
  },
  vendorWholesalePrices: {
    starter: { NGN: 800, KES: 67, GHS: 6.4, ZAR: 9.6 },
    pro: { NGN: 1200, KES: 101, GHS: 9.6, ZAR: 14.4 },
  },
  exchangeRates: { NGN: 1, KES: 0.084, GHS: 0.008, ZAR: 0.012 },
  pointsPerCashUnit: 100,
  cashPerPointsBlockNGN: 10,
  dailyLimits: { starter: 250, pro: 500, unlimited: false },
  planRewards: {
    starterVideosPerDay: 10,
    proVideosUnlimited: true,
    starterGamePlays: 5,
    proGamePlays: 20,
    proRewardMultiplier: 2,
    proCourseDiscountPct: 30,
  },
  extraGamePlayCostPoints: 25,
  minWithdrawal: { NGN: 1000, KES: 84, GHS: 8, ZAR: 12 },
  withdrawalFeePct: 2,
  gameRewards: {
    spinWheelValues: [5, 10, 15, 25, 40, 50, 75, 100],
    quizPointsPerCorrect: 12,
    memoryMatchReward: 35,
  },
  referralBonusPoints: 150,
  dailyCheckInPoints: 20,
  pauseWithdrawals: false,
  pauseEarning: false,
  pauseGames: false,
  domain: 'afriearn.live',
  supportEmail: 'support@afriearn.live',
  paymentsEmail: 'payments@afriearn.live',
  vendorsEmail: 'vendors@afriearn.live',
};

test('code alphabet excludes 0, O, 1, I and produces unique valid codes', () => {
  for (const banned of ['0', 'O', '1', 'I']) {
    assert.equal(CODE_ALPHABET.includes(banned), false);
  }
  const existing = new Set<string>();
  for (let i = 0; i < 40; i++) {
    const code = generateUniqueCode(i % 2 === 0 ? 'starter' : 'pro', existing);
    assert.equal(isValidCodeFormat(code), true);
    assert.equal(existing.has(code), false);
    existing.add(code);
  }
});

test('currency conversion formats NG, KE, GH, ZA accurately', () => {
  assert.equal(formatMoneyFromNGN(1000, 'NG', baseSettings), '₦1,000');
  assert.equal(formatMoneyFromNGN(1000, 'KE', baseSettings), 'KSh 84');
  assert.equal(formatMoneyFromNGN(1000, 'GH', baseSettings), 'GH₵8');
  assert.equal(formatMoneyFromNGN(1000, 'ZA', baseSettings), 'R12');
});

test('activation validation checks unused, used, expired, and enforces 5-attempt 1-hour lock', () => {
  const now = new Date('2026-12-24T12:00:00Z');
  const codes: ActivationCode[] = [
    {
      code: 'AFRI-PRO-ABCD23',
      plan: 'pro',
      country: 'NG',
      vendorId: 'DIRECT',
      vendorName: 'AfriEarn Direct',
      createdAt: '2026-12-20T12:00:00Z',
      expiresAt: '2027-01-20T12:00:00Z',
      status: 'Unused',
      source: 'direct',
      pricePaidNGN: 1000,
    },
    {
      code: 'AFRI-STARTER-WXYZ45',
      plan: 'starter',
      country: 'NG',
      vendorId: 'v1',
      vendorName: 'Lagos Hub',
      createdAt: '2026-12-01T12:00:00Z',
      expiresAt: '2026-12-31T12:00:00Z',
      status: 'Used',
      source: 'vendor',
      pricePaidNGN: 400,
    },
    {
      code: 'AFRI-STARTER-XLD234',
      plan: 'starter',
      country: 'KE',
      vendorId: 'DIRECT',
      vendorName: 'AfriEarn Direct',
      createdAt: '2026-10-01T12:00:00Z',
      expiresAt: '2026-11-01T12:00:00Z',
      status: 'Unused',
      source: 'direct',
      pricePaidNGN: 500,
    },
  ];

  // Valid unused code succeeds
  const validRes = validateActivationAttempt('afri-pro-abcd23', codes, { failedAttempts: 2 }, now);
  assert.equal(validRes.ok, true);
  assert.equal(validRes.updatedLockout.failedAttempts, 0);

  // Used code fails
  const usedRes = validateActivationAttempt('AFRI-STARTER-WXYZ45', codes, { failedAttempts: 0 }, now);
  assert.equal(usedRes.ok, false);
  assert.match(usedRes.error ?? '', /already been used/i);

  // Expired code fails even if status wasn't swept yet
  const expRes = validateActivationAttempt('AFRI-STARTER-XLD234', codes, { failedAttempts: 0 }, now);
  assert.equal(expRes.ok, false);
  assert.match(expRes.error ?? '', /expired/i);

  // Wrong country fails validation
  const wrongCountryRes = validateActivationAttempt('AFRI-PRO-ABCD23', codes, { failedAttempts: 0 }, now, 'KE');
  assert.equal(wrongCountryRes.ok, false);
  assert.match(wrongCountryRes.error ?? '', /Nigeria/i);

  // Matching country succeeds
  const rightCountryRes = validateActivationAttempt('AFRI-PRO-ABCD23', codes, { failedAttempts: 0 }, now, 'NG');
  assert.equal(rightCountryRes.ok, true);

  // 5 invalid tries lock for 1 hour
  let lock = { failedAttempts: 0 };
  for (let i = 0; i < 5; i++) {
    const res = validateActivationAttempt('BAD-CODE', codes, lock, now);
    assert.equal(res.ok, false);
    lock = res.updatedLockout;
  }
  assert.ok((lock as { lockedUntil?: string }).lockedUntil);

  // Even a valid code is blocked during lockout
  const blocked = validateActivationAttempt('AFRI-PRO-ABCD23', codes, lock, now);
  assert.equal(blocked.ok, false);
  assert.match(blocked.error ?? '', /locked/i);

  // After 61 minutes lockout lifts
  const later = new Date(now.getTime() + 61 * 60 * 1000);
  const unlocked = validateActivationAttempt('AFRI-PRO-ABCD23', codes, lock, later);
  assert.equal(unlocked.ok, true);
});

test('points conversion, pro multiplier, boost, and daily cap work correctly', () => {
  assert.equal(pointsToCashNGN(100, baseSettings), 10);
  assert.equal(pointsToCashNGN(250, baseSettings), 25);

  const starterEarn = calculateEarnedPoints({
    basePoints: 40,
    plan: 'starter',
    pointsEarnedToday: 230,
    hasDoubleBoost: false,
    settings: baseSettings,
  });
  assert.equal(starterEarn.awarded, 20);
  assert.equal(starterEarn.capped, true);
  assert.equal(starterEarn.remainingToday, 0);

  const proEarn = calculateEarnedPoints({
    basePoints: 40,
    plan: 'pro',
    pointsEarnedToday: 0,
    hasDoubleBoost: true,
    settings: baseSettings,
  });
  assert.equal(proEarn.effectiveMultiplier, 4);
  assert.equal(proEarn.awarded, 160);
});

test('vendor wholesale pack total and pro course discount compute cleanly', () => {
  const starterPack = calculateVendorPackTotalNGN('starter', 20, baseSettings);
  assert.equal(starterPack.totalNGN, 16000);
  assert.equal(starterPack.savingsNGN, 4000);

  const proPack = calculateVendorPackTotalNGN('pro', 10, baseSettings);
  assert.equal(proPack.totalNGN, 12000);
  assert.equal(proPack.savingsNGN, 3000);

  assert.equal(getEffectiveCoursePriceNGN(2000, 'starter', baseSettings), 2000);
  assert.equal(getEffectiveCoursePriceNGN(2000, 'pro', baseSettings), 1400);
});

test('payout schedule assigns eligible batch and rolls late requests to next batch', () => {
  const schedule: PayoutScheduleDay[] = [
    { id: 'd5', dayOfMonth: 5, label: '5th Batch', cutoffDaysBefore: 1, payoutTime: '14:00 WAT', maxUsers: 2000, note: 'Monthly early batch', enabled: true, closedEarly: false },
    { id: 'd15', dayOfMonth: 15, label: '15th Batch', cutoffDaysBefore: 1, payoutTime: '14:00 WAT', maxUsers: 2500, note: 'Mid-month batch', enabled: true, closedEarly: false },
    { id: 'd25', dayOfMonth: 25, label: '25th Batch', cutoffDaysBefore: 1, payoutTime: '14:00 WAT', maxUsers: 3000, note: 'End-of-month batch', enabled: true, closedEarly: false },
  ];

  // On Dec 25, 2026 — Dec 25 cutoff (Dec 24 23:59) has already passed, so new request rolls to Jan 5, 2027
  const now = new Date('2026-12-25T10:00:00');
  const next3 = getUpcomingPayoutBatches(schedule, now, 3);
  assert.equal(next3.length, 3);
  const assigned = assignRequestToNextBatch(schedule, now);
  assert.ok(assigned);
  assert.equal(assigned.payoutDateISO, '2027-01-05');

  const countdown = formatCountdownParts(assigned.cutoffDate, now);
  assert.equal(countdown.isPast, false);
  assert.ok(countdown.days >= 9);

  const wd = calculateWithdrawalBreakdown(2000, 2);
  assert.equal(wd.feeNGN, 40);
  assert.equal(wd.netAmountNGN, 1960);
});
