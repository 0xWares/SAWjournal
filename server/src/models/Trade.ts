import mongoose, { Schema } from 'mongoose';
import {
  ITrade,
  AssetClass,
  Direction,
  TradeStatus,
  TradeType,
  Session,
  TrendDirection,
  MarketCondition,
  Timeframe,
  ConfidenceLevel,
  MoodLevel,
  EmotionalState,
} from '../types';

const screenshotSchema = new Schema(
  {
    type: {
      type: String,
      enum: ['before', 'after', 'analysis'],
      required: true,
    },
    title: { type: String, required: true, trim: true },
    url: { type: String, required: true },
    notes: { type: String, default: '' },
  },
  { _id: false }
);

const tradeSchema = new Schema<ITrade>(
  {
    // ─── Identity ───────────────────────────────────────────────────
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    accountId: {
      type: Schema.Types.ObjectId,
      ref: 'Account',
      default: null,
      index: true,
    },
    strategyId: {
      type: Schema.Types.ObjectId,
      ref: 'Strategy',
      default: null,
    },

    // ─── Trade Basics ───────────────────────────────────────────────
    pair: {
      type: String,
      required: [true, 'Trading pair is required'],
      uppercase: true,
      trim: true,
    },
    assetClass: {
      type: String,
      enum: Object.values(AssetClass),
      required: true,
    },
    direction: {
      type: String,
      enum: Object.values(Direction),
      required: true,
    },
    status: {
      type: String,
      enum: Object.values(TradeStatus),
      default: TradeStatus.OPEN,
    },
    tradeType: {
      type: String,
      enum: Object.values(TradeType),
      default: TradeType.MARKET,
    },

    // ─── Price Data ─────────────────────────────────────────────────
    entryPrice: {
      type: Number,
      required: [true, 'Entry price is required'],
      min: 0,
    },
    exitPrice: { type: Number, default: null },
    stopLoss: { type: Number, default: null },
    takeProfit: { type: Number, default: null },
    partialExitPrice: { type: Number, default: null },
    partialExitSize: { type: Number, default: null },

    // ─── Risk Data ──────────────────────────────────────────────────
    lotSize: {
      type: Number,
      required: true,
      min: 0,
    },
    leverage: { type: Number, default: null },
    riskPercent: { type: Number, default: null, min: 0 },
    riskAmount: { type: Number, default: null },
    rewardAmount: { type: Number, default: null },
    RR: { type: Number, default: null },
    RMultiple: { type: Number, default: null },

    // ─── PnL ────────────────────────────────────────────────────────
    grossPnL: { type: Number, default: null },
    netPnL: { type: Number, default: null },
    pnlPercent: { type: Number, default: null },
    pnlPips: { type: Number, default: null },

    // ─── Execution ──────────────────────────────────────────────────
    spread: { type: Number, default: null },
    commission: { type: Number, default: null },
    slippage: { type: Number, default: null },
    swapFee: { type: Number, default: null },

    // ─── Session ────────────────────────────────────────────────────
    session: {
      type: String,
      enum: Object.values(Session),
      required: true,
    },
    tradeDuration: { type: Number, default: null },
    openTime: { type: Date, required: true, default: Date.now },
    closeTime: { type: Date, default: null },
    entryTimeframe: {
      type: String,
      enum: Object.values(Timeframe),
      default: null,
    },
    higherTimeframe: {
      type: String,
      enum: Object.values(Timeframe),
      default: null,
    },

    // ─── Market Context ─────────────────────────────────────────────
    trendDirection: {
      type: String,
      enum: Object.values(TrendDirection),
      default: null,
    },
    marketCondition: {
      type: String,
      enum: Object.values(MarketCondition),
      default: null,
    },
    HTFBias: {
      type: String,
      enum: Object.values(Direction),
      default: null,
    },
    liquidityContext: { type: String, default: '' },
    marketStructure: { type: String, default: '' },

    // ─── Psychology ─────────────────────────────────────────────────
    confidenceScore: {
      type: Number,
      enum: Object.values(ConfidenceLevel).filter((v) => typeof v === 'number'),
      default: null,
    },
    disciplineScore: {
      type: Number,
      enum: Object.values(ConfidenceLevel).filter((v) => typeof v === 'number'),
      default: null,
    },
    fatigueLevel: {
      type: Number,
      enum: Object.values(MoodLevel).filter((v) => typeof v === 'number'),
      default: null,
    },
    emotionalStatePre: {
      type: String,
      enum: Object.values(EmotionalState),
      default: null,
    },
    emotionalStatePost: {
      type: String,
      enum: Object.values(EmotionalState),
      default: null,
    },
    revengeTrade: { type: Boolean, default: false },
    FOMOTrade: { type: Boolean, default: false },
    hesitationTrade: { type: Boolean, default: false },
    followedPlan: { type: Boolean, default: null },

    // ─── Tags ───────────────────────────────────────────────────────
    strategyTags: { type: [String], default: [] },
    setupTags: { type: [String], default: [] },
    mistakeTags: { type: [String], default: [] },
    psychologyTags: { type: [String], default: [] },

    // ─── Notes ──────────────────────────────────────────────────────
    executionNotes: { type: String, default: '' },
    reflectionNotes: { type: String, default: '' },
    lessonsLearned: { type: String, default: '' },

    // ─── Screenshots ────────────────────────────────────────────────
    screenshots: { type: [screenshotSchema], default: [] },

    // ─── Checklist ──────────────────────────────────────────────────
    checklist: {
      type: Schema.Types.Mixed,
      default: {},
    },

    // ─── Meta ───────────────────────────────────────────────────────
    isArchived: { type: Boolean, default: false },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret: Record<string, unknown>) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

// ─── Compound Indexes ──────────────────────────────────────────────────

tradeSchema.index({ userId: 1, pair: 1 });
tradeSchema.index({ userId: 1, session: 1 });
tradeSchema.index({ userId: 1, direction: 1 });
tradeSchema.index({ userId: 1, status: 1 });
tradeSchema.index({ userId: 1, openTime: -1 });
tradeSchema.index({ userId: 1, 'strategyTags': 1 });
tradeSchema.index({ userId: 1, 'setupTags': 1 });
tradeSchema.index({ userId: 1, 'mistakeTags': 1 });
tradeSchema.index({ userId: 1, isArchived: 1 });
tradeSchema.index({ userId: 1, accountId: 1 });
tradeSchema.index({ userId: 1, isArchived: 1, status: 1, closeTime: 1 });
tradeSchema.index({ userId: 1, isArchived: 1, status: 1, netPnL: 1 });
tradeSchema.index({ userId: 1, isArchived: 1, RMultiple: 1 });
tradeSchema.index({ userId: 1, closeTime: 1, netPnL: 1 });
// Text index for search
tradeSchema.index({ pair: 'text', executionNotes: 'text', reflectionNotes: 'text' });

export const Trade = mongoose.model<ITrade>('Trade', tradeSchema);