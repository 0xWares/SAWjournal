import mongoose, { Schema } from 'mongoose';
import { IAccount, AccountType } from '../types';

const accountSchema = new Schema<IAccount>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      index: true,
    },
    brokerName: {
      type: String,
      required: [true, 'Broker name is required'],
      trim: true,
    },
    accountName: {
      type: String,
      required: [true, 'Account name is required'],
      trim: true,
    },
    accountType: {
      type: String,
      enum: Object.values(AccountType),
      required: [true, 'Account type is required'],
    },
    balance: {
      type: Number,
      required: [true, 'Balance is required'],
      min: [0, 'Balance cannot be negative'],
    },
    equity: {
      type: Number,
      default: null,
    },
    baseCurrency: {
      type: String,
      required: [true, 'Base currency is required'],
      default: 'USD',
    },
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

accountSchema.index({ userId: 1, brokerName: 1 });

export const Account = mongoose.model<IAccount>('Account', accountSchema);