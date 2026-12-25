import type {
  ActivationCode,
  ActivationLockoutState,
  AdminSettings,
  CountryCode,
  CountryInfo,
  PayoutScheduleDay,
  PlanType,
} from '../types/afriearn';

export const COUNTRIES: Record<CountryCode, CountryInfo> = {
  NG: {
    code: 'NG',
    name: 'Nigeria',
    currency: 'NGN',
    symbol: '₦',
    flag: '🇳🇬',
    phonePrefix: '+234',
    banks: ['GTBank', 'Access Bank', 'Zenith Bank', 'Kuda Bank', 'OPay', 'PalmPay', 'UBA', 'First Bank'],
    paymentMethods: ['Instant Bank Transfer', 'Debit Card (Verve / Mastercard / Visa)', 'USSD Code'],
  },
  KE: {
    code: 'KE',
    name: 'Kenya',
    currency: 'KES',
    symbol: 'KSh ',
    flag: '🇰🇪',
    phonePrefix: '+254',
    banks: ['M-Pesa', 'Equity Bank', 'KCB Bank', 'Co-operative Bank', 'NCBA Loop', 'Absa Kenya'],
    paymentMethods: ['M-Pesa Express STK', 'Card Payment', 'Airtel Money'],
  },
  GH: {
    code: 'GH',
    name: 'Ghana',
    currency: 'GHS',
    symbol: 'GH₵',
    flag: '🇬🇭',
    phonePrefix: '+233',
    banks: ['MTN Mobile Money', 'Vodafone Cash', 'GCB Bank', 'Ecobank Ghana', 'Fidelity Bank', 'Stanbic Bank'],
    paymentMethods: ['MTN MoMo', 'Telecel Cash', 'Bank Card'],
  },
  ZA: {
    code: 'ZA',
    name: 'South Africa',
    currency: 'ZAR',
    symbol: 'R',
    flag: '🇿🇦',
    phonePrefix: '+27',
    banks: ['Capitec Bank', 'FNB', 'Standard Bank', 'TymeBank', 'Absa', 'Nedbank'],
    paymentMethods: ['Instant EFT', 'Debit / Credit Card', 'Capitec Pay'],
  },
};

export const COUNTRY_LIST: CountryInfo[] = [COUNTRIES.NG, COUNTRIES.KE, COUNTRIES.GH, COUNTRIES.ZA];

// Excludes 0, O, 1, I as required
export const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const MAX_ACTIVATION_ATTEMPTS = 5;
export const LOCKOUT_DURATION_MS = 60 * 60 * 1000; // 1 hour
export const CODE_EXPIRY_DAYS = 30;

export function getCurrencyKey(country: CountryCode): 'NGN' | 'KES' | 'GHS' | 'ZAR' {
  return COUNTRIES[country].currency;
}

export function convertFromNGN(amountNGN: number, country: CountryCode, settings: AdminSettings): number {
  const currency = getCurrencyKey(country);
  if (currency === 'NGN') return amountNGN;
  return amountNGN * settings.exchangeRates[currency];
}

export function convertToNGN(amountLocal: number, country: CountryCode, settings: AdminSettings): number {
  const currency = getCurrencyKey(country);
  if (currency === 'NGN') return amountLocal;
  const rate = settings.exchangeRates[currency];
  return rate > 0 ? amountLocal / rate : amountLocal;
}

export function formatLocalAmount(amount: number, country: CountryCode, showDecimals?: boolean): string {
  const info = COUNTRIES[country];
  const needsDecimals = showDecimals !== undefined ? showDecimals : Math.abs(amount) < 100 && !Number.isInteger(amount);
  const formatted = amount.toLocaleString('en-US', {
    minimumFractionDigits: needsDecimals ? 2 : 0,
    maximumFractionDigits: needsDecimals ? 2 : 0,
  });
  return `${info.symbol}${formatted}`;
}

export function formatMoneyFromNGN(amountNGN: number, country: CountryCode, settings: AdminSettings): string {
  const converted = convertFromNGN(amountNGN, country, settings);
  const info = COUNTRIES[country];
  const isWhole = Math.abs(converted - Math.round(converted)) < 0.01;
  const display = isWhole ? Math.round(converted) : Number(converted.toFixed(2));
  return `${info.symbol}${display.toLocaleString('en-US', {
    minimumFractionDigits: isWhole ? 0 : 2,
    maximumFractionDigits: isWhole ? 0 : 2,
  })}`;
}

export function getPlanPriceLocal(plan: 'starter' | 'pro', country: CountryCode, settings: AdminSettings): number {
  const curr = getCurrencyKey(country);
  return settings.planPrices[plan][curr];
}

