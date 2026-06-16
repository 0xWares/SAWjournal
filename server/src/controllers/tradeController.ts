import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { Trade } from '../models';
import { createTradeSchema, updateTradeSchema, prepareTradeBody } from '../validators/trade';
import { TradeFilterQuery } from '../types';

// ─── POST /api/trades ────────────────────────────────────────────────────

export const createTrade = async (req: Request, res: Response): Promise<void> => {
  const cleaned = prepareTradeBody(req.body);
  const validation = createTradeSchema.safeParse(cleaned);
  if (!validation.success) {
    const fieldErrors = validation.error.flatten().fieldErrors;
    console.log("Trade validation failed:", JSON.stringify(fieldErrors, null, 2));
    console.log("Received body keys:", Object.keys(req.body));
    res.status(400).json({
      success: false,
      error: 'Validation failed',
      details: fieldErrors,
    });
    return;
  }

  const tradeData = {
    ...validation.data,
    userId: req.user!.userId,
    openTime: validation.data.openTime
      ? new Date(validation.data.openTime)
      : new Date(),
    closeTime: validation.data.closeTime
      ? new Date(validation.data.closeTime)
      : undefined,
  };

  const trade = await Trade.create(tradeData);

  res.status(201).json({
    success: true,
    data: trade.toJSON(),
    message: 'Trade created successfully',
  });
};

// ─── GET /api/trades ─────────────────────────────────────────────────────

export const getTrades = async (req: Request, res: Response): Promise<void> => {
  const {
    page = '1',
    limit = '20',
    sortBy = 'openTime',
    sortOrder = 'desc',
    pair,
    session,
    direction,
    status,
    strategyId,
    startDate,
    endDate,
    isWin,
    minR,
    maxR,
    assetClass,
    search,
    isArchived,
    mistakeTags,
    setupTags,
    strategyTags,
  } = req.query as Record<string, string>;

  const pageNum = Math.max(1, parseInt(page, 10));
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10)));

  // Build filter
  const filter: Record<string, any> = { userId: req.user!.userId };

  // Default: exclude archived trades unless explicitly requested
  if (isArchived === 'true') {
    filter.isArchived = true;
  } else if (isArchived !== 'all') {
    filter.isArchived = false;
  }

  if (pair) {
    filter.pair = pair.toUpperCase();
  }

  if (session) {
    filter.session = session;
  }

  if (direction) {
    filter.direction = direction;
  }

  if (status) {
    filter.status = status;
  }

  if (strategyId) {
    filter.strategyId = strategyId;
  }

  if (assetClass) {
    filter.assetClass = assetClass;
  }

  if (startDate || endDate) {
    filter.openTime = {};
    if (startDate) filter.openTime.$gte = new Date(startDate);
    if (endDate) filter.openTime.$lte = new Date(endDate);
  }

  // Win/Loss filter — closed trades only
  if (isWin === 'true') {
    filter.status = { $in: ['closed', 'partial', 'breakeven'] };
    filter.netPnL = { $gt: 0 };
  } else if (isWin === 'false') {
    filter.status = { $in: ['closed', 'partial', 'breakeven'] };
    filter.netPnL = { $lt: 0 };
  }

  // R Multiple range
  if (minR || maxR) {
    filter.RMultiple = {};
    if (minR) filter.RMultiple.$gte = parseFloat(minR);
    if (maxR) filter.RMultiple.$lte = parseFloat(maxR);
  }

  // Tags
  if (mistakeTags) {
    filter.mistakeTags = { $in: mistakeTags.split(',') };
  }
  if (setupTags) {
    filter.setupTags = { $in: setupTags.split(',') };
  }
  if (strategyTags) {
    filter.strategyTags = { $in: strategyTags.split(',') };
  }

  // Text search
  if (search) {
    const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = [
      { pair: { $regex: `^${escaped.toUpperCase()}` } },
      { executionNotes: { $regex: escaped, $options: 'i' } },
      { reflectionNotes: { $regex: escaped, $options: 'i' } },
    ];
  }

  // Sort
  const sort: Record<string, 1 | -1> = {
    [sortBy]: sortOrder === 'asc' ? 1 : -1,
  };

  const [trades, total] = await Promise.all([
    Trade.find(filter)
      .sort(sort)
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .populate('accountId', 'accountName brokerName accountType')
      .populate('strategyId', 'name')
      .lean(),
    Trade.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: trades,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum),
      hasMore: pageNum * limitNum < total,
    },
  });
};

