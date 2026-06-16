import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { Trade, Account } from '../models';
import {
  DashboardSummary,
  EquityCurvePoint,
  DrawdownData,
  PairPerformance,
  SessionPerformance,
} from '../types';

// ─── GET /api/analytics/dashboard ────────────────────────────────────────

export const getDashboard = async (req: Request, res: Response): Promise<void> => {
  const userId = req.user!.userId;
  const { accountId, startDate, endDate, days } = req.query;

  const match: Record<string, any> = {
    userId: new mongoose.Types.ObjectId(userId),
    isArchived: false,
  };

  if (accountId) {
    match.accountId = new mongoose.Types.ObjectId(accountId as string);
  }
  if (startDate || endDate || days) {
    match.openTime = {};
    if (startDate) match.openTime.$gte = new Date(startDate as string);
    if (endDate) match.openTime.$lte = new Date(endDate as string);
    if (days) {
      const since = new Date();
      since.setDate(since.getDate() - parseInt(days as string, 10));
      match.openTime.$gte = match.openTime.$gte || since;
    }
  }

  const pipeline = [
    { $match: match },
    {
      $group: {
        _id: null,
        totalTrades: { $sum: 1 },
        winningTrades: {
          $sum: {
            $cond: [{ $gt: ['$netPnL', 0] }, 1, 0],
          },
        },
        losingTrades: {
          $sum: {
            $cond: [{ $lt: ['$netPnL', 0] }, 1, 0],
          },
        },
        breakevenTrades: {
          $sum: {
            $cond: [
              {
                $and: [
                  { $eq: ['$netPnL', 0] },
                  { $in: ['$status', ['closed', 'partial', 'breakeven']] },
                ],
              },
              1,
              0,
            ],
          },
        },
        totalPnL: { $sum: { $ifNull: ['$netPnL', 0] } },
        totalR: { $sum: { $ifNull: ['$RMultiple', 0] } },
        totalWinPnL: {
          $sum: {
            $cond: [{ $gt: ['$netPnL', 0] }, '$netPnL', 0],
          },
        },
        totalLossPnL: {
          $sum: {
            $cond: [{ $lt: ['$netPnL', 0] }, '$netPnL', 0],
          },
        },
        totalGrossWin: {
          $sum: {
            $cond: [{ $gt: ['$netPnL', 0] }, { $ifNull: ['$netPnL', 0] }, 0],
          },
        },
        trades: {
          $push: {
            closeTime: '$closeTime',
            netPnL: '$netPnL',
            RMultiple: '$RMultiple',
            pair: '$pair',
          },
        },
      },
    },
  ];

  const [result] = await Trade.aggregate(pipeline);

  if (!result) {
    res.json({
      success: true,
      data: emptyDashboard(),
    });
    return;
  }

  const {
    totalTrades,
    winningTrades,
    losingTrades,
    breakevenTrades,
    totalPnL,
    totalR,
    totalWinPnL,
    totalLossPnL,
    trades,
  } = result;

  const winRate = totalTrades > 0 ? (winningTrades / totalTrades) * 100 : 0;
  const avgWin = winningTrades > 0 ? totalWinPnL / winningTrades : 0;
  const avgLoss = losingTrades > 0 ? Math.abs(totalLossPnL / losingTrades) : 0;
  const profitFactor =
    totalLossPnL !== 0
      ? Math.abs(totalWinPnL / (totalLossPnL || 1))
      : winningTrades > 0
        ? Infinity
        : 0;
  const avgRR = winningTrades > 0 ? calculateAverageRR(trades) : 0;
  const expectancy = totalTrades > 0 ? totalR / totalTrades : 0;
  const maxDD = calculateMaxDrawdown(trades);
  const { consecutiveWins, consecutiveLosses } = calculateConsecutive(trades);
  const sharpeRatio = calculateSharpeRatio(trades);
  const recoveryFactor = maxDD > 0 ? totalPnL / maxDD : totalPnL > 0 ? Infinity : 0;

  // Best/worst pairs
  const pairMap = new Map<string, number>();
  for (const t of trades) {
    const current = pairMap.get(t.pair) || 0;
    pairMap.set(t.pair, current + (t.netPnL || 0));
  }
  let bestPair: { pair: string; pnl: number } | null = null;
  let worstPair: { pair: string; pnl: number } | null = null;
  for (const [pair, pnl] of pairMap.entries()) {
    if (!bestPair || pnl > bestPair.pnl) bestPair = { pair, pnl };
    if (!worstPair || pnl < worstPair.pnl) worstPair = { pair, pnl };
  }

  const summary: DashboardSummary = {
    totalTrades,
    winningTrades,
    losingTrades: losingTrades + breakevenTrades,
    winRate: Math.round(winRate * 100) / 100,
    totalPnL: Math.round(totalPnL * 100) / 100,
    totalR: Math.round(totalR * 100) / 100,
    profitFactor: profitFactor === Infinity ? 999 : Math.round(profitFactor * 100) / 100,
    expectancy: Math.round(expectancy * 100) / 100,
    averageWin: Math.round(avgWin * 100) / 100,
    averageLoss: Math.round(avgLoss * 100) / 100,
    maxDrawdown: Math.round(maxDD * 100) / 100,
    consecutiveWins,
    consecutiveLosses,
    avgRR: Math.round(avgRR * 100) / 100,
    sharpeRatio: Math.round(sharpeRatio * 100) / 100,
    recoveryFactor:
      recoveryFactor === Infinity ? 999 : Math.round(recoveryFactor * 100) / 100,
    bestPair,
    worstPair,
  };

  res.json({ success: true, data: summary });
};

