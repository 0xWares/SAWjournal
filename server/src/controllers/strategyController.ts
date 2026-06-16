import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { Strategy } from '../models';
import { z } from 'zod';

const createStrategySchema = z.object({
  name: z.string().min(1, 'Name is required').max(100),
  description: z.string().optional(),
  setupRules: z.string().optional(),
  entryRules: z.string().optional(),
  exitRules: z.string().optional(),
  checklist: z
    .array(
      z.object({
        key: z.string(),
        label: z.string(),
      })
    )
    .optional(),
  screenshots: z
    .array(
      z.object({
        type: z.enum(['before', 'after', 'analysis']),
        title: z.string(),
        url: z.string().url(),
        notes: z.string().optional(),
      })
    )
    .optional(),
  notes: z.string().optional(),
  tags: z.array(z.string()).optional(),
  isActive: z.boolean().optional(),
});

const updateStrategySchema = createStrategySchema.partial();

// ─── POST /api/strategies ────────────────────────────────────────────────

export const createStrategy = async (req: Request, res: Response): Promise<void> => {
  const validation = createStrategySchema.safeParse(req.body);
  if (!validation.success) {
    res.status(400).json({
      success: false,
      error: 'Validation failed',
      details: validation.error.flatten().fieldErrors,
    });
    return;
  }

  const strategy = await Strategy.create({
    ...validation.data,
    userId: req.user!.userId,
  });

  res.status(201).json({ success: true, data: strategy.toJSON() });
};

// ─── GET /api/strategies ─────────────────────────────────────────────────

export const getStrategies = async (req: Request, res: Response): Promise<void> => {
  const strategies = await Strategy.find({ userId: req.user!.userId })
    .sort({ updatedAt: -1 })
    .lean();

  res.json({ success: true, data: strategies });
};

// ─── GET /api/strategies/:id ─────────────────────────────────────────────

export const getStrategy = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    res.status(400).json({ success: false, error: 'Invalid ID' });
    return;
  }

  const strategy = await Strategy.findOne({ _id: id, userId: req.user!.userId });
  if (!strategy) {
    res.status(404).json({ success: false, error: 'Strategy not found' });
    return;
  }

  res.json({ success: true, data: strategy.toJSON() });
};

// ─── PATCH /api/strategies/:id ───────────────────────────────────────────

export const updateStrategy = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    res.status(400).json({ success: false, error: 'Invalid ID' });
    return;
  }

  const validation = updateStrategySchema.safeParse(req.body);
  if (!validation.success) {
    res.status(400).json({
      success: false,
      error: 'Validation failed',
      details: validation.error.flatten().fieldErrors,
    });
    return;
  }

  const strategy = await Strategy.findOneAndUpdate(
    { _id: id, userId: req.user!.userId },
    { $set: validation.data },
    { new: true, runValidators: true }
  );

  if (!strategy) {
    res.status(404).json({ success: false, error: 'Strategy not found' });
    return;
  }

  res.json({ success: true, data: strategy.toJSON() });
};

// ─── DELETE /api/strategies/:id ──────────────────────────────────────────

export const deleteStrategy = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    res.status(400).json({ success: false, error: 'Invalid ID' });
    return;
  }

  const strategy = await Strategy.findOneAndDelete({ _id: id, userId: req.user!.userId });
  if (!strategy) {
    res.status(404).json({ success: false, error: 'Strategy not found' });
    return;
  }

  res.json({ success: true, message: 'Strategy deleted' });
};