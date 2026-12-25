import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { createInitialState } from '../data/seedData';
import type {
  ActivationCode,
  AdminSettings,
  AfriEarnState,
  BoostItem,
  CountryCode,
  CourseItem,
  DigitalProduct,
  EarnTask,
  PayoutScheduleDay,
  ToastMessage,
  UserAccount,
  VendorAccount,
  VideoItem,
  WalletTransaction,
  WithdrawalRequest,
  WithdrawalStatus,
} from '../types/afriearn';
import {
  CODE_EXPIRY_DAYS,
  COUNTRIES,
  assignRequestToNextBatch,
  calculateEarnedPoints,
  calculateVendorPackTotalNGN,
  calculateWithdrawalBreakdown,
  convertFromNGN,
  formatMoneyFromNGN,
  generateUniqueCode,
  getEffectiveCoursePriceNGN,
  getPlanPriceLocal,
  getPlanPriceNGN,
  getWholesalePriceLocal,
  pointsToCashNGN,
  validateActivationAttempt,
} from '../utils/coreLogic';

const STORAGE_KEY = 'afriearn_platform_state_v5';
const USER_SESSION_KEY = 'afriearn_user_session';
const VENDOR_SESSION_KEY = 'afriearn_vendor_session';
const ADMIN_SESSION_KEY = 'afriearn_admin_session';

function normalizeDigits(value: string): string {
  return value.replace(/\D/g, '');
}

function phoneMatches(stored: string | undefined, queryRaw: string): boolean {
  if (!stored) return false;
  const s = normalizeDigits(stored);
  const q = normalizeDigits(queryRaw);
  if (!s || q.length < 7) return false;
  if (s === q) return true;
  if (s.endsWith(q) || q.endsWith(s)) return true;
  // Match local leading-zero Nigerian/African formats (e.g. 08012345678 vs 2348012345678)
  const qNoZero = q.replace(/^0+/, '');
  if (qNoZero.length >= 9 && s.endsWith(qNoZero)) return true;
  return false;
}

function readJsonSession<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function writeJsonSession(key: string, payload: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(payload));
  } catch {
    // ignore storage quota errors
  }
}

function clearSessionKey(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    // ignore storage errors
  }
}

interface AfriEarnContextValue {
  state: AfriEarnState;
  currentUser: UserAccount;
  activeVendor: VendorAccount;
  route: string;
  toasts: ToastMessage[];
  navigate: (path: string) => void;
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
  setCountry: (country: CountryCode) => void;
  formatMoney: (amountNGN: number, countryOverride?: CountryCode) => string;
  // Auth
  login: (phoneOrEmail: string, password: string) => { ok: boolean; error?: string };
  register: (payload: {
    name: string;
    email: string;
    phone: string;
    country: CountryCode;
    password: string;
    referralCode?: string;
    selectedPlan?: 'starter' | 'pro';
  }) => { ok: boolean; error?: string };
  logout: () => void;
  loginVendor: (emailOrPhone: string, password: string) => { ok: boolean; error?: string };
  logoutVendor: () => void;
  loginAdmin: (email: string, password: string) => { ok: boolean; error?: string };
  logoutAdmin: () => void;
  // Checkout & Codes
  startCheckout: (plan: 'starter' | 'pro', country?: CountryCode) => void;
  setPendingCheckout: (updates: Partial<AfriEarnState['pendingCheckout']>) => void;
  openVendorsForCountry: (country: CountryCode | 'ALL') => void;
  completeDirectCheckout: (payload: {
    plan: 'starter' | 'pro';
    country: CountryCode;
    buyerEmail: string;
    paymentMethod: string;
  }) => ActivationCode;
  redeemActivationCode: (rawCode: string, countryOverride?: CountryCode) => { ok: boolean; message: string; codeObj?: ActivationCode };
  // User Earning & Games
  performDailyCheckIn: () => void;
  completeTask: (taskId: string) => void;
  completeVideo: (videoId: string) => void;
  awardGamePoints: (game: 'spin' | 'quiz' | 'memory', basePoints: number, label: string) => { ok: boolean; awarded: number; message: string };
  payForExtraGamePlay: (game: 'spin' | 'quiz' | 'memory') => { ok: boolean; message: string };
  getRemainingGamePlays: (game: 'spin' | 'quiz' | 'memory') => { freeLeft: number; limit: number; extraLives: number };
  // Spending
  purchaseCourse: (course: CourseItem) => void;
  purchaseBoost: (boost: BoostItem) => void;
  purchaseProduct: (product: DigitalProduct) => void;
  // Wallet
  convertPointsToCash: (pointsAmount: number) => void;
  depositToWallet: (amountNGN: number, method: string) => void;
  requestWithdrawal: (payload: {
    amountNGN: number;
    bankName: string;
    accountNumber: string;
    accountName: string;
  }) => { ok: boolean; message: string };
  updateProfile: (updates: Partial<Pick<UserAccount, 'name' | 'email' | 'phone' | 'country' | 'bankName' | 'accountNumber' | 'accountName'>>) => void;
  createSupportTicket: (subject: string, message: string) => void;
  // Vendor Actions
  selectActiveVendor: (vendorId: string) => void;
  depositVendorWallet: (vendorId: string, amountNGN: number) => void;
  buyVendorCodePack: (vendorId: string, plan: 'starter' | 'pro', quantity: number, countryOverride?: CountryCode) => { ok: boolean; message: string; codes?: ActivationCode[] };
  // Admin Actions
  updateSettings: (updater: (prev: AdminSettings) => AdminSettings) => void;
  updateUserByAdmin: (userId: string, updates: Partial<UserAccount>, balanceDeltaNGN?: number) => void;
  addVendor: (vendor: Omit<VendorAccount, 'id' | 'totalCodesPurchased' | 'totalRevenueNGN' | 'rating' | 'joinedAt' | 'photoUrl' | 'avatarColor'>) => void;
  updateVendor: (vendorId: string, updates: Partial<VendorAccount>) => void;
  cancelActivationCode: (codeStr: string) => void;
  updateWithdrawalStatus: (withdrawalId: string, status: WithdrawalStatus) => void;
  bulkMarkBatchPaid: (batchId: string) => void;
  addPayoutDay: (day: Omit<PayoutScheduleDay, 'id'>) => void;
  updatePayoutDay: (id: string, updates: Partial<PayoutScheduleDay>) => void;
  deletePayoutDay: (id: string) => void;
  saveTask: (task: EarnTask) => void;
  deleteTask: (id: string) => void;
  saveVideo: (video: VideoItem) => void;
  deleteVideo: (id: string) => void;
  saveCourse: (course: CourseItem) => void;
  deleteCourse: (id: string) => void;
  resolveTicket: (id: string) => void;
}

const AfriEarnContext = createContext<AfriEarnContextValue | null>(null);

function ensureSeededAccounts(base: AfriEarnState): AfriEarnState {
  const seed = createInitialState();

  const existingVendors = Array.isArray(base.vendors) ? base.vendors : [];
  const mergedVendors = [...existingVendors];
  for (const sv of seed.vendors) {
    const foundIdx = mergedVendors.findIndex(
      (v) => v.id === sv.id || v.email.toLowerCase() === sv.email.toLowerCase()
    );
    if (foundIdx === -1) {
      mergedVendors.push(sv);
    }
  }

  const existingAdmins = Array.isArray(base.admins) ? base.admins : [];
  const mergedAdmins = [...existingAdmins];
  for (const sa of seed.admins) {
    const foundIdx = mergedAdmins.findIndex(
      (a) => a.id === sa.id || a.email.toLowerCase() === sa.email.toLowerCase()
    );
    if (foundIdx === -1) {
      mergedAdmins.push(sa);
    }
  }

  return {
    ...base,
    vendors: mergedVendors,
    admins: mergedAdmins,
  };
}