// ─── GET /api/analytics/equity-curve ─────────────────────────────────────

export const getEquityCurve = async (req: Request, res: Response): Promise<void> => {
  const userId = req.user!.userId;
  const { days } = req.query;

  const filter: Record<string, any> = {
    userId,
    isArchived: false,
    status: { $in: ['closed', 'partial', 'breakeven'] },
    netPnL: { $ne: null },
  };

  if (days) {
    const since = new Date();
    since.setDate(since.getDate() - parseInt(days as string, 10));
    filter.closeTime = { $gte: since };
  }

  const trades = await Trade.find(filter)
    .sort({ closeTime: 1 })
    .select('closeTime openTime netPnL grossPnL')
    .limit(2000)
    .lean();

  let cumulative = 0;
  const curve: EquityCurvePoint[] = trades.map((t) => {
    cumulative += t.netPnL || 0;
    return {
      date: (t.closeTime ?? t.openTime).toISOString().split('T')[0],
      equity: cumulative,
      pnl: t.netPnL || 0,
      cumulativePnL: cumulative,
    };
  });

  res.json({ success: true, data: curve });
};

// ─── GET /api/analytics/drawdown ─────────────────────────────────────────

export const getDrawdown = async (req: Request, res: Response): Promise<void> => {
  const userId = req.user!.userId;
  const { days } = req.query;

  const filter: Record<string, any> = {
    userId,
    isArchived: false,
    status: { $in: ['closed', 'partial', 'breakeven'] },
    netPnL: { $ne: null },
  };

  if (days) {
    const since = new Date();
    since.setDate(since.getDate() - parseInt(days as string, 10));
    filter.closeTime = { $gte: since };
  }

  const trades = await Trade.find(filter)
    .sort({ closeTime: 1 })
    .select('closeTime openTime netPnL')
    .limit(2000)
    .lean();

  let cumulative = 0;
  let peak = 0;
  const data: DrawdownData[] = trades.map((t) => {
    cumulative += t.netPnL || 0;
    if (cumulative > peak) peak = cumulative;
    const drawdown = peak > 0 ? ((peak - cumulative) / peak) * 100 : 0;
    return {
      date: (t.closeTime ?? t.openTime).toISOString().split('T')[0],
      drawdown: Math.round(drawdown * 100) / 100,
      peak: Math.round(peak * 100) / 100,
    };
  });

  res.json({ success: true, data });
};

