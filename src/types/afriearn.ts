export type CountryCode = 'NG' | 'KE' | 'GH' | 'ZA';
export type PlanType = 'none' | 'starter' | 'pro';
export type CodeStatus = 'Unused' | 'Used' | 'Expired' | 'Cancelled';
export type WithdrawalStatus = 'Pending' | 'Approved' | 'Rejected' | 'Paid';
export type UserRole = 'user' | 'vendor' | 'admin';

export interface CountryInfo {
  code: CountryCode;
  name: string;
  currency: 'NGN' | 'KES' | 'GHS' | 'ZAR';
  symbol: string;
  flag: string;
  phonePrefix: string;
  banks: string[];
  paymentMethods: string[];
}

export interface ExchangeRates {
  NGN: number; // always 1
  KES: number; // e.g., 0.084 (1 NGN = 0.084 KES)
  GHS: number; // e.g., 0.008 (1 NGN = 0.008 GHS)
  ZAR: number; // e.g., 0.012 (1 NGN = 0.012 ZAR)
}

export interface CurrencyPrices {
  NGN: number;
  KES: number;
  GHS: number;
  ZAR: number;
}

export interface AdminSettings {
  planPrices: {
    starter: CurrencyPrices;
    pro: CurrencyPrices;
  };
  vendorWholesalePrices: {
    starter: CurrencyPrices;
    pro: CurrencyPrices;
  };
  exchangeRates: ExchangeRates;
  pointsPerCashUnit: number; // default 100 points = cashPerPointsUnit NGN (10)
  cashPerPointsBlockNGN: number; // default 10 NGN
  dailyLimits: {
    starter: number; // default 250, 0 = unlimited
    pro: number; // default 500, 0 = unlimited
    unlimited: boolean;
  };
  planRewards: {
    starterVideosPerDay: number;
    proVideosUnlimited: boolean;
    starterGamePlays: number;
    proGamePlays: number;
    proRewardMultiplier: number;
    proCourseDiscountPct: number;
  };
  extraGamePlayCostPoints: number;
  minWithdrawal: CurrencyPrices;
  withdrawalFeePct: number;
  gameRewards: {
    spinWheelValues: number[];
    quizPointsPerCorrect: number;
    memoryMatchReward: number;
  };
  referralBonusPoints: number;
  dailyCheckInPoints: number;
  pauseWithdrawals: boolean;
  pauseEarning: boolean;
  pauseGames: boolean;
  domain: string;
  supportEmail: string;
  paymentsEmail: string;
  vendorsEmail: string;
}

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  phone: string;
  country: CountryCode;
  plan: PlanType;
  planActivatedAt?: string;
  points: number;
  balanceNGN: number; // canonical balance stored in NGN and converted live to user currency
  pointsEarnedToday: number;
  lastEarnDate: string;
  lastCheckInDate: string;
  checkInStreak: number;
  completedTaskIds: string[];
  watchedVideoIds: string[];
  purchasedCourseIds: string[];
  purchasedProductIds: string[];
  activeBoosts: {
    doubleEarningsUntil?: string;
    referralBoostUntil?: string;
    extraGameLives: number;
  };
  gamesPlayedToday: {
    spin: number;
    quiz: number;
    memory: number;
    date: string;
  };
  referralCode: string;
  referredBy?: string;
  referralCount: number;
  referralEarningsNGN: number;
  bankName: string;
  accountNumber: string;
  accountName: string;
  status: 'Active' | 'Frozen' | 'Banned';
  joinedAt: string;
  avatarInitials: string;
  role: UserRole;
  vendorId?: string;
  password?: string;
}

export interface VendorAccount {
  id: string;
  name: string;
  businessName: string;
  country: CountryCode;
  whatsapp: string;
  email: string;
  city: string;
  photoUrl: string;
  avatarColor: string;
  active: boolean;
  frozen: boolean;
  walletBalanceNGN: number;
  totalCodesPurchased: number;
  totalRevenueNGN: number;
  rating: number;
  joinedAt: string;
  password?: string;
  phone?: string;
}

export interface AdminAccount {
  id: string;
  name: string;
  email: string;
  phone: string;
  password: string;
  role: 'Super Admin';
  active: boolean;
}

export interface VendorPurchase {
  id: string;
  vendorId: string;
  vendorName: string;
  plan: 'starter' | 'pro';
  quantity: number;
  unitPriceNGN: number;
  totalNGN: number;
  country: CountryCode;
  createdAt: string;
  receiptRef: string;
}

export interface ActivationCode {
  code: string; // AFRI-STARTER-XXXXXX or AFRI-PRO-XXXXXX
  plan: 'starter' | 'pro';
  country: CountryCode;
  vendorId: string; // 'DIRECT' or vendor.id
  vendorName: string;
  createdAt: string;
  expiresAt: string;
  status: CodeStatus;
  usedByUserId?: string;
  usedByUserName?: string;
  usedAt?: string;
  source: 'direct' | 'vendor';
  pricePaidNGN: number;
  currency?: 'NGN' | 'KES' | 'GHS' | 'ZAR';
  amountLocal?: number;
}