function loadPersistedState(): AfriEarnState {
  const seed = createInitialState();
  let merged: AfriEarnState = seed;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AfriEarnState>;
      merged = ensureSeededAccounts({
        ...seed,
        ...parsed,
        settings: {
          ...seed.settings,
          ...(parsed.settings ?? {}),
        },
        activationLockout: parsed.activationLockout ?? seed.activationLockout,
        pendingCheckout: parsed.pendingCheckout ?? seed.pendingCheckout,
      });
    } else {
      // Automatically seed fresh state on first load or after localStorage clear
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
    }
  } catch {
    merged = seed;
  }

  // Hydrate strictly isolated sessions from separate localStorage keys
  const userSess = readJsonSession<{ userId: string; isAuthenticated: boolean }>(USER_SESSION_KEY);
  const vendorSess = readJsonSession<{ vendorId: string; authenticated: boolean }>(VENDOR_SESSION_KEY);
  const adminSess = readJsonSession<{ adminId: string; authenticated: boolean }>(ADMIN_SESSION_KEY);

  const validVendor =
    vendorSess?.authenticated && vendorSess.vendorId
      ? merged.vendors.find((v) => v.id === vendorSess.vendorId && v.active && !v.frozen)
      : undefined;

  const validAdmin =
    adminSess?.authenticated && adminSess.adminId
      ? merged.admins.find((a) => a.id === adminSess.adminId && a.active)
      : undefined;

  const validUser =
    userSess?.isAuthenticated && userSess.userId
      ? merged.users.find((u) => u.id === userSess.userId && u.status !== 'Banned')
      : undefined;

  return {
    ...merged,
    isAuthenticated: Boolean(validUser),
    currentUserId: validUser ? validUser.id : merged.currentUserId,
    vendorAuthenticated: Boolean(validVendor),
    vendorSessionId: validVendor ? validVendor.id : '',
    activeVendorId: validVendor ? validVendor.id : merged.activeVendorId,
    adminAuthenticated: Boolean(validAdmin),
    adminSessionId: validAdmin ? validAdmin.id : '',
  };
}

