import { Document, Types } from 'mongoose';

// ─── Enums ───────────────────────────────────────────────────────────────────

export enum AssetClass {
  FOREX = 'forex',
  CRYPTO = 'crypto',
  INDICES = 'indices',
  COMMODITIES = 'commodities',
  EQUITIES = 'equities',
}

export enum Direction {
  LONG = 'long',
  SHORT = 'short',
}

export enum TradeStatus {
  OPEN = 'open',
  CLOSED = 'closed',
  PARTIAL = 'partial',
  BREAKEVEN = 'breakeven',
  CANCELLED = 'cancelled',
}

export enum TradeType {
  MARKET = 'market',
  LIMIT = 'limit',
  STOP = 'stop',
}

export enum Session {
  ASIAN = 'asian',
  LONDON = 'london',
  NEW_YORK = 'new_york',
  LONDON_NY_OVERLAP = 'london_ny_overlap',
  ASIAN_LONDON_OVERLAP = 'asian_london_overlap',
  OTHER = 'other',
}

export enum TrendDirection {
  UPTREND = 'uptrend',
  DOWNTREND = 'downtrend',
  RANGING = 'ranging',
  UNKNOWN = 'unknown',
}

export enum MarketCondition {
  TRENDING = 'trending',
  RANGING = 'ranging',
  BREAKOUT = 'breakout',
  CHOPPY = 'choppy',
  HIGH_VOLATILITY = 'high_volatility',
  LOW_VOLATILITY = 'low_volatility',
}

export enum Timeframe {
  M1 = '1m',
  M5 = '5m',
  M15 = '15m',
  M30 = '30m',
  H1 = '1h',
  H4 = '4h',
  D1 = '1d',
  W1 = '1w',
  MN = '1M',
}

export enum EmotionalState {
  NEUTRAL = 'neutral',
  CONFIDENT = 'confident',
  FEARFUL = 'fearful',
  GREEDY = 'greedy',
  ANXIOUS = 'anxious',
  IMPATIENT = 'impatient',
  DISCIPLINED = 'disciplined',
  FRUSTRATED = 'frustrated',
  REVENGE = 'revenge',
  OVERTRADING = 'overtrading',
}

export enum AccountType {
  LIVE = 'live',
  DEMO = 'demo',
  PROP_FIRM = 'prop_firm',
}

export enum MoodLevel {
  TERRIBLE = 1,
  BAD = 2,
  NEUTRAL = 3,
  GOOD = 4,
  GREAT = 5,
}

export enum ConfidenceLevel {
  NONE = 1,
  LOW = 2,
  MEDIUM = 3,
  HIGH = 4,
  VERY_HIGH = 5,
}

// ─── Screenshot ──────────────────────────────────────────────────────────────

export interface IScreenshot {
  type: 'before' | 'after' | 'analysis';
  title: string;
  url: string;
  notes?: string;
}

// ─── Trade Checklist ─────────────────────────────────────────────────────────

export interface ITradeChecklist {
  HTFAligned: boolean;
  newsAvoided: boolean;
  properRisk: boolean;
  setupConfirmed: boolean;
  noRevenge: boolean;
  mentalStateGood: boolean;
  [key: string]: boolean;
}

// ─── Trade Document ──────────────────────────────────────────────────────────

export interface ITrade {
  userId: Types.ObjectId;
  accountId?: Types.ObjectId;
  strategyId?: Types.ObjectId;

  // Trade Basics
  pair: string;
  assetClass: AssetClass;
  direction: Direction;
  status: TradeStatus;
  tradeType: TradeType;

  // Price Data
  entryPrice: number;
  exitPrice?: number;
  stopLoss?: number;
  takeProfit?: number;
  partialExitPrice?: number;
  partialExitSize?: number;

  // Risk Data
  lotSize: number;
  leverage?: number;
  riskPercent?: number;
  riskAmount?: number;
  rewardAmount?: number;
  RR?: number;
  RMultiple?: number;

  // PnL
  grossPnL?: number;
  netPnL?: number;
  pnlPercent?: number;
  pnlPips?: number;

  // Execution
  spread?: number;
  commission?: number;
  slippage?: number;
  swapFee?: number;

  // Session
  session: Session;
  tradeDuration?: number; // in minutes
  openTime: Date;
  closeTime?: Date;
  entryTimeframe?: Timeframe;
  higherTimeframe?: Timeframe;

  // Market Context
  trendDirection?: TrendDirection;
  marketCondition?: MarketCondition;
  HTFBias?: Direction;
  liquidityContext?: string;
  marketStructure?: string;

  // Psychology
  confidenceScore?: ConfidenceLevel;
  disciplineScore?: ConfidenceLevel;
  fatigueLevel?: MoodLevel;
  emotionalStatePre?: EmotionalState;
  emotionalStatePost?: EmotionalState;
  revengeTrade?: boolean;
  FOMOTrade?: boolean;
  hesitationTrade?: boolean;
  followedPlan?: boolean;

  // Tags
  strategyTags: string[];
  setupTags: string[];
  mistakeTags: string[];
  psychologyTags: string[];

  // Notes
  executionNotes?: string;
  reflectionNotes?: string;
  lessonsLearned?: string;

  // Screenshots
  screenshots: IScreenshot[];

  // Checklist
  checklist?: ITradeChecklist;