export function getPlanPriceNGN(plan: 'starter' | 'pro', settings: AdminSettings): number {
  return settings.planPrices[plan].NGN;
}

export function getWholesalePriceLocal(plan: 'starter' | 'pro', country: CountryCode, settings: AdminSettings): number {
  const curr = getCurrencyKey(country);
  return settings.vendorWholesalePrices[plan][curr];
}

export function getWholesalePriceNGN(plan: 'starter' | 'pro', settings: AdminSettings): number {
  return settings.vendorWholesalePrices[plan].NGN;
}

export function getEffectiveCoursePriceNGN(basePriceNGN: number, plan: PlanType, settings: AdminSettings): number {
  if (plan === 'pro') {
    const discount = Math.max(0, Math.min(90, settings.planRewards.proCourseDiscountPct));
    return Math.round(basePriceNGN * (1 - discount / 100));
  }
  return basePriceNGN;
}

export function calculateVendorPackTotalNGN(
  plan: 'starter' | 'pro',
  quantity: number,
  settings: AdminSettings
): { unitNGN: number; retailUnitNGN: number; totalNGN: number; savingsNGN: number } {
  const unitNGN = settings.vendorWholesalePrices[plan].NGN;
  const retailUnitNGN = settings.planPrices[plan].NGN;
  const totalNGN = unitNGN * quantity;
  const savingsNGN = (retailUnitNGN - unitNGN) * quantity;
  return { unitNGN, retailUnitNGN, totalNGN, savingsNGN };
}

export function generateCodeSuffix(length = 6, rng: () => number = Math.random): string {
  let out = '';
  for (let i = 0; i < length; i++) {
    const idx = Math.floor(rng() * CODE_ALPHABET.length) % CODE_ALPHABET.length;
    out += CODE_ALPHABET[idx];
  }
  return out;
}

export function isValidCodeFormat(raw: string): boolean {
  const normalized = raw.trim().toUpperCase();
  return /^AFRI-(STARTER|PRO)-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/.test(normalized);
}

export function generateUniqueCode(
  plan: 'starter' | 'pro',
  existingCodes: Set<string> | string[],
  rng: () => number = Math.random
): string {
  const set = existingCodes instanceof Set ? existingCodes : new Set(existingCodes.map((c) => c.toUpperCase()));
  const prefix = plan === 'pro' ? 'AFRI-PRO-' : 'AFRI-STARTER-';
  for (let attempt = 0; attempt < 500; attempt++) {
    const candidate = `${prefix}${generateCodeSuffix(6, rng)}`;
    if (!set.has(candidate)) {
      return candidate;
    }
  }
  throw new Error('Could not generate a unique activation code after multiple attempts.');
}

export function isCodeExpired(code: ActivationCode, now: Date = new Date()): boolean {
  return new Date(code.expiresAt).getTime() <= now.getTime();
}

export interface ActivationValidationResult {
  ok: boolean;
  error?: string;
  codeObj?: ActivationCode;
  updatedLockout: ActivationLockoutState;
}