export interface EarnTask {
  id: string;
  title: string;
  description: string;
  instructions?: string;
  category: 'Daily' | 'Social' | 'Video' | 'Partner' | 'Learning';
  points: number;
  dailyLimit?: number;
  minPlan: 'starter' | 'pro' | 'both';
  targetCountry?: CountryCode | 'ALL';
  bannerUrl?: string;
  bannerFileName?: string;
  taskUrl?: string;
  active?: boolean;
  expiryDate?: string;
  actionLabel: string;
  url?: string;
  durationLabel: string;
}

export interface VideoItem {
  id: string;
  title: string;
  description?: string;
  category: string;
  durationSeconds: number;
  watchTimeRequiredSeconds?: number;
  points: number;
  minPlan: 'starter' | 'pro' | 'both';
  targetCountry?: CountryCode | 'ALL';
  summary: string;
  thumbnailTheme: 'green' | 'navy' | 'orange' | 'gold';
  thumbnailUrl?: string;
  thumbnailFileName?: string;
  videoUrl?: string;
  videoFileName?: string;
  active?: boolean;
}

export interface CourseLesson {
  id: string;
  title: string;
  description: string;
  videoUrl: string;
  videoFileName?: string;
  duration: string;
  freePreview: boolean;
  order: number;
}

export interface CourseItem {
  id: string;
  title: string;
  category?: string;
  instructor: string;
  description: string;
  priceNGN: number;
  prices?: CurrencyPrices;
  bannerUrl?: string;
  bannerFileName?: string;
  introVideoUrl?: string;
  introVideoFileName?: string;
  lessons?: CourseLesson[];
  published?: boolean;
  featured?: boolean;
  rating: number;
  studentsCount: number;
  lessonsCount: number;
  durationHours: number;
  level: 'Beginner' | 'Intermediate' | 'All Levels';
  theme: 'navy' | 'green' | 'orange' | 'gold' | 'teal';
  modules: string[];
}

export interface BoostItem {
  id: string;
  name: string;
  description: string;
  priceNGN: number;
  durationLabel: string;
  type: 'double_earnings' | 'extra_lives' | 'referral_boost';
}

export interface DigitalProduct {
  id: string;
  title: string;
  category: 'Templates' | 'Ebooks' | 'Caption Packs';
  description: string;
  priceNGN: number;
  format: string;
  itemCount: string;
}

export interface PayoutScheduleDay {
  id: string;
  dayOfMonth: number; // 1..31
  label: string; // e.g., "5th Batch"
  cutoffDaysBefore: number; // default 1 day before at 23:59
  payoutTime: string; // e.g., "14:00 WAT"
  maxUsers: number;
  note: string;
  enabled: boolean;
  closedEarly: boolean;
  isSpecialDate?: boolean;
  specificDateISO?: string; // for one-off special dates e.g., "2027-01-10"
}

export interface WithdrawalRequest {
  id: string;
  userId: string;
  userName: string;
  country: CountryCode;
  bankName: string;
  accountNumber: string;
  accountName: string;
  amountNGN: number;
  feeNGN: number;
  netAmountNGN: number;
  currencyDisplay: string;
  amountDisplay: number;
  batchId: string;
  batchLabel: string;
  payoutDateISO: string;
  status: WithdrawalStatus;
  requestedAt: string;
  processedAt?: string;
  note?: string;
}

export interface WalletTransaction {
  id: string;
  userId: string;
  type: 'earn_points' | 'convert_points' | 'deposit' | 'withdrawal' | 'course_purchase' | 'boost_purchase' | 'product_purchase' | 'plan_activation' | 'referral_bonus' | 'admin_adjust';
  title: string;
  amountNGN: number; // positive credit, negative debit
  pointsDelta?: number;
  status: 'Completed' | 'Pending' | 'Failed' | 'Approved' | 'Rejected' | 'Paid';
  reference: string;
  createdAt: string;
  batchLabel?: string;
}

export interface SupportTicket {
  id: string;
  userId: string;
  userName: string;
  subject: string;
  message: string;
  status: 'Open' | 'Resolved';
  createdAt: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  title: string;
  description?: string;
}

export interface ActivationLockoutState {
  failedAttempts: number;
  lockedUntil?: string;
}

export interface AfriEarnState {
  selectedCountry: CountryCode;
  currentUserId: string;
  isAuthenticated: boolean;
  activeVendorId: string;
  vendorAuthenticated: boolean;
  vendorSessionId: string;
  adminAuthenticated: boolean;
  adminSessionId: string;
  vendorFilterCountry: CountryCode | 'ALL';
  settings: AdminSettings;
  users: UserAccount[];
  admins: AdminAccount[];
  vendors: VendorAccount[];
  vendorPurchases: VendorPurchase[];
  codes: ActivationCode[];
  tasks: EarnTask[];
  videos: VideoItem[];
  courses: CourseItem[];
  boosts: BoostItem[];
  products: DigitalProduct[];
  payoutSchedule: PayoutScheduleDay[];
  withdrawals: WithdrawalRequest[];
  transactions: WalletTransaction[];
  tickets: SupportTicket[];
  quizQuestions: QuizQuestion[];
  activationLockout: ActivationLockoutState;
  pendingCheckout: {
    plan: 'starter' | 'pro';
    country: CountryCode;
    paymentMethod?: 'Card' | 'Bank Transfer' | 'Mobile Money';
  };
  lastGeneratedCode?: ActivationCode;
}