// ─── GET /api/analytics/pairs ────────────────────────────────────────────

export const getPairPerformance = async (req: Request, res: Response): Promise<void> => {
  const userId = req.user!.userId;

  const pipeline = [
    {
      $match: {
        userId: new mongoose.Types.ObjectId(userId),
        isArchived: false,
        status: { $in: ['closed', 'partial', 'breakeven'] },
      },
    },
    {
      $group: {
        _id: '$pair',
        totalTrades: { $sum: 1 },
        wins: {
          $sum: { $cond: [{ $gt: ['$netPnL', 0] }, 1, 0] },
        },
        losses: {
          $sum: { $cond: [{ $lt: ['$netPnL', 0] }, 1, 0] },
        },
        totalPnL: { $sum: { $ifNull: ['$netPnL', 0] } },
        totalR: { $sum: { $ifNull: ['$RMultiple', 0] } },
        totalWinPnL: {
          $sum: { $cond: [{ $gt: ['$netPnL', 0] }, '$netPnL', 0] },
        },
      },
    },
    { $sort: { totalPnL: -1 as const } },
  ] as const;

  const results = await Trade.aggregate(pipeline as any);

  const data: PairPerformance[] = results.map((r) => ({
    pair: r._id,
    totalTrades: r.totalTrades,
    wins: r.wins,
    losses: r.losses,
    winRate: r.totalTrades > 0 ? Math.round((r.wins / r.totalTrades) * 10000) / 100 : 0,
    totalPnL: Math.round(r.totalPnL * 100) / 100,
    totalR: Math.round(r.totalR * 100) / 100,
    avgRR: r.wins > 0 ? Math.round((r.totalWinPnL / r.wins) * 100) / 100 : 0,
  }));

  res.json({ success: true, data });
};

// ─── GET /api/analytics/sessions ─────────────────────────────────────────

export const getSessionPerformance = async (req: Request, res: Response): Promise<void> => {
  const userId = req.user!.userId;

  const pipeline = [
    {
      $match: {
        userId: new mongoose.Types.ObjectId(userId),
        isArchived: false,
        status: { $in: ['closed', 'partial', 'breakeven'] },
      },
    },
    {
      $group: {
        _id: '$session',
        totalTrades: { $sum: 1 },
        wins: {
          $sum: { $cond: [{ $gt: ['$netPnL', 0] }, 1, 0] },
        },
        losses: {
          $sum: { $cond: [{ $lt: ['$netPnL', 0] }, 1, 0] },
        },
        totalPnL: { $sum: { $ifNull: ['$netPnL', 0] } },
        totalR: { $sum: { $ifNull: ['$RMultiple', 0] } },
      },
    },
    { $sort: { totalPnL: -1 as const } },
  ] as const;

  const results = await Trade.aggregate(pipeline as any);

  const data: SessionPerformance[] = results.map((r) => ({
    session: r._id,
    totalTrades: r.totalTrades,
    wins: r.wins,
    losses: r.losses,
    winRate: r.totalTrades > 0 ? Math.round((r.wins / r.totalTrades) * 10000) / 100 : 0,
    totalPnL: Math.round(r.totalPnL * 100) / 100,
    totalR: Math.round(r.totalR * 100) / 100,
  }));

  res.json({ success: true, data });
};

// ─── GET /api/analytics/r-distribution ───────────────────────────────────