// ─── GET /api/trades/:id ─────────────────────────────────────────────────

export const getTrade = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    res.status(400).json({ success: false, error: 'Invalid trade ID' });
    return;
  }

  const trade = await Trade.findOne({ _id: id, userId: req.user!.userId })
    .populate('accountId', 'accountName brokerName accountType')
    .populate('strategyId', 'name');

  if (!trade) {
    res.status(404).json({ success: false, error: 'Trade not found' });
    return;
  }

  res.json({ success: true, data: trade.toJSON() });
};

// ─── PATCH /api/trades/:id ───────────────────────────────────────────────

export const updateTrade = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    res.status(400).json({ success: false, error: 'Invalid trade ID' });
    return;
  }

  const cleaned = prepareTradeBody(req.body);
  const validation = updateTradeSchema.safeParse(cleaned);
  if (!validation.success) {
    res.status(400).json({
      success: false,
      error: 'Validation failed',
      details: validation.error.flatten().fieldErrors,
    });
    return;
  }

  const updateData: Record<string, any> = { ...validation.data };

  // Convert date strings to Date objects
  if (updateData.openTime) updateData.openTime = new Date(updateData.openTime);
  if (updateData.closeTime) updateData.closeTime = new Date(updateData.closeTime);

  const trade = await Trade.findOneAndUpdate(
    { _id: id, userId: req.user!.userId },
    { $set: updateData },
    { new: true, runValidators: true }
  );

  if (!trade) {
    res.status(404).json({ success: false, error: 'Trade not found' });
    return;
  }

  res.json({
    success: true,
    data: trade.toJSON(),
    message: 'Trade updated successfully',
  });
};

// ─── DELETE /api/trades/:id ──────────────────────────────────────────────

export const deleteTrade = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    res.status(400).json({ success: false, error: 'Invalid trade ID' });
    return;
  }

  const trade = await Trade.findOneAndDelete({
    _id: id,
    userId: req.user!.userId,
  });

  if (!trade) {
    res.status(404).json({ success: false, error: 'Trade not found' });
    return;
  }

  res.json({ success: true, message: 'Trade deleted successfully' });
};

// ─── POST /api/trades/:id/duplicate ──────────────────────────────────────

export const duplicateTrade = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    res.status(400).json({ success: false, error: 'Invalid trade ID' });
    return;
  }

  const original = await Trade.findOne({ _id: id, userId: req.user!.userId });
  if (!original) {
    res.status(404).json({ success: false, error: 'Trade not found' });
    return;
  }

  const tradeData = original.toObject() as unknown as Record<string, unknown>;
  delete tradeData._id;
  delete tradeData.createdAt;
  delete tradeData.updatedAt;
  delete tradeData.__v;

  // Reset some fields for the duplicate
  tradeData.isArchived = false;

  const duplicate = await Trade.create(tradeData);

  res.status(201).json({
    success: true,
    data: duplicate.toJSON(),
    message: 'Trade duplicated successfully',
  });
};

// ─── PATCH /api/trades/:id/archive ───────────────────────────────────────

export const toggleArchive = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    res.status(400).json({ success: false, error: 'Invalid trade ID' });
    return;
  }

  const trade = await Trade.findOne({ _id: id, userId: req.user!.userId });
  if (!trade) {
    res.status(404).json({ success: false, error: 'Trade not found' });
    return;
  }

  trade.isArchived = !trade.isArchived;
  await trade.save();

  res.json({
    success: true,
    data: trade.toJSON(),
    message: trade.isArchived ? 'Trade archived' : 'Trade unarchived',
  });
};