import { z } from 'zod';
import {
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

const screenshotSchema = z.object({
  type: z.enum(['before', 'after', 'analysis']),
  title: z.string().min(1, 'Title is required'),
  url: z.string().url('Must be a valid URL'),
  notes: z.string().optional(),
});

const checklistSchema = z.record(z.boolean()).optional();

export const createTradeSchema = z.object({
  // Identity
  accountId: z.string().optional(),
  strategyId: z.string().optional().nullable(),

  // Trade Basics
  pair: z.string().min(1, 'Trading pair is required').toUpperCase().trim(),
  assetClass: z.nativeEnum(AssetClass),
  direction: z.nativeEnum(Direction),
  status: z.nativeEnum(TradeStatus).optional(),
  tradeType: z.nativeEnum(TradeType).optional(),

  // Price Data
  entryPrice: z.number().positive('Entry price must be positive'),
  exitPrice: z.number().positive().optional().nullable(),
  stopLoss: z.number().positive().optional().nullable(),
  takeProfit: z.number().positive().optional().nullable(),
  partialExitPrice: z.number().positive().optional().nullable(),
  partialExitSize: z.number().positive().optional().nullable(),

  // Risk Data
  lotSize: z.number().positive('Lot size must be positive'),
  leverage: z.number().positive().optional().nullable(),
  riskPercent: z.number().min(0).max(100).optional().nullable(),
  riskAmount: z.number().optional().nullable(),
  rewardAmount: z.number().optional().nullable(),
  RR: z.number().optional().nullable(),
  RMultiple: z.number().optional().nullable(),

  // PnL
  grossPnL: z.number().optional().nullable(),
  netPnL: z.number().optional().nullable(),
  pnlPercent: z.number().optional().nullable(),
  pnlPips: z.number().optional().nullable(),

  // Execution
  spread: z.number().min(0).optional().nullable(),
  commission: z.number().optional().nullable(),
  slippage: z.number().optional().nullable(),
  swapFee: z.number().optional().nullable(),

  // Session
  session: z.nativeEnum(Session),
  tradeDuration: z.number().int().min(0).optional().nullable(),
  openTime: z.string().refine(
    (val) => val.length > 0 && !isNaN(Date.parse(val)),
    { message: 'Invalid open time' }
  ),
  closeTime: z.string().refine(
    (val) => val === '' || !isNaN(Date.parse(val)),
    { message: 'Invalid close time' }
  ).optional().nullable(),
  entryTimeframe: z.nativeEnum(Timeframe).optional().nullable(),
  higherTimeframe: z.nativeEnum(Timeframe).optional().nullable(),

  // Market Context
  trendDirection: z.nativeEnum(TrendDirection).optional().nullable(),
  marketCondition: z.nativeEnum(MarketCondition).optional().nullable(),
  HTFBias: z.nativeEnum(Direction).optional().nullable(),
  liquidityContext: z.string().optional(),
  marketStructure: z.string().optional(),

  // Psychology
  confidenceScore: z.number().int().min(1).max(5).optional().nullable(),
  disciplineScore: z.number().int().min(1).max(5).optional().nullable(),
  fatigueLevel: z.number().int().min(1).max(5).optional().nullable(),
  emotionalStatePre: z.nativeEnum(EmotionalState).optional().nullable(),
  emotionalStatePost: z.nativeEnum(EmotionalState).optional().nullable(),
  revengeTrade: z.boolean().optional(),
  FOMOTrade: z.boolean().optional(),
  hesitationTrade: z.boolean().optional(),
  followedPlan: z.boolean().optional().nullable(),

  // Tags
  strategyTags: z.array(z.string()).optional(),
  setupTags: z.array(z.string()).optional(),
  mistakeTags: z.array(z.string()).optional(),
  psychologyTags: z.array(z.string()).optional(),

  // Notes
  executionNotes: z.string().optional(),
  reflectionNotes: z.string().optional(),
  lessonsLearned: z.string().optional(),

  // Screenshots
  screenshots: z.array(screenshotSchema).optional(),

  // Checklist
  checklist: checklistSchema,

  // Meta
  isArchived: z.boolean().optional(),
});

export const updateTradeSchema = createTradeSchema.partial();

export type CreateTradeInput = z.infer<typeof createTradeSchema>;
export type UpdateTradeInput = z.infer<typeof updateTradeSchema>;

/**
 * Strip empty string values from the request body so they pass
 * optional/nullable validators (nativeEnum, number, etc.).
 * Only applied at the top-level; nested objects not affected.
 */
export function prepareTradeBody(body: Record<string, unknown>): Record<string, unknown> {
  const cleaned: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(body)) {
    if (value === '') {
      // omit empty strings entirely for nullable optional fields
      continue;
    }
    cleaned[key] = value;
  }
  return cleaned;
}