export const getRDistribution = async (req: Request, res: Response): Promise<void> => {
  const userId = req.user!.userId;

  const trades = await Trade.find({
    userId,
    isArchived: false,
    status: { $in: ['closed', 'partial', 'breakeven'] },
    RMultiple: { $ne: null },
  })
    .select('RMultiple netPnL')
    .limit(5000)
    .lean();

  const buckets = [
    { label: '< -3R', min: -Infinity, max: -3 },
    { label: '-3R to -2R', min: -3, max: -2 },
    { label: '-2R to -1R', min: -2, max: -1 },
    { label: '-1R to 0R', min: -1, max: 0 },
    { label: '0R to 1R', min: 0, max: 1 },
    { label: '1R to 2R', min: 1, max: 2 },
    { label: '2R to 3R', min: 2, max: 3 },
    { label: '3R+', min: 3, max: Infinity },
  ];

  const distribution = buckets.map((bucket) => {
    const count = trades.filter((t) => {
      const r = t.RMultiple || 0;
      if (bucket.max === Infinity) return r >= bucket.min;
      if (bucket.min === -Infinity) return r < bucket.max;
      return r >= bucket.min && r < bucket.max;
    }).length;
    return { label: bucket.label, count };
  });

  res.json({ success: true, data: distribution });
};

// ─── Helper Functions ─────────────────────────────────────────────────────

function emptyDashboard(): DashboardSummary {
  return {
    totalTrades: 0,
    winningTrades: 0,
    losingTrades: 0,
    winRate: 0,
    totalPnL: 0,
    totalR: 0,
    profitFactor: 0,
    expectancy: 0,
    averageWin: 0,
    averageLoss: 0,
    maxDrawdown: 0,
    consecutiveWins: 0,
    consecutiveLosses: 0,
    avgRR: 0,
    sharpeRatio: 0,
    recoveryFactor: 0,
    bestPair: null,
    worstPair: null,
  };
}

function calculateMaxDrawdown(trades: any[]): number {
  const sorted = [...trades]
    .filter((t) => t.closeTime)
    .sort((a, b) => new Date(a.closeTime).getTime() - new Date(b.closeTime).getTime());

  let cumulative = 0;
  let peak = 0;
  let maxDrawdown = 0;

  for (const t of sorted) {
    cumulative += t.netPnL || 0;
    if (cumulative > peak) peak = cumulative;
    const dd = peak > 0 ? peak - cumulative : 0;
    if (dd > maxDrawdown) maxDrawdown = dd;
  }

  return maxDrawdown;
}

function calculateConsecutive(trades: any[]): {
  consecutiveWins: number;
  consecutiveLosses: number;
} {
  const sorted = [...trades]
    .filter((t) => t.closeTime)
    .sort((a, b) => new Date(a.closeTime).getTime() - new Date(b.closeTime).getTime());

  let maxConsecWins = 0;
  let maxConsecLosses = 0;
  let currentWins = 0;
  let currentLosses = 0;

  for (const t of sorted) {
    if ((t.netPnL || 0) > 0) {
      currentWins++;
      currentLosses = 0;
      if (currentWins > maxConsecWins) maxConsecWins = currentWins;
    } else if ((t.netPnL || 0) < 0) {
      currentLosses++;
      currentWins = 0;
      if (currentLosses > maxConsecLosses) maxConsecLosses = currentLosses;
    }
    // Breakeven doesn't reset streaks
  }

  return { consecutiveWins: maxConsecWins, consecutiveLosses: maxConsecLosses };
}

function calculateAverageRR(trades: any[]): number {
  const winning = trades.filter((t) => (t.netPnL || 0) > 0);
  if (winning.length === 0) return 0;
  const totalRR = winning.reduce((sum, t) => sum + (t.RMultiple || 0), 0);
  return totalRR / winning.length;
}

function calculateSharpeRatio(trades: any[]): number {
  const closedTrades = trades.filter((t) => t.netPnL != null);
  if (closedTrades.length < 2) return 0;

  const returns = closedTrades.map((t) => t.netPnL);
  const mean = returns.reduce((a, b) => a + b, 0) / returns.length;
  const variance =
    returns.reduce((sum, r) => sum + Math.pow(r - mean, 2), 0) / (returns.length - 1);
  const stdDev = Math.sqrt(variance);

  return stdDev !== 0 ? mean / stdDev : 0;
}