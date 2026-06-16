import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { Account } from '../models';
import { z } from 'zod';
import { AccountType } from '../types';

const createAccountSchema = z.object({
  brokerName: z.string().min(1, 'Broker name is required'),
  accountName: z.string().min(1, 'Account name is required'),
  accountType: z.nativeEnum(AccountType),
  balance: z.number().min(0, 'Balance must be positive'),
  equity: z.number().min(0).optional().nullable(),
  baseCurrency: z.string().default('USD'),
});

const updateAccountSchema = createAccountSchema.partial();

// ─── POST /api/accounts ──────────────────────────────────────────────────

export const createAccount = async (req: Request, res: Response): Promise<void> => {
  const validation = createAccountSchema.safeParse(req.body);
  if (!validation.success) {
    res.status(400).json({
      success: false,
      error: 'Validation failed',
      details: validation.error.flatten().fieldErrors,
    });
    return;
  }

  const account = await Account.create({
    ...validation.data,
    userId: req.user!.userId,
  });

  res.status(201).json({ success: true, data: account.toJSON() });
};

// ─── GET /api/accounts ───────────────────────────────────────────────────

export const getAccounts = async (req: Request, res: Response): Promise<void> => {
  const accounts = await Account.find({ userId: req.user!.userId })
    .sort({ createdAt: -1 })
    .lean();

  res.json({ success: true, data: accounts });
};

// ─── GET /api/accounts/:id ───────────────────────────────────────────────

export const getAccount = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    res.status(400).json({ success: false, error: 'Invalid ID' });
    return;
  }

  const account = await Account.findOne({ _id: id, userId: req.user!.userId });
  if (!account) {
    res.status(404).json({ success: false, error: 'Account not found' });
    return;
  }

  res.json({ success: true, data: account.toJSON() });
};

// ─── PATCH /api/accounts/:id ─────────────────────────────────────────────

export const updateAccount = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    res.status(400).json({ success: false, error: 'Invalid ID' });
    return;
  }

  const validation = updateAccountSchema.safeParse(req.body);
  if (!validation.success) {
    res.status(400).json({
      success: false,
      error: 'Validation failed',
      details: validation.error.flatten().fieldErrors,
    });
    return;
  }

  const account = await Account.findOneAndUpdate(
    { _id: id, userId: req.user!.userId },
    { $set: validation.data },
    { new: true, runValidators: true }
  );

  if (!account) {
    res.status(404).json({ success: false, error: 'Account not found' });
    return;
  }

  res.json({ success: true, data: account.toJSON() });
};

// ─── DELETE /api/accounts/:id ────────────────────────────────────────────

export const deleteAccount = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    res.status(400).json({ success: false, error: 'Invalid ID' });
    return;
  }

  const account = await Account.findOneAndDelete({ _id: id, userId: req.user!.userId });
  if (!account) {
    res.status(404).json({ success: false, error: 'Account not found' });
    return;
  }

  res.json({ success: true, message: 'Account deleted' });
};