  // Meta
  isArchived: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

// ─── User Document ───────────────────────────────────────────────────────────

export interface IUserPreferences {
  theme?: string;
  defaultAccount?: string;
}

export interface IUser {
  fullName: string;
  email: string;
  passwordHash: string;
  avatar?: string;
  timezone: string;
  preferredCurrency: string;
  preferences?: IUserPreferences;
  refreshToken?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface IUserDocument extends IUser, Document {
  comparePassword(candidatePassword: string): Promise<boolean>;
}

// ─── Account Document ────────────────────────────────────────────────────────

export interface IAccount {
  userId: Types.ObjectId;
  brokerName: string;
  accountName: string;
  accountType: AccountType;
  balance: number;
  equity?: number;
  baseCurrency: string;
  createdAt?: Date;
  updatedAt?: Date;
}

// ─── Strategy Document ───────────────────────────────────────────────────────

export interface IStrategy {
  userId: Types.ObjectId;
  name: string;
  description?: string;
  setupRules?: string;
  entryRules?: string;
  exitRules?: string;
  checklist?: { key: string; label: string }[];
  screenshots: IScreenshot[];
  notes?: string;
  tags: string[];
  isActive: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

// ─── Journal Entry ───────────────────────────────────────────────────────────

export interface IJournalEntry {
  userId: Types.ObjectId;
  date: Date;

  // Trade Info
  trader?: string;
  pair: string;
  sessionTime?: string;

  // Emotional & Physical State
  stateOfMind?: string;
  energyLevel: number; // 1-5
  sleptWell?: boolean;
  physicalState?: string;

  // Premarket
  premarketChecklist?: string;
  amAdgCycle?: string;

  // Goal & Narrative
  goal?: string;
  narrativeExpectedSetup?: string;
  worstCaseScenario?: string;
  whyTakeThisTrade?: string;

  // Execution
  executionRating: number; // 1-5
  forcedOrWaited?: string;

  // RMP (Risk Management Plan)
  rmpTimeframe?: string;
  rmpDirection?: string;
  rmpWaitConfirm?: string;

  // Mental Capital
  mentalCapitalRisk?: number;
  mentalCapitalComfortable?: boolean;

  // Feelings (checkboxes)
  feelingRelaxed?: boolean;
  feelingScared?: boolean;
  feelingRevenge?: boolean;
  feelingStressed?: boolean;
  feelingExcited?: boolean;
  feelingGood?: boolean;
  feelingConfident?: boolean;
  feelingBored?: boolean;
  feelingFomo?: boolean;
  feelingYolo?: boolean;
  feelingFurious?: boolean;

  // PCS
  expectedRR?: number;
  expectedRRisk?: number;
  achievedRR?: number;
  achievedRRisk?: number;

  // Exit
  exitSLTP?: string;
  exitBEPartial?: string;
  exitTrigger?: string;
  exitRMTF?: string;
  exitRVP?: string;
  exitSignalTriggered?: boolean;
  partialExit?: boolean;
  tookProfit?: boolean;
  optimumExit?: boolean;

  // Process Ratings (1-5)
  ratingNarrative?: number;
  ratingRMP?: number;
  ratingChecklist?: number;
  ratingExit?: number;
  ratingAdherence?: number;

  // Post-trade Reflection
  postTradeFeelings?: string;
  notes?: string;
  observations?: string;
  whatYouDidBest?: string;
  pcsNotes?: string;

  // Final Reflection
  fearGreed?: string;
  abundance?: string;
  doubtOverconfidence?: string;

  createdAt?: Date;
  updatedAt?: Date;
}

// ─── API Types ───────────────────────────────────────────────────────────────

export interface PaginationQuery {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface TradeFilterQuery extends PaginationQuery {
  pair?: string;
  session?: Session;
  direction?: Direction;
  status?: TradeStatus;
  strategyId?: string;
  startDate?: string;
  endDate?: string;
  isWin?: boolean;
  minR?: number;
  maxR?: number;
  assetClass?: AssetClass;
  search?: string;
  isArchived?: boolean;
  mistakeTags?: string;
  setupTags?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasMore: boolean;
  };
}

export interface DashboardSummary {
  totalTrades: number;
  winningTrades: number;
  losingTrades: number;
  winRate: number;
  totalPnL: number;
  totalR: number;
  profitFactor: number;
  expectancy: number;
  averageWin: number;
  averageLoss: number;
  maxDrawdown: number;
  consecutiveWins: number;
  consecutiveLosses: number;
  avgRR: number;
  sharpeRatio: number;
  recoveryFactor: number;
  bestPair: { pair: string; pnl: number } | null;
  worstPair: { pair: string; pnl: number } | null;
}

export interface EquityCurvePoint {
  date: string;
  equity: number;
  pnl: number;
  cumulativePnL: number;
}

export interface DrawdownData {
  date: string;
  drawdown: number;
  peak: number;
}

export interface PairPerformance {
  pair: string;
  totalTrades: number;
  wins: number;
  losses: number;
  winRate: number;
  totalPnL: number;
  totalR: number;
  avgRR: number;
}

export interface SessionPerformance {
  session: Session;
  totalTrades: number;
  wins: number;
  losses: number;
  winRate: number;
  totalPnL: number;
  totalR: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface JwtPayload {
  userId: string;
  email: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}