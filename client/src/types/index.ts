// ─── Enums ──────────────────────────────────────────────────────────────────

export enum AssetClass {
  FOREX = "forex",
  CRYPTO = "crypto",
  INDICES = "indices",
  COMMODITIES = "commodities",
  EQUITIES = "equities",
}

export enum Direction {
  LONG = "long",
  SHORT = "short",
}

export enum TradeStatus {
  OPEN = "open",
  CLOSED = "closed",
  PARTIAL = "partial",
  CANCELLED = "cancelled",
}

export enum TradeOutcome {
  WIN = "win",
  LOSS = "loss",
  BREAKEVEN = "breakeven",
  PENDING = "pending",
}

export enum Session {
  ASIAN = "asian",
  LONDON = "london",
  NEW_YORK = "new_york",
  LONDON_NY_OVERLAP = "london_ny_overlap",
  ASIAN_LONDON_OVERLAP = "asian_london_overlap",
  OTHER = "other",
}

export enum TradeType {
  MARKET = "market",
  LIMIT = "limit",
  STOP = "stop",
}

export enum TrendDirection {
  UPTREND = "uptrend",
  DOWNTREND = "downtrend",
  RANGING = "ranging",
  UNKNOWN = "unknown",
}

export enum MarketCondition {
  TRENDING = "trending",
  RANGING = "ranging",
  BREAKOUT = "breakout",
  CHOPPY = "choppy",
  HIGH_VOLATILITY = "high_volatility",
  LOW_VOLATILITY = "low_volatility",
}

export enum EmotionalState {
  NEUTRAL = "neutral",
  CONFIDENT = "confident",
  FEARFUL = "fearful",
  GREEDY = "greedy",
  ANXIOUS = "anxious",
  IMPATIENT = "impatient",
  DISCIPLINED = "disciplined",
  FRUSTRATED = "frustrated",
  REVENGE = "revenge",
  OVERTRADING = "overtrading",
}

export enum ChecklistItemStatus {
  PASS = "pass",
  FAIL = "fail",
  SKIP = "skip",
}

export enum AccountType {
  LIVE = "live",
  DEMO = "demo",
  PROP_FIRM = "prop_firm",
}

export enum PropFirmStage {
  CHALLENGE = "challenge",
  VERIFICATION = "verification",
  FUNDED = "funded",
}

// ─── Interfaces ─────────────────────────────────────────────────────────────

export interface Screenshot {
  type: "before" | "after" | "analysis";
  title: string;
  url: string;
  notes?: string;
}

export interface StrategyChecklistItem {
  key: string;
  label: string;
}

export interface Trade {
  _id: string;
  user: string;
  accountId?: string;
  strategyId?: string;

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
  tradeDuration?: number;
  openTime: Date | string;
  closeTime?: Date | string;
  entryTimeframe?: string;
  higherTimeframe?: string;

  // Market Context
  trendDirection?: TrendDirection;
  marketCondition?: MarketCondition;
  HTFBias?: Direction;
  liquidityContext?: string;
  marketStructure?: string;

  // Psychology
  confidenceScore?: number;
  disciplineScore?: number;
  fatigueLevel?: number;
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
  screenshots: Screenshot[];

  // Checklist
  checklist?: Record<string, boolean>;

  // Meta
  isArchived: boolean;
  createdAt: Date | string;
  updatedAt: Date | string;
}

export interface User {
  _id: string;
  email: string;
  fullName: string;
  avatar?: string;
  timezone?: string;
  preferredCurrency?: string;
  preferences?: UserPreferences;
  createdAt: Date | string;
  updatedAt: Date | string;
}

export interface UserPreferences {
  theme?: string;
  defaultAccount?: string;
}

export interface Account {
  _id: string;
  userId: string;
  brokerName: string;
  accountName: string;
  accountType: AccountType;
  balance: number;
  equity: number;
  baseCurrency: string;
  propFirmStage?: PropFirmStage;
  startDate?: Date | string;
  isActive: boolean;
  createdAt: Date | string;
  updatedAt: Date | string;
}

export interface Strategy {
  _id: string;
  userId: string;
  name: string;
  description?: string;
  setupRules?: string;
  entryRules?: string;
  exitRules?: string;
  checklist: StrategyChecklistItem[];
  screenshots: Screenshot[];
  notes?: string;
  tags: string[];
  isActive: boolean;
  totalTrades?: number;
  winRate?: number;
  avgRR?: number;
  createdAt: Date | string;
  updatedAt: Date | string;
}

export interface JournalEntry {
  _id: string;
  userId: string;
  date: Date | string;

  // Trade Info
  trader?: string;
  pair: string;
  sessionTime?: string;

  // Emotional & Physical State
  stateOfMind?: string;
  energyLevel: number;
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
  executionRating: number;
  forcedOrWaited?: string;

  // RMP
  rmpTimeframe?: string;
  rmpDirection?: string;
  rmpWaitConfirm?: string;

  // Mental Capital
  mentalCapitalRisk?: number;
  mentalCapitalComfortable?: boolean;

  // Feelings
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

  // Process Ratings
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

  createdAt: Date | string;
  updatedAt: Date | string;
}

// ─── Analytics ──────────────────────────────────────────────────────────────

export interface DashboardSummary {
  totalTrades: number;
  winningTrades: number;
  losingTrades: number;
  totalPnL: number;
  totalR: number;
  winRate: number;
  profitFactor: number;
  expectancy: number;
  averageWin: number;
  averageLoss: number;
  maxDrawdown: number;
  consecutiveWins: number;
  consecutiveLosses: number;
  sharpeRatio: number;
  recoveryFactor: number;
  bestPair: { pair: string; pnl: number } | null;
  worstPair: { pair: string; pnl: number } | null;
  avgRR: number;
}

export interface EquityCurvePoint {
  date: string;
  cumulativePnL: number;
  equity: number;
}

export interface DrawdownPeriod {
  start: string;
  end: string;
  drawdown: number;
  drawdownPercent: number;
  daysToRecover: number;
}

export interface PairPerformance {
  pair: string;
  totalTrades: number;
  winRate: number;
  totalPnL: number;
  avgRR: number;
  profitFactor: number;
}

export interface SessionPerformance {
  session: Session;
  totalTrades: number;
  winRate: number;
  totalPnL: number;
  avgRR: number;
}

export interface RDistribution {
  range: string;
  count: number;
  label: string;
}

// ─── API ────────────────────────────────────────────────────────────────────

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export interface ApiError {
  success: false;
  message: string;
  errors?: Record<string, string[]>;
}

// ─── Query Filters ─────────────────────────────────────────────────────────

export interface TradeFilters {
  page?: number;
  limit?: number;
  sort?: string;
  order?: "asc" | "desc";
  search?: string;
  pair?: string;
  session?: Session;
  direction?: Direction;
  status?: TradeStatus;
  outcome?: TradeOutcome;
  assetClass?: AssetClass;
  strategyId?: string;
  tags?: string[];
  startDate?: string;
  endDate?: string;
  minR?: number;
  maxR?: number;
  isArchived?: boolean;
}

export interface JournalFilters {
  page?: number;
  limit?: number;
  startDate?: string;
  endDate?: string;
}