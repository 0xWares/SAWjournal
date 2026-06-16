import mongoose, { Schema } from 'mongoose';
import { IJournalEntry } from '../types';

const journalEntrySchema = new Schema<IJournalEntry>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    date: {
      type: Date,
      required: [true, 'Date is required'],
    },

    // Trade Info
    trader: { type: String, default: '' },
    pair: { type: String, required: true, default: '' },
    sessionTime: { type: String, default: '' },

    // Emotional & Physical State
    stateOfMind: { type: String, default: '' },
    energyLevel: { type: Number, required: true, min: 1, max: 5 },
    sleptWell: { type: Boolean, default: false },
    physicalState: { type: String, default: '' },

    // Premarket
    premarketChecklist: { type: String, default: '' },
    amAdgCycle: { type: String, default: '' },

    // Goal & Narrative
    goal: { type: String, default: '' },
    narrativeExpectedSetup: { type: String, default: '' },
    worstCaseScenario: { type: String, default: '' },
    whyTakeThisTrade: { type: String, default: '' },

    // Execution
    executionRating: { type: Number, required: true, min: 1, max: 5 },
    forcedOrWaited: { type: String, default: '' },

    // RMP
    rmpTimeframe: { type: String, default: '' },
    rmpDirection: { type: String, default: '' },
    rmpWaitConfirm: { type: String, default: '' },

    // Mental Capital
    mentalCapitalRisk: { type: Number, default: 0 },
    mentalCapitalComfortable: { type: Boolean, default: false },

    // Feelings
    feelingRelaxed: { type: Boolean, default: false },
    feelingScared: { type: Boolean, default: false },
    feelingRevenge: { type: Boolean, default: false },
    feelingStressed: { type: Boolean, default: false },
    feelingExcited: { type: Boolean, default: false },
    feelingGood: { type: Boolean, default: false },
    feelingConfident: { type: Boolean, default: false },
    feelingBored: { type: Boolean, default: false },
    feelingFomo: { type: Boolean, default: false },
    feelingYolo: { type: Boolean, default: false },
    feelingFurious: { type: Boolean, default: false },

    // PCS
    expectedRR: { type: Number, default: 0 },
    expectedRRisk: { type: Number, default: undefined },
    achievedRR: { type: Number, default: 0 },
    achievedRRisk: { type: Number, default: undefined },

    // Exit
    exitSLTP: { type: String, default: '' },
    exitBEPartial: { type: String, default: '' },
    exitTrigger: { type: String, default: '' },
    exitRMTF: { type: String, default: '' },
    exitRVP: { type: String, default: '' },
    exitSignalTriggered: { type: Boolean, default: false },
    partialExit: { type: Boolean, default: false },
    tookProfit: { type: Boolean, default: false },
    optimumExit: { type: Boolean, default: false },

    // Process Ratings
    ratingNarrative: { type: Number, min: 1, max: 5 },
    ratingRMP: { type: Number, min: 1, max: 5 },
    ratingChecklist: { type: Number, min: 1, max: 5 },
    ratingExit: { type: Number, min: 1, max: 5 },
    ratingAdherence: { type: Number, min: 1, max: 5 },

    // Post-trade Reflection
    postTradeFeelings: { type: String, default: '' },
    notes: { type: String, default: '', maxlength: 10000 },
    observations: { type: String, default: '', maxlength: 10000 },
    whatYouDidBest: { type: String, default: '' },
    pcsNotes: { type: String, default: '' },

    // Final Reflection
    fearGreed: { type: String, default: '' },
    abundance: { type: String, default: '' },
    doubtOverconfidence: { type: String, default: '' },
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

journalEntrySchema.index({ userId: 1, date: -1 });

export const JournalEntry = mongoose.model<IJournalEntry>(
  'JournalEntry',
  journalEntrySchema
);