export function validateActivationAttempt(
  rawInput: string,
  codes: ActivationCode[],
  lockout: ActivationLockoutState,
  now: Date = new Date(),
  expectedCountry?: CountryCode
): ActivationValidationResult {
  const nowMs = now.getTime();

  // Check active lockout
  if (lockout.lockedUntil) {
    const unlockMs = new Date(lockout.lockedUntil).getTime();
    if (unlockMs > nowMs) {
      const minsLeft = Math.ceil((unlockMs - nowMs) / 60000);
      return {
        ok: false,
        error: `Too many invalid attempts. Activation is locked for ${minsLeft} minute${minsLeft === 1 ? '' : 's'}.`,
        updatedLockout: lockout,
      };
    }
  }

  // Expired lockout resets counter
  const baseAttempts =
    lockout.lockedUntil && new Date(lockout.lockedUntil).getTime() <= nowMs ? 0 : lockout.failedAttempts;

  const registerFailure = (message: string): ActivationValidationResult => {
    const nextAttempts = baseAttempts + 1;
    if (nextAttempts >= MAX_ACTIVATION_ATTEMPTS) {
      return {
        ok: false,
        error: `Invalid code. Maximum attempts reached — activation locked for 60 minutes.`,
        updatedLockout: {
          failedAttempts: nextAttempts,
          lockedUntil: new Date(nowMs + LOCKOUT_DURATION_MS).toISOString(),
        },
      };
    }
    const left = MAX_ACTIVATION_ATTEMPTS - nextAttempts;
    return {
      ok: false,
      error: `${message} (${left} attempt${left === 1 ? '' : 's'} remaining before 1-hour lock).`,
      updatedLockout: {
        failedAttempts: nextAttempts,
      },
    };
  };

  const normalized = rawInput.trim().toUpperCase();
  if (!normalized) {
    return {
      ok: false,
      error: 'Please enter your activation code.',
      updatedLockout: { failedAttempts: baseAttempts },
    };
  }

  if (!isValidCodeFormat(normalized)) {
    return registerFailure('Activation code format is invalid. Expected AFRI-STARTER-XXXXXX or AFRI-PRO-XXXXXX.');
  }

  const found = codes.find((c) => c.code.toUpperCase() === normalized);
  if (!found) {
    return registerFailure('Activation code was not found in our system.');
  }

  if (found.status === 'Used') {
    return registerFailure('This activation code has already been used.');
  }

  if (found.status === 'Cancelled') {
    return registerFailure('This activation code has been cancelled.');
  }

  if (found.status === 'Expired' || isCodeExpired(found, now)) {
    return registerFailure('This activation code has expired.');
  }

  if (expectedCountry && found.country !== expectedCountry) {
    const codeCountryName = COUNTRIES[found.country].name;
    const expectedCountryName = COUNTRIES[expectedCountry].name;
    return registerFailure(
      `This activation code is issued for ${codeCountryName} (${COUNTRIES[found.country].currency}) and cannot be redeemed on a ${expectedCountryName} account.`
    );
  }

  return {
    ok: true,
    codeObj: found,
    updatedLockout: { failedAttempts: 0 },
  };
}

export function pointsToCashNGN(points: number, settings: AdminSettings): number {
  if (settings.pointsPerCashUnit <= 0 || points <= 0) return 0;
  return (points / settings.pointsPerCashUnit) * settings.cashPerPointsBlockNGN;
}

export function calculateEarnedPoints(params: {
  basePoints: number;
  plan: PlanType;
  pointsEarnedToday: number;
  hasDoubleBoost: boolean;
  settings: AdminSettings;
}): { awarded: number; capped: boolean; remainingToday: number | null; effectiveMultiplier: number } {
  const { basePoints, plan, pointsEarnedToday, hasDoubleBoost, settings } = params;
  if (settings.pauseEarning || basePoints <= 0) {
    return { awarded: 0, capped: false, remainingToday: null, effectiveMultiplier: 1 };
  }

  const planMult = plan === 'pro' ? settings.planRewards.proRewardMultiplier : 1;
  const boostMult = hasDoubleBoost ? 2 : 1;
  const effectiveMultiplier = planMult * boostMult;
  const rawAward = Math.round(basePoints * effectiveMultiplier);

  if (settings.dailyLimits.unlimited) {
    return { awarded: rawAward, capped: false, remainingToday: null, effectiveMultiplier };
  }

  const dailyCap = plan === 'pro' ? settings.dailyLimits.pro : settings.dailyLimits.starter;
  if (dailyCap <= 0) {
    return { awarded: rawAward, capped: false, remainingToday: null, effectiveMultiplier };
  }

  const remaining = Math.max(0, dailyCap - pointsEarnedToday);
  if (remaining === 0) {
    return { awarded: 0, capped: true, remainingToday: 0, effectiveMultiplier };
  }

  const awarded = Math.min(rawAward, remaining);
  return {
    awarded,
    capped: awarded < rawAward,
    remainingToday: remaining - awarded,
    effectiveMultiplier,
  };
}

export interface ComputedPayoutBatch {
  scheduleId: string;
  batchId: string;
  label: string;
  payoutDate: Date;
  payoutDateISO: string;
  cutoffDate: Date;
  cutoffDateISO: string;
  payoutTime: string;
  note: string;
  maxUsers: number;
  closedEarly: boolean;
  isCutoffPassed: boolean;
  isEligibleForNewRequest: boolean;
  isSpecialDate: boolean;
}

function getClampedDate(year: number, monthIndex: number, dayOfMonth: number): Date {
  const lastDay = new Date(year, monthIndex + 1, 0).getDate();
  const safeDay = Math.min(dayOfMonth, lastDay);
  return new Date(year, monthIndex, safeDay, 12, 0, 0, 0);
}

function toMonthDayKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getUpcomingPayoutBatches(
  schedule: PayoutScheduleDay[],
  now: Date = new Date(),
  count = 3
): ComputedPayoutBatch[] {
  const enabledDays = schedule.filter((s) => s.enabled);
  const candidates: ComputedPayoutBatch[] = [];
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();

  for (const s of enabledDays) {
    if (s.isSpecialDate && s.specificDateISO) {
      const [y, m, d] = s.specificDateISO.split('-').map(Number);
      if (!y || !m || !d) continue;
      const payoutDate = new Date(y, m - 1, d, 12, 0, 0, 0);
      const cutoffDate = new Date(payoutDate);
      cutoffDate.setDate(cutoffDate.getDate() - Math.max(0, s.cutoffDaysBefore));
      cutoffDate.setHours(23, 59, 59, 999);
      if (payoutDate.getTime() >= now.getTime() - 24 * 3600 * 1000) {
        const key = toMonthDayKey(payoutDate);
        const isCutoffPassed = now.getTime() > cutoffDate.getTime();
        candidates.push({
          scheduleId: s.id,
          batchId: `batch-${key}`,
          label: s.label || `${payoutDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} Special`,
          payoutDate,
          payoutDateISO: key,
          cutoffDate,
          cutoffDateISO: cutoffDate.toISOString(),
          payoutTime: s.payoutTime,
          note: s.note,
          maxUsers: s.maxUsers,
          closedEarly: s.closedEarly,
          isCutoffPassed,
          isEligibleForNewRequest: !isCutoffPassed && !s.closedEarly,
          isSpecialDate: true,
        });
      }
      continue;
    }

    // Recurring monthly payout day — generate across current + next 2 months
    for (let offset = 0; offset <= 2; offset++) {
      const payoutDate = getClampedDate(currentYear, currentMonth + offset, s.dayOfMonth);
      const cutoffDate = new Date(payoutDate);
      cutoffDate.setDate(cutoffDate.getDate() - Math.max(0, s.cutoffDaysBefore));
      cutoffDate.setHours(23, 59, 59, 999);

      if (payoutDate.getTime() < now.getTime() - 12 * 3600 * 1000) continue;

      const key = toMonthDayKey(payoutDate);
      const isCutoffPassed = now.getTime() > cutoffDate.getTime();
      candidates.push({
        scheduleId: s.id,
        batchId: `batch-${key}`,
        label: s.label,
        payoutDate,
        payoutDateISO: key,
        cutoffDate,
        cutoffDateISO: cutoffDate.toISOString(),
        payoutTime: s.payoutTime,
        note: s.note,
        maxUsers: s.maxUsers,
        closedEarly: s.closedEarly,
        isCutoffPassed,
        isEligibleForNewRequest: !isCutoffPassed && !s.closedEarly,
        isSpecialDate: false,
      });
    }
  }

  candidates.sort((a, b) => a.payoutDate.getTime() - b.payoutDate.getTime());

  // Deduplicate by batchId keeping the first matching schedule rule
  const seen = new Set<string>();
  const unique: ComputedPayoutBatch[] = [];
  for (const c of candidates) {
    if (!seen.has(c.batchId)) {
      seen.add(c.batchId);
      unique.push(c);
    }
    if (unique.length >= count) break;
  }

  return unique;
}

export function assignRequestToNextBatch(
  schedule: PayoutScheduleDay[],
  now: Date = new Date()
): ComputedPayoutBatch | null {
  const upcoming = getUpcomingPayoutBatches(schedule, now, 6);
  const eligible = upcoming.find((b) => b.isEligibleForNewRequest);
  return eligible ?? upcoming[0] ?? null;
}

export function formatCountdownParts(targetDate: Date, now: Date = new Date()): {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isPast: boolean;
  label: string;
} {
  const diff = targetDate.getTime() - now.getTime();
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isPast: true, label: 'Cut-off passed' };
  }
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  const pad = (n: number) => String(n).padStart(2, '0');
  const label = days > 0 ? `${days}d ${pad(hours)}h ${pad(minutes)}m ${pad(seconds)}s` : `${pad(hours)}h ${pad(minutes)}m ${pad(seconds)}s`;
  return { days, hours, minutes, seconds, isPast: false, label };
}

export function ordinalSuffix(day: number): string {
  const j = day % 10;
  const k = day % 100;
  if (j === 1 && k !== 11) return `${day}st`;
  if (j === 2 && k !== 12) return `${day}nd`;
  if (j === 3 && k !== 13) return `${day}rd`;
  return `${day}th`;
}

export function calculateWithdrawalBreakdown(amountNGN: number, feePct: number): {
  feeNGN: number;
  netAmountNGN: number;
} {
  const safeFee = Math.max(0, Math.min(50, feePct));
  const feeNGN = Math.round((amountNGN * safeFee) / 100);
  return {
    feeNGN,
    netAmountNGN: Math.max(0, amountNGN - feeNGN),
  };
}