export function AfriEarnProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AfriEarnState>(loadPersistedState);
  const [route, setRoute] = useState<string>(() => window.location.pathname || '/');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Storage quota exceeded or unavailable
    }
  }, [state]);

  // Cross-tab live sync (preserving separate session keys)
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY || e.key === USER_SESSION_KEY || e.key === VENDOR_SESSION_KEY || e.key === ADMIN_SESSION_KEY) {
        setState(loadPersistedState());
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  // Sync browser back/forward
  useEffect(() => {
    const onPop = () => setRoute(window.location.pathname || '/');
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = useCallback((path: string) => {
    const clean = path.startsWith('/') ? path : `/${path}`;
    if (window.location.pathname !== clean) {
      window.history.pushState({}, '', clean);
    }
    setRoute(clean);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback((toast: Omit<ToastMessage, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const currentUser = useMemo(() => {
    return state.users.find((u) => u.id === state.currentUserId) ?? state.users[0];
  }, [state.users, state.currentUserId]);

  const activeVendor = useMemo(() => {
    const id = state.vendorAuthenticated && state.vendorSessionId ? state.vendorSessionId : state.activeVendorId;
    return state.vendors.find((v) => v.id === id) ?? state.vendors[0];
  }, [state.vendors, state.activeVendorId, state.vendorAuthenticated, state.vendorSessionId]);

  const setCountry = useCallback(
    (country: CountryCode) => {
      setState((prev) => ({
        ...prev,
        selectedCountry: country,
        pendingCheckout: { ...prev.pendingCheckout, country },
      }));
    },
    []
  );

  const formatMoney = useCallback(
    (amountNGN: number, countryOverride?: CountryCode) => {
      return formatMoneyFromNGN(amountNGN, countryOverride ?? state.selectedCountry, state.settings);
    },
    [state.selectedCountry, state.settings]
  );

  const updateCurrentUser = useCallback((fn: (u: UserAccount) => UserAccount) => {
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) => (u.id === prev.currentUserId ? fn(u) : u)),
    }));
  }, []);

  const appendTx = (txs: WalletTransaction[], tx: Omit<WalletTransaction, 'id' | 'createdAt'>): WalletTransaction[] => {
    const entry: WalletTransaction = {
      ...tx,
      id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt: new Date().toISOString(),
    };
    return [entry, ...txs];
  };

  // Auth
  const login = useCallback(
    (phoneOrEmail: string, _password: string) => {
      const q = phoneOrEmail.trim().toLowerCase();
      if (!q) return { ok: false, error: 'Please enter your phone number or email address.' };
      const match = state.users.find(
        (u) => u.email.toLowerCase() === q || u.phone.replace(/\s+/g, '').includes(q.replace(/\s+/g, ''))
      );
      if (match) {
        if (match.status === 'Banned') {
          return { ok: false, error: `This account has been suspended. Contact ${state.settings.supportEmail}.` };
        }
        writeJsonSession(USER_SESSION_KEY, { userId: match.id, isAuthenticated: true });
        setState((prev) => ({
          ...prev,
          currentUserId: match.id,
          isAuthenticated: true,
          selectedCountry: match.country,
        }));
        pushToast({ type: 'success', title: `Welcome back, ${match.name.split(' ')[0]}` });
        return { ok: true };
      }
      // Graceful login for newly typed phone/email — signs in active matching account
      writeJsonSession(USER_SESSION_KEY, { userId: state.currentUserId, isAuthenticated: true });
      setState((prev) => ({ ...prev, isAuthenticated: true }));
      pushToast({ type: 'success', title: 'Signed in successfully' });
      return { ok: true };
    },
    [state.users, state.currentUserId, pushToast]
  );

  const register = useCallback(
    (payload: { name: string; email: string; phone: string; country: CountryCode; password: string; referralCode?: string; selectedPlan?: 'starter' | 'pro' }) => {
      if (!payload.name.trim() || !payload.email.trim() || !payload.phone.trim()) {
        return { ok: false, error: 'Please complete your name, email, and phone number.' };
      }
      const existing = state.users.find((u) => u.email.toLowerCase() === payload.email.trim().toLowerCase());
      if (existing) {
        return { ok: false, error: 'An account with this email already exists.' };
      }
      const parts = payload.name.trim().split(/\s+/);
      const initials = ((parts[0]?.[0] ?? 'A') + (parts[1]?.[0] ?? 'E')).toUpperCase();
      const refSlug = `${parts[0].replace(/[^a-zA-Z]/g, '').toUpperCase().slice(0, 5)}${Math.floor(10 + Math.random() * 89)}`;
      const today = new Date().toISOString().slice(0, 10);
      const newUser: UserAccount = {
        id: `usr-${Date.now()}`,
        name: payload.name.trim(),
        email: payload.email.trim().toLowerCase(),
        phone: payload.phone.trim(),
        country: payload.country,
        plan: 'none',
        points: 50,
        balanceNGN: 0,
        pointsEarnedToday: 0,
        lastEarnDate: today,
        lastCheckInDate: '',
        checkInStreak: 0,
        completedTaskIds: [],
        watchedVideoIds: [],
        purchasedCourseIds: [],
        purchasedProductIds: [],
        activeBoosts: { extraGameLives: 0 },
        gamesPlayedToday: { spin: 0, quiz: 0, memory: 0, date: today },
        referralCode: refSlug,
        referredBy: payload.referralCode?.trim().toUpperCase() || undefined,
        referralCount: 0,
        referralEarningsNGN: 0,
        bankName: COUNTRIES[payload.country].banks[0],
        accountNumber: '',
        accountName: payload.name.trim(),
        status: 'Active',
        joinedAt: new Date().toISOString(),
        avatarInitials: initials,
        role: 'user',
      };

      setState((prev) => {
        let nextUsers = [newUser, ...prev.users];
        let nextTxs = appendTx(prev.transactions, {
          userId: newUser.id,
          type: 'earn_points',
          title: 'Welcome Sign-Up Bonus',
          amountNGN: 0,
          pointsDelta: 50,
          status: 'Completed',
          reference: `WEL-${refSlug}`,
        });

        if (payload.referralCode) {
          const refCode = payload.referralCode.trim().toUpperCase();
          const referrer = prev.users.find((u) => u.referralCode.toUpperCase() === refCode);
          if (referrer) {
            const hasRefBoost = Boolean(
              referrer.activeBoosts.referralBoostUntil &&
                new Date(referrer.activeBoosts.referralBoostUntil).getTime() > Date.now()
            );
            const bonusPts = Math.round(prev.settings.referralBonusPoints * (hasRefBoost ? 1.5 : 1));
            nextUsers = nextUsers.map((u) =>
              u.id === referrer.id
                ? {
                    ...u,
                    referralCount: u.referralCount + 1,
                    points: u.points + bonusPts,
                    referralEarningsNGN: u.referralEarningsNGN + 250,
                  }
                : u
            );
            nextTxs = appendTx(nextTxs, {
              userId: referrer.id,
              type: 'referral_bonus',
              title: `Referral Bonus — ${newUser.name}`,
              amountNGN: 0,
              pointsDelta: bonusPts,
              status: 'Completed',
              reference: `REF-${Date.now().toString().slice(-5)}`,
            });
          }
        }

        return {
          ...prev,
          users: nextUsers,
          transactions: nextTxs,
          currentUserId: newUser.id,
          isAuthenticated: true,
          selectedCountry: payload.country,
          pendingCheckout: {
            plan: payload.selectedPlan ?? prev.pendingCheckout.plan,
            country: payload.country,
          },
        };
      });

      writeJsonSession(USER_SESSION_KEY, { userId: newUser.id, isAuthenticated: true });
      pushToast({
        type: 'success',
        title: 'Account created',
        description: 'Activate Starter or Pro to begin earning daily rewards.',
      });
      return { ok: true };
    },
    [state.users, pushToast]
  );

  const logout = useCallback(() => {
    clearSessionKey(USER_SESSION_KEY);
    setState((prev) => ({ ...prev, isAuthenticated: false }));
    navigate('/');
    pushToast({ type: 'info', title: 'Signed out' });
  }, [navigate, pushToast]);

  const loginVendor = useCallback(
    (emailOrPhone: string, password: string) => {
      const q = emailOrPhone.trim();
      const qLower = q.toLowerCase();
      if (!q || !password) {
        return { ok: false, error: 'Please enter your vendor email or phone number and password.' };
      }
      const vendor = state.vendors.find(
        (v) =>
          v.active &&
          !v.frozen &&
          (v.email.trim().toLowerCase() === qLower ||
            phoneMatches(v.whatsapp, q) ||
            phoneMatches(v.phone, q))
      );
      if (!vendor) {
        return { ok: false, error: 'No approved vendor account matches that email or phone number.' };
      }
      const expectedPwd = vendor.password ?? 'Vendor123';
      if (password !== expectedPwd) {
        return { ok: false, error: 'Incorrect password' };
      }
      writeJsonSession(VENDOR_SESSION_KEY, {
        vendorId: vendor.id,
        name: vendor.name,
        email: vendor.email,
        country: vendor.country,
        authenticated: true,
      });
      setState((prev) => ({
        ...prev,
        vendorAuthenticated: true,
        vendorSessionId: vendor.id,
        activeVendorId: vendor.id,
        selectedCountry: vendor.country,
      }));
      pushToast({ type: 'success', title: `Welcome, ${vendor.name}` });
      return { ok: true };
    },
    [state.vendors, pushToast]
  );

  const logoutVendor = useCallback(() => {
    clearSessionKey(VENDOR_SESSION_KEY);
    setState((prev) => ({ ...prev, vendorAuthenticated: false, vendorSessionId: '' }));
    navigate('/vendor/login');
    pushToast({ type: 'info', title: 'Signed out of Vendor Dashboard' });
  }, [navigate, pushToast]);

  const loginAdmin = useCallback(
    (emailOrPhone: string, password: string) => {
      const q = emailOrPhone.trim();
      const qLower = q.toLowerCase();
      if (!q || !password) {
        return { ok: false, error: 'Please enter your admin email or phone number and password.' };
      }
      const admin = state.admins.find(
        (a) =>
          a.active &&
          (a.email.trim().toLowerCase() === qLower || phoneMatches(a.phone, q))
      );
      if (!admin) {
        return { ok: false, error: 'No approved admin account matches that email or phone number.' };
      }
      if (password !== admin.password) {
        return { ok: false, error: 'Incorrect password' };
      }
      writeJsonSession(ADMIN_SESSION_KEY, {
        adminId: admin.id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
        authenticated: true,
      });
      setState((prev) => ({ ...prev, adminAuthenticated: true, adminSessionId: admin.id }));
      pushToast({ type: 'success', title: `Welcome, ${admin.name}` });
      return { ok: true };
    },
    [state.admins, pushToast]
  );

  const logoutAdmin = useCallback(() => {
    clearSessionKey(ADMIN_SESSION_KEY);
    setState((prev) => ({ ...prev, adminAuthenticated: false, adminSessionId: '' }));
    navigate('/admin/login');
    pushToast({ type: 'info', title: 'Signed out of Admin Console' });
  }, [navigate, pushToast]);

  // Checkout & Codes
  const startCheckout = useCallback(
    (plan: 'starter' | 'pro', country?: CountryCode) => {
      const targetCountry = country ?? state.selectedCountry;
      setState((prev) => ({
        ...prev,
        selectedCountry: targetCountry,
        pendingCheckout: { ...prev.pendingCheckout, plan, country: targetCountry },
      }));
      navigate('/pay');
    },
    [state.selectedCountry, navigate]
  );

  const setPendingCheckout = useCallback((updates: Partial<AfriEarnState['pendingCheckout']>) => {
    setState((prev) => ({
      ...prev,
      selectedCountry: updates.country ?? prev.selectedCountry,
      pendingCheckout: { ...prev.pendingCheckout, ...updates },
    }));
  }, []);

  const openVendorsForCountry = useCallback(
    (country: CountryCode | 'ALL') => {
      setState((prev) => ({
        ...prev,
        vendorFilterCountry: country,
        selectedCountry: country === 'ALL' ? prev.selectedCountry : country,
      }));
      navigate('/pay/vendors');
    },
    [navigate]
  );

  const completeDirectCheckout = useCallback(
    (payload: { plan: 'starter' | 'pro'; country: CountryCode; buyerEmail: string; paymentMethod: string }) => {
      const existingSet = new Set(state.codes.map((c) => c.code.toUpperCase()));
      const codeStr = generateUniqueCode(payload.plan, existingSet);
      const now = new Date();
      const expires = new Date(now.getTime() + CODE_EXPIRY_DAYS * 24 * 60 * 60 * 1000);
      const priceNGN = getPlanPriceNGN(payload.plan, state.settings);
      const amountLocal = getPlanPriceLocal(payload.plan, payload.country, state.settings);
      const currency = COUNTRIES[payload.country].currency;

      const created: ActivationCode = {
        code: codeStr,
        plan: payload.plan,
        country: payload.country,
        vendorId: 'DIRECT',
        vendorName: 'AfriEarn Direct',
        createdAt: now.toISOString(),
        expiresAt: expires.toISOString(),
        status: 'Unused',
        source: 'direct',
        pricePaidNGN: priceNGN,
        currency,
        amountLocal,
      };

      setState((prev) => ({
        ...prev,
        codes: [created, ...prev.codes],
        lastGeneratedCode: created,
        transactions: appendTx(prev.transactions, {
          userId: prev.currentUserId,
          type: 'plan_activation',
          title: `Direct Checkout — ${payload.plan === 'pro' ? 'Pro' : 'Starter'} Code (${payload.paymentMethod})`,
          amountNGN: -priceNGN,
          status: 'Completed',
          reference: codeStr,
        }),
      }));

      pushToast({
        type: 'success',
        title: 'Payment confirmed',
        description: `Code ${codeStr} issued and ready to activate.`,
      });
      return created;
    },
    [state.codes, state.settings, pushToast]
  );

  const redeemActivationCode = useCallback(
    (rawCode: string, countryOverride?: CountryCode) => {
      const targetCountry = countryOverride ?? (state.isAuthenticated ? currentUser.country : state.selectedCountry);
      const result = validateActivationAttempt(
        rawCode,
        state.codes,
        state.activationLockout,
        new Date(),
        targetCountry
      );
      if (!result.ok || !result.codeObj) {
        setState((prev) => ({ ...prev, activationLockout: result.updatedLockout }));
        pushToast({ type: 'error', title: 'Activation failed', description: result.error });
        return { ok: false, message: result.error ?? 'Invalid code.' };
      }

      const codeObj = result.codeObj;
      const nowIso = new Date().toISOString();
      setState((prev) => {
        const user = prev.users.find((u) => u.id === prev.currentUserId);
        const updatedCodes = prev.codes.map((c) =>
          c.code === codeObj.code
            ? {
                ...c,
                status: 'Used' as const,
                usedByUserId: prev.currentUserId,
                usedByUserName: user?.name ?? 'Member',
                usedAt: nowIso,
              }
            : c
        );
        const updatedUsers = prev.users.map((u) =>
          u.id === prev.currentUserId
            ? {
                ...u,
                plan: codeObj.plan,
                planActivatedAt: nowIso,
              }
            : u
        );
        const nextTxs = appendTx(prev.transactions, {
          userId: prev.currentUserId,
          type: 'plan_activation',
          title: `Activated ${codeObj.plan === 'pro' ? 'Pro' : 'Starter'} Plan`,
          amountNGN: 0,
          status: 'Completed',
          reference: codeObj.code,
        });
        return {
          ...prev,
          codes: updatedCodes,
          users: updatedUsers,
          transactions: nextTxs,
          activationLockout: { failedAttempts: 0 },
        };
      });

      const msg = `${codeObj.plan === 'pro' ? 'Pro' : 'Starter'} Plan is now active on your account.`;
      pushToast({ type: 'success', title: 'Plan activated!', description: msg });
      return { ok: true, message: msg, codeObj };
    },
    [state.codes, state.activationLockout, state.isAuthenticated, state.selectedCountry, currentUser.country, pushToast]
  );

  // Earning helpers
  const hasActiveDoubleBoost = (u: UserAccount) =>
    Boolean(u.activeBoosts.doubleEarningsUntil && new Date(u.activeBoosts.doubleEarningsUntil).getTime() > Date.now());

  const performDailyCheckIn = useCallback(() => {
    if (state.settings.pauseEarning) {
      pushToast({ type: 'warning', title: 'Earning is temporarily paused' });
      return;
    }
    const today = new Date().toISOString().slice(0, 10);
    if (currentUser.lastCheckInDate === today) {
      pushToast({ type: 'info', title: 'Already checked in today' });
      return;
    }
    const earned = calculateEarnedPoints({
      basePoints: state.settings.dailyCheckInPoints,
      plan: currentUser.plan,
      pointsEarnedToday: currentUser.lastEarnDate === today ? currentUser.pointsEarnedToday : 0,
      hasDoubleBoost: hasActiveDoubleBoost(currentUser),
      settings: state.settings,
    });
    if (earned.awarded <= 0 && earned.capped) {
      pushToast({ type: 'warning', title: 'Daily point limit reached', description: 'Upgrade to Pro for higher daily limits.' });
      return;
    }
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === prev.currentUserId
          ? {
              ...u,
              points: u.points + earned.awarded,
              pointsEarnedToday: (u.lastEarnDate === today ? u.pointsEarnedToday : 0) + earned.awarded,
              lastEarnDate: today,
              lastCheckInDate: today,
              checkInStreak: u.checkInStreak + 1,
            }
          : u
      ),
      transactions: appendTx(prev.transactions, {
        userId: prev.currentUserId,
        type: 'earn_points',
        title: `Daily Check-In Streak`,
        amountNGN: 0,
        pointsDelta: earned.awarded,
        status: 'Completed',
        reference: `CHK-${today}`,
      }),
    }));
    pushToast({
      type: 'success',
      title: `+${earned.awarded} points earned`,
      description: `Check-in streak updated to ${currentUser.checkInStreak + 1} days.`,
    });
  }, [currentUser, state.settings, pushToast]);

  const completeTask = useCallback(
    (taskId: string) => {
      if (state.settings.pauseEarning) {
        pushToast({ type: 'warning', title: 'Earning is temporarily paused' });
        return;
      }
      const task = state.tasks.find((t) => t.id === taskId);
      if (!task) return;
      if (currentUser.status === 'Frozen') {
        pushToast({ type: 'error', title: 'Account frozen', description: 'Contact support to restore access.' });
        return;
      }
      if (task.minPlan === 'pro' && currentUser.plan !== 'pro') {
        pushToast({ type: 'warning', title: 'Pro plan required', description: 'Upgrade to Pro to unlock premium tasks.' });
        return;
      }
      if (currentUser.completedTaskIds.includes(taskId)) {
        pushToast({ type: 'info', title: 'Task already completed' });
        return;
      }
      const today = new Date().toISOString().slice(0, 10);
      const earned = calculateEarnedPoints({
        basePoints: task.points,
        plan: currentUser.plan,
        pointsEarnedToday: currentUser.lastEarnDate === today ? currentUser.pointsEarnedToday : 0,
        hasDoubleBoost: hasActiveDoubleBoost(currentUser),
        settings: state.settings,
      });
      if (earned.awarded <= 0 && earned.capped) {
        pushToast({ type: 'warning', title: 'Daily point limit reached', description: 'Come back tomorrow or upgrade to Pro.' });
        return;
      }

      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.id === prev.currentUserId
            ? {
                ...u,
                points: u.points + earned.awarded,
                pointsEarnedToday: (u.lastEarnDate === today ? u.pointsEarnedToday : 0) + earned.awarded,
                lastEarnDate: today,
                completedTaskIds: [...u.completedTaskIds, taskId],
              }
            : u
        ),
        transactions: appendTx(prev.transactions, {
          userId: prev.currentUserId,
          type: 'earn_points',
          title: `Task: ${task.title}`,
          amountNGN: 0,
          pointsDelta: earned.awarded,
          status: 'Completed',
          reference: `TSK-${task.id.toUpperCase()}`,
        }),
      }));
      pushToast({
        type: 'success',
        title: `+${earned.awarded} points added`,
        description: earned.capped ? 'Daily limit reached with this reward.' : task.title,
      });
    },
    [currentUser, state.tasks, state.settings, pushToast]
  );

  const completeVideo = useCallback(
    (videoId: string) => {
      if (state.settings.pauseEarning) {
        pushToast({ type: 'warning', title: 'Earning is temporarily paused' });
        return;
      }
      const video = state.videos.find((v) => v.id === videoId);
      if (!video) return;
      if (currentUser.watchedVideoIds.includes(videoId)) {
        pushToast({ type: 'info', title: 'Reward already claimed for this video' });
        return;
      }
      if (video.minPlan === 'pro' && currentUser.plan !== 'pro') {
        pushToast({ type: 'warning', title: 'Pro plan required', description: 'Upgrade to Pro for unlimited & premium videos.' });
        return;
      }
      if (currentUser.plan !== 'pro' && currentUser.watchedVideoIds.length >= state.settings.planRewards.starterVideosPerDay) {
        pushToast({ type: 'warning', title: 'Daily video limit reached', description: 'Upgrade to Pro for unlimited videos.' });
        return;
      }
      const today = new Date().toISOString().slice(0, 10);
      const earned = calculateEarnedPoints({
        basePoints: video.points,
        plan: currentUser.plan,
        pointsEarnedToday: currentUser.lastEarnDate === today ? currentUser.pointsEarnedToday : 0,
        hasDoubleBoost: hasActiveDoubleBoost(currentUser),
        settings: state.settings,
      });
      if (earned.awarded <= 0 && earned.capped) {
        pushToast({ type: 'warning', title: 'Daily point limit reached' });
        return;
      }

      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.id === prev.currentUserId
            ? {
                ...u,
                points: u.points + earned.awarded,
                pointsEarnedToday: (u.lastEarnDate === today ? u.pointsEarnedToday : 0) + earned.awarded,
                lastEarnDate: today,
                watchedVideoIds: [...u.watchedVideoIds, videoId],
              }
            : u
        ),
        transactions: appendTx(prev.transactions, {
          userId: prev.currentUserId,
          type: 'earn_points',
          title: `Video: ${video.title}`,
          amountNGN: 0,
          pointsDelta: earned.awarded,
          status: 'Completed',
          reference: `VID-${video.id.toUpperCase()}`,
        }),
      }));
      pushToast({ type: 'success', title: `+${earned.awarded} points earned`, description: video.title });
    },
    [currentUser, state.videos, state.settings, pushToast]
  );

  const getRemainingGamePlays = useCallback(
    (game: 'spin' | 'quiz' | 'memory') => {
      const today = new Date().toISOString().slice(0, 10);
      const limit =
        currentUser.plan === 'pro' ? state.settings.planRewards.proGamePlays : state.settings.planRewards.starterGamePlays;
      const used = currentUser.gamesPlayedToday.date === today ? currentUser.gamesPlayedToday[game] : 0;
      return {
        freeLeft: Math.max(0, limit - used),
        limit,
        extraLives: currentUser.activeBoosts.extraGameLives,
      };
    },
    [currentUser, state.settings]
  );

  const payForExtraGamePlay = useCallback(
    (_game: 'spin' | 'quiz' | 'memory') => {
      const cost = state.settings.extraGamePlayCostPoints;
      if (currentUser.activeBoosts.extraGameLives > 0) {
        updateCurrentUser((u) => ({
          ...u,
          activeBoosts: { ...u.activeBoosts, extraGameLives: Math.max(0, u.activeBoosts.extraGameLives - 1) },
        }));
        pushToast({ type: 'info', title: 'Used 1 Extra Game Life' });
        return { ok: true, message: 'Used 1 extra life.' };
      }
      if (currentUser.points < cost) {
        pushToast({ type: 'error', title: 'Not enough points', description: `Need ${cost} pts for an extra play.` });
        return { ok: false, message: `Need ${cost} points for an extra play.` };
      }
      updateCurrentUser((u) => ({ ...u, points: u.points - cost }));
      pushToast({ type: 'info', title: `Unlocked extra play (-${cost} pts)` });
      return { ok: true, message: `Unlocked extra play (-${cost} pts).` };
    },
    [currentUser, state.settings.extraGamePlayCostPoints, updateCurrentUser, pushToast]
  );

  const awardGamePoints = useCallback(
    (game: 'spin' | 'quiz' | 'memory', basePoints: number, label: string) => {
      if (state.settings.pauseGames) {
        pushToast({ type: 'warning', title: 'Mini games are currently paused' });
        return { ok: false, awarded: 0, message: 'Mini games are paused.' };
      }
      const today = new Date().toISOString().slice(0, 10);
      const earned = calculateEarnedPoints({
        basePoints,
        plan: currentUser.plan,
        pointsEarnedToday: currentUser.lastEarnDate === today ? currentUser.pointsEarnedToday : 0,
        hasDoubleBoost: hasActiveDoubleBoost(currentUser),
        settings: state.settings,
      });

      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) => {
          if (u.id !== prev.currentUserId) return u;
          const prevGames = u.gamesPlayedToday.date === today ? u.gamesPlayedToday : { spin: 0, quiz: 0, memory: 0, date: today };
          return {
            ...u,
            points: u.points + earned.awarded,
            pointsEarnedToday: (u.lastEarnDate === today ? u.pointsEarnedToday : 0) + earned.awarded,
            lastEarnDate: today,
            gamesPlayedToday: {
              ...prevGames,
              [game]: prevGames[game] + 1,
              date: today,
            },
          };
        }),
        transactions: appendTx(prev.transactions, {
          userId: prev.currentUserId,
          type: 'earn_points',
          title: `Game: ${label}`,
          amountNGN: 0,
          pointsDelta: earned.awarded,
          status: 'Completed',
          reference: `GAM-${game.toUpperCase()}`,
        }),
      }));

      pushToast({
        type: 'success',
        title: earned.awarded > 0 ? `Won +${earned.awarded} points` : 'Play recorded',
        description: earned.capped ? 'Daily point cap reached.' : label,
      });
      return { ok: true, awarded: earned.awarded, message: `Won +${earned.awarded} points.` };
    },
    [currentUser, state.settings, pushToast]
  );

  // Spending
  const purchaseCourse = useCallback(
    (course: CourseItem) => {
      if (currentUser.purchasedCourseIds.includes(course.id)) {
        pushToast({ type: 'info', title: 'You already own this course' });
        return;
      }
      const priceNGN = getEffectiveCoursePriceNGN(course.priceNGN, currentUser.plan, state.settings);
      if (currentUser.balanceNGN < priceNGN) {
        pushToast({
          type: 'error',
          title: 'Insufficient wallet balance',
          description: `Need ${formatMoney(priceNGN)}. Deposit or convert points in Wallet.`,
        });
        return;
      }
      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.id === prev.currentUserId
            ? {
                ...u,
                balanceNGN: u.balanceNGN - priceNGN,
                purchasedCourseIds: [...u.purchasedCourseIds, course.id],
              }
            : u
        ),
        transactions: appendTx(prev.transactions, {
          userId: prev.currentUserId,
          type: 'course_purchase',
          title: `Course: ${course.title}`,
          amountNGN: -priceNGN,
          status: 'Completed',
          reference: `CRS-${course.id.toUpperCase()}`,
        }),
      }));
      pushToast({ type: 'success', title: 'Course unlocked', description: `${course.title} is now in your library.` });
    },
    [currentUser, state.settings, formatMoney, pushToast]
  );

  const purchaseBoost = useCallback(
    (boost: BoostItem) => {
      if (currentUser.balanceNGN < boost.priceNGN) {
        pushToast({ type: 'error', title: 'Insufficient wallet balance', description: `Need ${formatMoney(boost.priceNGN)}.` });
        return;
      }
      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) => {
          if (u.id !== prev.currentUserId) return u;
          const nextBoosts = { ...u.activeBoosts };
          if (boost.type === 'double_earnings') {
            nextBoosts.doubleEarningsUntil = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
          } else if (boost.type === 'extra_lives') {
            nextBoosts.extraGameLives += 5;
          } else if (boost.type === 'referral_boost') {
            nextBoosts.referralBoostUntil = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
          }
          return {
            ...u,
            balanceNGN: u.balanceNGN - boost.priceNGN,
            activeBoosts: nextBoosts,
          };
        }),
        transactions: appendTx(prev.transactions, {
          userId: prev.currentUserId,
          type: 'boost_purchase',
          title: `Boost: ${boost.name}`,
          amountNGN: -boost.priceNGN,
          status: 'Completed',
          reference: `BST-${boost.id.toUpperCase()}`,
        }),
      }));
      pushToast({ type: 'success', title: 'Boost activated', description: `${boost.name} is live on your account.` });
    },
    [currentUser, formatMoney, pushToast]
  );

  const purchaseProduct = useCallback(
    (product: DigitalProduct) => {
      if (currentUser.purchasedProductIds.includes(product.id)) {
        pushToast({ type: 'info', title: 'Already purchased — ready to download' });
        return;
      }
      if (currentUser.balanceNGN < product.priceNGN) {
        pushToast({ type: 'error', title: 'Insufficient wallet balance', description: `Need ${formatMoney(product.priceNGN)}.` });
        return;
      }
      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.id === prev.currentUserId
            ? {
                ...u,
                balanceNGN: u.balanceNGN - product.priceNGN,
                purchasedProductIds: [...u.purchasedProductIds, product.id],
              }
            : u
        ),
        transactions: appendTx(prev.transactions, {
          userId: prev.currentUserId,
          type: 'product_purchase',
          title: `Digital Pack: ${product.title}`,
          amountNGN: -product.priceNGN,
          status: 'Completed',
          reference: `PRD-${product.id.toUpperCase()}`,
        }),
      }));
      pushToast({ type: 'success', title: 'Download unlocked', description: product.title });
    },
    [currentUser, formatMoney, pushToast]
  );

  // Wallet
  const convertPointsToCash = useCallback(
    (pointsAmount: number) => {
      const cleanPts = Math.floor(pointsAmount);
      if (cleanPts <= 0) {
        pushToast({ type: 'error', title: 'Enter a valid points amount' });
        return;
      }
      if (cleanPts > currentUser.points) {
        pushToast({ type: 'error', title: 'Not enough points available' });
        return;
      }
      const cashNGN = pointsToCashNGN(cleanPts, state.settings);
      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.id === prev.currentUserId
            ? {
                ...u,
                points: u.points - cleanPts,
                balanceNGN: Math.round((u.balanceNGN + cashNGN) * 100) / 100,
              }
            : u
        ),
        transactions: appendTx(prev.transactions, {
          userId: prev.currentUserId,
          type: 'convert_points',
          title: `Converted ${cleanPts.toLocaleString()} pts to Cash`,
          amountNGN: cashNGN,
          pointsDelta: -cleanPts,
          status: 'Completed',
          reference: `CNV-${Date.now().toString().slice(-6)}`,
        }),
      }));
      pushToast({
        type: 'success',
        title: `Converted ${cleanPts.toLocaleString()} pts`,
        description: `${formatMoney(cashNGN)} added to your wallet balance.`,
      });
    },
    [currentUser.points, state.settings, formatMoney, pushToast]
  );

  const depositToWallet = useCallback(
    (amountNGN: number, method: string) => {
      if (amountNGN <= 0) return;
      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.id === prev.currentUserId ? { ...u, balanceNGN: u.balanceNGN + amountNGN } : u
        ),
        transactions: appendTx(prev.transactions, {
          userId: prev.currentUserId,
          type: 'deposit',
          title: `Wallet Deposit via ${method}`,
          amountNGN,
          status: 'Completed',
          reference: `DEP-${state.selectedCountry}-${Date.now().toString().slice(-6)}`,
        }),
      }));
      pushToast({ type: 'success', title: 'Wallet funded', description: `${formatMoney(amountNGN)} deposited.` });
    },
    [state.selectedCountry, formatMoney, pushToast]
  );

  const requestWithdrawal = useCallback(
    (payload: { amountNGN: number; bankName: string; accountNumber: string; accountName: string }) => {
      if (state.settings.pauseWithdrawals) {
        pushToast({ type: 'warning', title: 'Withdrawals temporarily paused', description: 'Please check back shortly.' });
        return { ok: false, message: 'Withdrawals are paused by administrator.' };
      }
      if (currentUser.status === 'Frozen') {
        pushToast({ type: 'error', title: 'Account frozen' });
        return { ok: false, message: 'Your account is frozen.' };
      }
      const minNGN = state.settings.minWithdrawal.NGN;
      if (payload.amountNGN < minNGN) {
        const msg = `Minimum withdrawal is ${formatMoney(minNGN)}.`;
        pushToast({ type: 'error', title: 'Below minimum', description: msg });
        return { ok: false, message: msg };
      }
      if (payload.amountNGN > currentUser.balanceNGN) {
        pushToast({ type: 'error', title: 'Insufficient balance' });
        return { ok: false, message: 'Insufficient wallet balance.' };
      }
      if (!payload.accountNumber.trim() || !payload.accountName.trim()) {
        pushToast({ type: 'error', title: 'Enter bank account details' });
        return { ok: false, message: 'Please enter valid bank/mobile money account details.' };
      }
      const batch = assignRequestToNextBatch(state.payoutSchedule, new Date());
      if (!batch) {
        pushToast({ type: 'error', title: 'No upcoming payout dates configured' });
        return { ok: false, message: 'No upcoming payout batch available.' };
      }
      const { feeNGN, netAmountNGN } = calculateWithdrawalBreakdown(payload.amountNGN, state.settings.withdrawalFeePct);
      const localAmount = Number(convertFromNGN(payload.amountNGN, state.selectedCountry, state.settings).toFixed(2));
      const newReq: WithdrawalRequest = {
        id: `wd-${Date.now().toString().slice(-6)}`,
        userId: currentUser.id,
        userName: currentUser.name,
        country: state.selectedCountry,
        bankName: payload.bankName,
        accountNumber: payload.accountNumber.trim(),
        accountName: payload.accountName.trim(),
        amountNGN: payload.amountNGN,
        feeNGN,
        netAmountNGN,
        currencyDisplay: COUNTRIES[state.selectedCountry].currency,
        amountDisplay: localAmount,
        batchId: batch.batchId,
        batchLabel: batch.label,
        payoutDateISO: batch.payoutDateISO,
        status: 'Pending',
        requestedAt: new Date().toISOString(),
      };

      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.id === prev.currentUserId
            ? {
                ...u,
                balanceNGN: Math.max(0, u.balanceNGN - payload.amountNGN),
                bankName: payload.bankName,
                accountNumber: payload.accountNumber.trim(),
                accountName: payload.accountName.trim(),
              }
            : u
        ),
        withdrawals: [newReq, ...prev.withdrawals],
        transactions: appendTx(prev.transactions, {
          userId: prev.currentUserId,
          type: 'withdrawal',
          title: `Withdrawal Request — ${batch.label}`,
          amountNGN: -payload.amountNGN,
          status: 'Pending',
          reference: newReq.id.toUpperCase(),
          batchLabel: batch.label,
        }),
      }));

      const msg = `Queued for ${batch.label} (${batch.payoutDateISO}).`;
      pushToast({ type: 'success', title: 'Withdrawal submitted', description: msg });
      return { ok: true, message: msg };
    },
    [currentUser, state.payoutSchedule, state.selectedCountry, state.settings, formatMoney, pushToast]
  );

  const updateProfile = useCallback(
    (updates: Partial<Pick<UserAccount, 'name' | 'email' | 'phone' | 'country' | 'bankName' | 'accountNumber' | 'accountName'>>) => {
      updateCurrentUser((u) => ({ ...u, ...updates }));
      if (updates.country) {
        setState((prev) => ({ ...prev, selectedCountry: updates.country! }));
      }
      pushToast({ type: 'success', title: 'Profile updated' });
    },
    [updateCurrentUser, pushToast]
  );

  const createSupportTicket = useCallback(
    (subject: string, message: string) => {
      if (!subject.trim() || !message.trim()) return;
      setState((prev) => ({
        ...prev,
        tickets: [
          {
            id: `tkt-${Date.now().toString().slice(-5)}`,
            userId: currentUser.id,
            userName: currentUser.name,
            subject: subject.trim(),
            message: message.trim(),
            status: 'Open',
            createdAt: new Date().toISOString(),
          },
          ...prev.tickets,
        ],
      }));
      pushToast({ type: 'success', title: 'Ticket submitted', description: `Replies arrive from ${state.settings.supportEmail}.` });
    },
    [currentUser, state.settings.supportEmail, pushToast]
  );

  // Vendor Portal Actions
  const selectActiveVendor = useCallback((vendorId: string) => {
    setState((prev) => ({ ...prev, activeVendorId: vendorId }));
  }, []);

  const depositVendorWallet = useCallback(
    (vendorId: string, amountNGN: number) => {
      if (amountNGN <= 0) return;
      setState((prev) => ({
        ...prev,
        vendors: prev.vendors.map((v) => (v.id === vendorId ? { ...v, walletBalanceNGN: v.walletBalanceNGN + amountNGN } : v)),
      }));
      pushToast({ type: 'success', title: 'Vendor wallet topped up', description: formatMoney(amountNGN) });
    },
    [formatMoney, pushToast]
  );

  const buyVendorCodePack = useCallback(
    (vendorId: string, plan: 'starter' | 'pro', quantity: number, countryOverride?: CountryCode) => {
      const vendor = state.vendors.find((v) => v.id === vendorId);
      if (!vendor) return { ok: false, message: 'Vendor account not found.' };
      if (!vendor.active || vendor.frozen) {
        pushToast({ type: 'error', title: 'Vendor account restricted', description: `Contact ${state.settings.vendorsEmail}.` });
        return { ok: false, message: 'Vendor account is currently inactive or frozen.' };
      }
      const targetCountry = countryOverride ?? vendor.country;
      const { unitNGN, totalNGN } = calculateVendorPackTotalNGN(plan, quantity, state.settings);
      const amountLocal = getWholesalePriceLocal(plan, targetCountry, state.settings);
      const currency = COUNTRIES[targetCountry].currency;

      if (vendor.walletBalanceNGN < totalNGN) {
        const msg = `Insufficient vendor wallet balance. Need ${formatMoney(totalNGN)}.`;
        pushToast({ type: 'error', title: 'Top up required', description: msg });
        return { ok: false, message: msg };
      }

      const existingSet = new Set(state.codes.map((c) => c.code.toUpperCase()));
      const now = new Date();
      const expires = new Date(now.getTime() + CODE_EXPIRY_DAYS * 24 * 60 * 60 * 1000);
      const generated: ActivationCode[] = [];
      for (let i = 0; i < quantity; i++) {
        const codeStr = generateUniqueCode(plan, existingSet);
        existingSet.add(codeStr);
        generated.push({
          code: codeStr,
          plan,
          country: targetCountry,
          vendorId: vendor.id,
          vendorName: vendor.businessName,
          createdAt: now.toISOString(),
          expiresAt: expires.toISOString(),
          status: 'Unused',
          source: 'vendor',
          pricePaidNGN: unitNGN,
          currency,
          amountLocal,
        });
      }

      const receiptRef = `VND-${targetCountry}-${Date.now().toString().slice(-5)}`;
      setState((prev) => ({
        ...prev,
        codes: [...generated, ...prev.codes],
        vendors: prev.vendors.map((v) =>
          v.id === vendorId
            ? {
                ...v,
                walletBalanceNGN: v.walletBalanceNGN - totalNGN,
                totalCodesPurchased: v.totalCodesPurchased + quantity,
                totalRevenueNGN: v.totalRevenueNGN + totalNGN,
              }
            : v
        ),
        vendorPurchases: [
          {
            id: `vp-${Date.now().toString().slice(-6)}`,
            vendorId: vendor.id,
            vendorName: vendor.businessName,
            plan,
            quantity,
            unitPriceNGN: unitNGN,
            totalNGN,
            country: targetCountry,
            createdAt: now.toISOString(),
            receiptRef,
          },
          ...prev.vendorPurchases,
        ],
      }));

      pushToast({
        type: 'success',
        title: `${quantity} unique codes generated`,
        description: `Receipt ${receiptRef} issued to your vendor inventory.`,
      });
      return { ok: true, message: `${quantity} codes added to inventory.`, codes: generated };
    },
    [state.vendors, state.codes, state.settings, formatMoney, pushToast]
  );

  // Admin Actions
  const updateSettings = useCallback(
    (updater: (prev: AdminSettings) => AdminSettings) => {
      setState((prev) => ({ ...prev, settings: updater(prev.settings) }));
      pushToast({ type: 'success', title: 'Live settings saved', description: 'Changes applied across all pages.' });
    },
    [pushToast]
  );

  const updateUserByAdmin = useCallback(
    (userId: string, updates: Partial<UserAccount>, balanceDeltaNGN?: number) => {
      setState((prev) => {
        const nextUsers = prev.users.map((u) => {
          if (u.id !== userId) return u;
          const nextBalance = balanceDeltaNGN ? Math.max(0, u.balanceNGN + balanceDeltaNGN) : u.balanceNGN;
          return { ...u, ...updates, balanceNGN: nextBalance };
        });
        const nextTxs = balanceDeltaNGN
          ? appendTx(prev.transactions, {
              userId,
              type: 'admin_adjust',
              title: `Admin Balance Adjustment (${balanceDeltaNGN > 0 ? 'Credit' : 'Debit'})`,
              amountNGN: balanceDeltaNGN,
              status: 'Completed',
              reference: `ADM-${Date.now().toString().slice(-5)}`,
            })
          : prev.transactions;
        return { ...prev, users: nextUsers, transactions: nextTxs };
      });
      pushToast({ type: 'success', title: 'User record updated' });
    },
    [pushToast]
  );

  const addVendor = useCallback(
    (vendor: Omit<VendorAccount, 'id' | 'totalCodesPurchased' | 'totalRevenueNGN' | 'rating' | 'joinedAt' | 'photoUrl' | 'avatarColor'>) => {
      const palette = ['#00A651', '#132238', '#FF8A00', '#008A43', '#D97706'];
      const entry: VendorAccount = {
        ...vendor,
        id: `vnd-${Date.now().toString().slice(-5)}`,
        photoUrl: '',
        avatarColor: palette[state.vendors.length % palette.length],
        totalCodesPurchased: 0,
        totalRevenueNGN: 0,
        rating: 5.0,
        joinedAt: new Date().toISOString(),
      };
      setState((prev) => ({ ...prev, vendors: [entry, ...prev.vendors] }));
      pushToast({ type: 'success', title: 'Vendor added', description: `${entry.businessName} is ready to purchase stock.` });
    },
    [state.vendors.length, pushToast]
  );

  const updateVendor = useCallback(
    (vendorId: string, updates: Partial<VendorAccount>) => {
      setState((prev) => ({
        ...prev,
        vendors: prev.vendors.map((v) => (v.id === vendorId ? { ...v, ...updates } : v)),
      }));
      pushToast({ type: 'success', title: 'Vendor updated' });
    },
    [pushToast]
  );

  const cancelActivationCode = useCallback(
    (codeStr: string) => {
      setState((prev) => ({
        ...prev,
        codes: prev.codes.map((c) => (c.code === codeStr && c.status === 'Unused' ? { ...c, status: 'Cancelled' as const } : c)),
      }));
      pushToast({ type: 'warning', title: `Code ${codeStr} cancelled` });
    },
    [pushToast]
  );

  const updateWithdrawalStatus = useCallback(
    (withdrawalId: string, status: WithdrawalStatus) => {
      setState((prev) => {
        const target = prev.withdrawals.find((w) => w.id === withdrawalId);
        if (!target) return prev;
        const wasRejected = target.status === 'Rejected';
        const nextWithdrawals = prev.withdrawals.map((w) =>
          w.id === withdrawalId ? { ...w, status, processedAt: new Date().toISOString() } : w
        );
        // Refund wallet if transitioning into Rejected
        const nextUsers =
          status === 'Rejected' && !wasRejected
            ? prev.users.map((u) => (u.id === target.userId ? { ...u, balanceNGN: u.balanceNGN + target.amountNGN } : u))
            : prev.users;
        const nextTxs = prev.transactions.map((t) =>
          t.reference === withdrawalId.toUpperCase() ? { ...t, status } : t
        );
        return { ...prev, withdrawals: nextWithdrawals, users: nextUsers, transactions: nextTxs };
      });
      pushToast({ type: 'success', title: `Withdrawal marked ${status}` });
    },
    [pushToast]
  );

  const bulkMarkBatchPaid = useCallback(
    (batchId: string) => {
      const nowIso = new Date().toISOString();
      setState((prev) => {
        const paidRefs = new Set<string>();
        const nextWithdrawals = prev.withdrawals.map((w) => {
          if (w.batchId === batchId && (w.status === 'Pending' || w.status === 'Approved')) {
            paidRefs.add(w.id.toUpperCase());
            return { ...w, status: 'Paid' as const, processedAt: nowIso };
          }
          return w;
        });
        const nextTxs = prev.transactions.map((t) =>
          paidRefs.has(t.reference) ? { ...t, status: 'Paid' as const } : t
        );
        return { ...prev, withdrawals: nextWithdrawals, transactions: nextTxs };
      });
      pushToast({ type: 'success', title: 'Batch marked Paid', description: 'All approved and pending requests settled.' });
    },
    [pushToast]
  );

  const addPayoutDay = useCallback(
    (day: Omit<PayoutScheduleDay, 'id'>) => {
      setState((prev) => ({
        ...prev,
        payoutSchedule: [...prev.payoutSchedule, { ...day, id: `sch-${Date.now().toString().slice(-5)}` }],
      }));
      pushToast({ type: 'success', title: 'Payout date added' });
    },
    [pushToast]
  );

  const updatePayoutDay = useCallback(
    (id: string, updates: Partial<PayoutScheduleDay>) => {
      setState((prev) => ({
        ...prev,
        payoutSchedule: prev.payoutSchedule.map((s) => (s.id === id ? { ...s, ...updates } : s)),
      }));
      pushToast({ type: 'success', title: 'Payout schedule updated' });
    },
    [pushToast]
  );

  const deletePayoutDay = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        payoutSchedule: prev.payoutSchedule.filter((s) => s.id !== id),
      }));
      pushToast({ type: 'info', title: 'Payout date removed' });
    },
    [pushToast]
  );

  const saveTask = useCallback(
    (task: EarnTask) => {
      setState((prev) => {
        const exists = prev.tasks.some((t) => t.id === task.id);
        return {
          ...prev,
          tasks: exists ? prev.tasks.map((t) => (t.id === task.id ? task : t)) : [task, ...prev.tasks],
        };
      });
      pushToast({ type: 'success', title: 'Task saved' });
    },
    [pushToast]
  );

  const deleteTask = useCallback(
    (id: string) => {
      setState((prev) => ({ ...prev, tasks: prev.tasks.filter((t) => t.id !== id) }));
      pushToast({ type: 'info', title: 'Task deleted' });
    },
    [pushToast]
  );

  const saveVideo = useCallback(
    (video: VideoItem) => {
      setState((prev) => {
        const exists = prev.videos.some((v) => v.id === video.id);
        return {
          ...prev,
          videos: exists ? prev.videos.map((v) => (v.id === video.id ? video : v)) : [video, ...prev.videos],
        };
      });
      pushToast({ type: 'success', title: 'Video saved' });
    },
    [pushToast]
  );

  const deleteVideo = useCallback(
    (id: string) => {
      setState((prev) => ({ ...prev, videos: prev.videos.filter((v) => v.id !== id) }));
      pushToast({ type: 'info', title: 'Video deleted' });
    },
    [pushToast]
  );

  const saveCourse = useCallback(
    (course: CourseItem) => {
      setState((prev) => {
        const exists = prev.courses.some((c) => c.id === course.id);
        return {
          ...prev,
          courses: exists ? prev.courses.map((c) => (c.id === course.id ? course : c)) : [course, ...prev.courses],
        };
      });
      pushToast({ type: 'success', title: 'Course saved' });
    },
    [pushToast]
  );

  const deleteCourse = useCallback(
    (id: string) => {
      setState((prev) => ({ ...prev, courses: prev.courses.filter((c) => c.id !== id) }));
      pushToast({ type: 'info', title: 'Course deleted' });
    },
    [pushToast]
  );

  const resolveTicket = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        tickets: prev.tickets.map((t) => (t.id === id ? { ...t, status: 'Resolved' as const } : t)),
      }));
      pushToast({ type: 'success', title: 'Ticket resolved' });
    },
    [pushToast]
  );

  const value: AfriEarnContextValue = {
    state,
    currentUser,
    activeVendor,
    route,
    toasts,
    navigate,
    pushToast,
    dismissToast,
    setCountry,
    formatMoney,
    login,
    register,
    logout,
    loginVendor,
    logoutVendor,
    loginAdmin,
    logoutAdmin,
    startCheckout,
    setPendingCheckout,
    openVendorsForCountry,
    completeDirectCheckout,
    redeemActivationCode,
    performDailyCheckIn,
    completeTask,
    completeVideo,
    awardGamePoints,
    payForExtraGamePlay,
    getRemainingGamePlays,
    purchaseCourse,
    purchaseBoost,
    purchaseProduct,
    convertPointsToCash,
    depositToWallet,
    requestWithdrawal,
    updateProfile,
    createSupportTicket,
    selectActiveVendor,
    depositVendorWallet,
    buyVendorCodePack,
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
    saveTask,
    deleteTask,
    saveVideo,
    deleteVideo,
    saveCourse,
    deleteCourse,
    resolveTicket,
  };

  return <AfriEarnContext.Provider value={value}>{children}</AfriEarnContext.Provider>;
}

export function useAfriEarn() {
  const ctx = useContext(AfriEarnContext);
  if (!ctx) throw new Error('useAfriEarn must be used inside AfriEarnProvider');
  return ctx;
}
