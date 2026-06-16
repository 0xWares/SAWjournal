import mongoose, { Schema } from 'mongoose';
import { IStrategy } from '../types';

const checklistItemSchema = new Schema(
  {
    key: { type: String, required: true },
    label: { type: String, required: true },
  },
  { _id: false }
);

const screenshotSchema = new Schema(
  {
    type: {
      type: String,
      enum: ['before', 'after', 'analysis'],
      required: true,
    },
    title: { type: String, required: true },
    url: { type: String, required: true },
    notes: { type: String, default: '' },
  },
  { _id: false }
);

const strategySchema = new Schema<IStrategy>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Strategy name is required'],
      trim: true,
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    description: { type: String, default: '', maxlength: 2000 },
    setupRules: { type: String, default: '', maxlength: 5000 },
    entryRules: { type: String, default: '', maxlength: 5000 },
    exitRules: { type: String, default: '', maxlength: 5000 },
    checklist: { type: [checklistItemSchema], default: [] },
    screenshots: { type: [screenshotSchema], default: [] },
    notes: { type: String, default: '' },
    tags: { type: [String], default: [] },
    isActive: { type: Boolean, default: true },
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

strategySchema.index({ userId: 1, name: 1 });
strategySchema.index({ userId: 1, isActive: 1 });

export const Strategy = mongoose.model<IStrategy>('Strategy', strategySchema);