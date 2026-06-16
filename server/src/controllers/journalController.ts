import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { JournalEntry } from '../models';
import { z } from 'zod';

const feelingsSchema = z.object({
  relaxed: z.boolean().optional(),
  scared: z.boolean().optional(),
  revenge: z.boolean().optional(),
  stressed: z.boolean().optional(),
  excited: z.boolean().optional(),
  good: z.boolean().optional(),
  confident: z.boolean().optional(),
  bored: z.boolean().optional(),
  fomo: z.boolean().optional(),
  yolo: z.boolean().optional(),
  furious: z.boolean().optional(),
}).optional();

const createJournalSchema = z.object({
  date: z.string().min(1, 'Date is required'),
  // Trade Info
  trader: z.string().optional(),
  pair: z.string().optional().default(''),
  sessionTime: z.string().optional(),

  // Emotional & Physical State
  stateOfMind: z.string().optional(),
  energyLevel: z.number().int().min(1).max(5),
  sleptWell: z.boolean().optional(),
  physicalState: z.string().optional(),

  // Premarket
  premarketChecklist: z.string().optional(),
  amAdgCycle: z.string().optional(),

  // Goal & Narrative
  goal: z.string().optional(),
  narrativeExpectedSetup: z.string().optional(),
  worstCaseScenario: z.string().optional(),
  whyTakeThisTrade: z.string().optional(),

  // Execution
  executionRating: z.number().int().min(1).max(5),
  forcedOrWaited: z.string().optional(),

  // RMP
  rmpTimeframe: z.string().optional(),
  rmpDirection: z.string().optional(),
  rmpWaitConfirm: z.string().optional(),

  // Mental Capital
  mentalCapitalRisk: z.number().optional(),
  mentalCapitalComfortable: z.boolean().optional(),

  // Feelings
  feelingRelaxed: z.boolean().optional(),
  feelingScared: z.boolean().optional(),
  feelingRevenge: z.boolean().optional(),
  feelingStressed: z.boolean().optional(),
  feelingExcited: z.boolean().optional(),
  feelingGood: z.boolean().optional(),
  feelingConfident: z.boolean().optional(),
  feelingBored: z.boolean().optional(),
  feelingFomo: z.boolean().optional(),
  feelingYolo: z.boolean().optional(),
  feelingFurious: z.boolean().optional(),

  // PCS
  expectedRR: z.number().optional(),
  expectedRRisk: z.number().optional(),
  achievedRR: z.number().optional(),
  achievedRRisk: z.number().optional(),

  // Exit
  exitSLTP: z.string().optional(),
  exitBEPartial: z.string().optional(),
  exitTrigger: z.string().optional(),
  exitRMTF: z.string().optional(),
  exitRVP: z.string().optional(),
  exitSignalTriggered: z.boolean().optional(),
  partialExit: z.boolean().optional(),
  tookProfit: z.boolean().optional(),
  optimumExit: z.boolean().optional(),

  // Process Ratings (1-5)
  ratingNarrative: z.number().int().min(1).max(5).optional(),
  ratingRMP: z.number().int().min(1).max(5).optional(),
  ratingChecklist: z.number().int().min(1).max(5).optional(),
  ratingExit: z.number().int().min(1).max(5).optional(),
  ratingAdherence: z.number().int().min(1).max(5).optional(),

  // Post-trade Reflection
  postTradeFeelings: z.string().optional(),
  notes: z.string().optional(),
  observations: z.string().optional(),
  whatYouDidBest: z.string().optional(),
  pcsNotes: z.string().optional(),

  // Final Reflection
  fearGreed: z.string().optional(),
  abundance: z.string().optional(),
  doubtOverconfidence: z.string().optional(),
});

const updateJournalSchema = createJournalSchema.partial();

// ─── POST /api/journal ───────────────────────────────────────────────────

export const createEntry = async (req: Request, res: Response): Promise<void> => {
  try {
    const validation = createJournalSchema.safeParse(req.body);
    if (!validation.success) {
      res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: validation.error.flatten().fieldErrors,
      });
      return;
    }

    const entryDate = new Date(validation.data.date);

    const entry = await JournalEntry.create({
      ...validation.data,
      date: entryDate,
      userId: req.user!.userId,
    });

    res.status(201).json({ success: true, data: entry.toJSON() });
  } catch (error: any) {
    console.error('Error creating journal entry:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to create journal entry',
    });
  }
};

// ─── GET /api/journal ────────────────────────────────────────────────────

export const getEntries = async (req: Request, res: Response): Promise<void> => {
  try {
    const { page = '1', limit = '30', startDate, endDate } = req.query as Record<string, string>;

    const filter: Record<string, any> = { userId: req.user!.userId };

    if (startDate || endDate) {
      filter.date = {};
      if (startDate) filter.date.$gte = new Date(startDate);
      if (endDate) filter.date.$lte = new Date(endDate);
    }

    const pageNum = Math.max(1, parseInt(page, 10));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10)));

    const [entries, total] = await Promise.all([
      JournalEntry.find(filter)
        .sort({ date: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum)
        .lean(),
      JournalEntry.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: entries,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum),
        hasMore: pageNum * limitNum < total,
      },
    });
  } catch (error: any) {
    console.error('Error fetching journal entries:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch entries' });
  }
};

// ─── GET /api/journal/:id ────────────────────────────────────────────────

export const getEntry = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ success: false, error: 'Invalid ID' });
      return;
    }

    const entry = await JournalEntry.findOne({ _id: id, userId: req.user!.userId });
    if (!entry) {
      res.status(404).json({ success: false, error: 'Entry not found' });
      return;
    }

    res.json({ success: true, data: entry.toJSON() });
  } catch (error: any) {
    console.error('Error fetching journal entry:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch entry' });
  }
};

// ─── PATCH /api/journal/:id ──────────────────────────────────────────────

export const updateEntry = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ success: false, error: 'Invalid ID' });
      return;
    }

    const validation = updateJournalSchema.safeParse(req.body);
    if (!validation.success) {
      res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: validation.error.flatten().fieldErrors,
      });
      return;
    }

    const updateData: Record<string, any> = { ...validation.data };
    if (updateData.date) {
      updateData.date = new Date(updateData.date);
    }

    const entry = await JournalEntry.findOneAndUpdate(
      { _id: id, userId: req.user!.userId },
      { $set: updateData },
      { new: true, runValidators: true }
    );

    if (!entry) {
      res.status(404).json({ success: false, error: 'Entry not found' });
      return;
    }

    res.json({ success: true, data: entry.toJSON() });
  } catch (error: any) {
    console.error('Error updating journal entry:', error);
    res.status(500).json({ success: false, error: 'Failed to update entry' });
  }
};

// ─── DELETE /api/journal/:id ─────────────────────────────────────────────

export const deleteEntry = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ success: false, error: 'Invalid ID' });
      return;
    }

    const entry = await JournalEntry.findOneAndDelete({ _id: id, userId: req.user!.userId });
    if (!entry) {
      res.status(404).json({ success: false, error: 'Entry not found' });
      return;
    }

    res.json({ success: true, message: 'Entry deleted' });
  } catch (error: any) {
    console.error('Error deleting journal entry:', error);
    res.status(500).json({ success: false, error: 'Failed to delete entry' });
  }
};