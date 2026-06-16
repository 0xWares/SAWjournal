"use client";

import { useState, useEffect, useRef } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { X, TrendingUp, TrendingDown, Calculator, Save } from "lucide-react";
import { cn } from "@/lib/utils";
import api from "@/lib/api";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/Dialog";
import { Direction, Session, AssetClass } from "@/types";

// ─── Types ───────────────────────────────────────────────────────────────────

interface QuickTradeValues {
  pair: string;
  direction: Direction;
  entryPrice: string;
  stopLoss: string;
  takeProfit: string;
  lotSize: string;
  riskPercent: string;
  session: Session;
  notes: string;
}

interface QuickTradeModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

// ─── Constants ───────────────────────────────────────────────────────────────

const SESSION_LABELS: Record<Session, string> = {
  [Session.ASIAN]: "Asian",
  [Session.LONDON]: "London",
  [Session.NEW_YORK]: "New York",
  [Session.LONDON_NY_OVERLAP]: "London/NY Overlap",
  [Session.ASIAN_LONDON_OVERLAP]: "Asian/London Overlap",
  [Session.OTHER]: "Other",
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

function calculatePips(entry: number, sl: number, tp: number, pair: string) {
  if (!entry || !sl || !tp) return { riskPips: null, rewardPips: null };
  const isJpy = pair.toUpperCase().endsWith("JPY");
  const pipSize = isJpy ? 0.01 : 0.0001;
  return {
    riskPips: +(Math.abs(entry - sl) / pipSize).toFixed(1),
    rewardPips: +(Math.abs(tp - entry) / pipSize).toFixed(1),
  };
}

function calculateRR(entry: number, sl: number, tp: number) {
  if (!entry || !sl || !tp) return null;
  const risk = Math.abs(entry - sl);
  const reward = Math.abs(tp - entry);
  if (risk === 0) return null;
  return +(reward / risk).toFixed(2);
}

function calculateRiskAmount(
  entry: number,
  sl: number,
  lotSize: number,
  pair: string
) {
  if (!entry || !sl || !lotSize) return null;
  const isJpy = pair.toUpperCase().endsWith("JPY");
  const pipSize = isJpy ? 0.01 : 0.0001;
  const pips = Math.abs(entry - sl) / pipSize;
  // Rough pip value calculation (varies by pair)
  const pipValuePerLot = isJpy ? 100 : 10; // simplified
  return +(pips * lotSize * pipValuePerLot).toFixed(2);
}

// ─── Component ───────────────────────────────────────────────────────────────

export default function QuickTradeModal({
  open,
  onOpenChange,
}: QuickTradeModalProps) {
  const queryClient = useQueryClient();
  const pairInputRef = useRef<HTMLInputElement>(null);

  const [values, setValues] = useState<QuickTradeValues>({
    pair: "",
    direction: Direction.LONG,
    entryPrice: "",
    stopLoss: "",
    takeProfit: "",
    lotSize: "",
    riskPercent: "",
    session: Session.LONDON,
    notes: "",
  });

  // Focus pair input when modal opens
  useEffect(() => {
    if (open) {
      // Small delay for animation
      const t = setTimeout(() => pairInputRef.current?.focus(), 100);
      return () => clearTimeout(t);
    }
  }, [open]);

  const updateField = (field: keyof QuickTradeValues, value: string) => {
    setValues((prev) => ({ ...prev, [field]: value }));
  };

  // Auto-calculations
  const entry = parseFloat(values.entryPrice);
  const sl = parseFloat(values.stopLoss);
  const tp = parseFloat(values.takeProfit);
  const lotSize = parseFloat(values.lotSize);

  const { riskPips, rewardPips } = calculatePips(entry, sl, tp, values.pair);
  const rr = calculateRR(entry, sl, tp);
  const riskAmount = calculateRiskAmount(entry, sl, lotSize, values.pair);
  const riskPercent = parseFloat(values.riskPercent);

  const isValidForCalc = entry > 0 && sl > 0 && tp > 0;
  const isValidSL =
    !isValidForCalc ||
    (values.direction === Direction.LONG
      ? sl < entry
      : sl > entry);
  const isValidTP =
    !isValidForCalc ||
    (values.direction === Direction.LONG
      ? tp > entry
      : tp < entry);

  const canSave = values.pair.trim() && entry > 0 && lotSize > 0;

  const createMutation = useMutation({
    mutationFn: (body: Record<string, unknown>) => api.trades.create(body),
    onSuccess: (data) => {
      toast.success("Trade logged");
      queryClient.invalidateQueries({ queryKey: ["trades"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      onOpenChange(false);
      // Reset form
      setValues({
        pair: "",
        direction: Direction.LONG,
        entryPrice: "",
        stopLoss: "",
        takeProfit: "",
        lotSize: "",
        riskPercent: "",
        session: Session.LONDON,
        notes: "",
      });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const handleSave = () => {
    if (!canSave) return;

    const body: Record<string, unknown> = {
      pair: values.pair.toUpperCase().trim(),
      direction: values.direction,
      assetClass: AssetClass.FOREX,
      entryPrice: entry,
      lotSize: lotSize,
      session: values.session,
      status: "closed",
      openTime: new Date().toISOString(),
      notes: values.notes || undefined,
    };

    if (sl > 0) body.stopLoss = sl;
    if (tp > 0) body.takeProfit = tp;
    if (riskPercent > 0) body.riskPercent = riskPercent;
    if (rr !== null) body.RR = rr;
    if (riskAmount !== null) body.riskAmount = riskAmount;

    createMutation.mutate(body);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <span className="inline-flex items-center justify-center h-8 w-8 rounded-full bg-primary/10 text-primary">
              +
            </span>
            Quick Trade Entry
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 pt-2">
          {/* Pair & Direction */}
          <div className="flex gap-3">
            <div className="flex-1 space-y-1.5">
              <Label htmlFor="qt-pair">Pair</Label>
              <Input
                ref={pairInputRef}
                id="qt-pair"
                placeholder="EURUSD"
                className="font-mono uppercase"
                value={values.pair}
                onChange={(e) =>
                  updateField("pair", e.target.value.toUpperCase())
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label>Direction</Label>
              <div className="flex gap-1 h-10">
                <button
                  type="button"
                  onClick={() => updateField("direction", Direction.LONG)}
                  className={cn(
                    "flex-1 rounded-md border px-3 text-sm font-medium transition-all flex items-center gap-1",
                    values.direction === Direction.LONG
                      ? "border-profit/50 bg-profit/10 text-profit"
                      : "border-input text-muted-foreground hover:border-muted-foreground"
                  )}
                >
                  <TrendingUp className="h-3.5 w-3.5" />
                  Long
                </button>
                <button
                  type="button"
                  onClick={() => updateField("direction", Direction.SHORT)}
                  className={cn(
                    "flex-1 rounded-md border px-3 text-sm font-medium transition-all flex items-center gap-1",
                    values.direction === Direction.SHORT
                      ? "border-loss/50 bg-loss/10 text-loss"
                      : "border-input text-muted-foreground hover:border-muted-foreground"
                  )}
                >
                  <TrendingDown className="h-3.5 w-3.5" />
                  Short
                </button>
              </div>
            </div>
          </div>

          {/* Price inputs */}
          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="qt-entry">Entry</Label>
              <Input
                id="qt-entry"
                type="number"
                step="any"
                placeholder="1.0850"
                className="font-mono"
                value={values.entryPrice}
                onChange={(e) => updateField("entryPrice", e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="qt-sl">
                Stop Loss
                {isValidForCalc && !isValidSL && (
                  <span className="text-loss text-xs ml-1">⚠</span>
                )}
              </Label>
              <Input
                id="qt-sl"
                type="number"
                step="any"
                placeholder="1.0800"
                className={cn(
                  "font-mono",
                  isValidForCalc &&
                    !isValidSL &&
                    "border-loss/50 focus:ring-loss"
                )}
                value={values.stopLoss}
                onChange={(e) => updateField("stopLoss", e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="qt-tp">
                Take Profit
                {isValidForCalc && !isValidTP && (
                  <span className="text-loss text-xs ml-1">⚠</span>
                )}
              </Label>
              <Input
                id="qt-tp"
                type="number"
                step="any"
                placeholder="1.0950"
                className={cn(
                  "font-mono",
                  isValidForCalc &&
                    !isValidTP &&
                    "border-loss/50 focus:ring-loss"
                )}
                value={values.takeProfit}
                onChange={(e) => updateField("takeProfit", e.target.value)}
              />
            </div>
          </div>

          {/* Lot size & Risk */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="qt-lot">Lot Size</Label>
              <Input
                id="qt-lot"
                type="number"
                step="0.01"
                placeholder="1.00"
                className="font-mono"
                value={values.lotSize}
                onChange={(e) => updateField("lotSize", e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="qt-risk">Risk %</Label>
              <Input
                id="qt-risk"
                type="number"
                step="0.1"
                placeholder="1.0"
                className="font-mono"
                value={values.riskPercent}
                onChange={(e) => updateField("riskPercent", e.target.value)}
              />
            </div>
          </div>

          {/* Session selector */}
          <div className="space-y-1.5">
            <Label htmlFor="qt-session">Session</Label>
            <select
              id="qt-session"
              value={values.session}
              onChange={(e) => updateField("session", e.target.value)}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-ring"
            >
              {Object.entries(SESSION_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          {/* Notes */}
          <div className="space-y-1.5">
            <Label htmlFor="qt-notes">Notes (optional)</Label>
            <Input
              id="qt-notes"
              placeholder="Quick note about this trade..."
              value={values.notes}
              onChange={(e) => updateField("notes", e.target.value)}
            />
          </div>

          {/* Auto-calculations display */}
          {isValidForCalc && (
            <div className="rounded-lg border border-border/50 bg-muted/30 p-4">
              <div className="flex items-center gap-2 text-xs text-muted-foreground mb-3">
                <Calculator className="h-3.5 w-3.5" />
                <span className="uppercase tracking-wider font-semibold">
                  Auto-Calculations
                </span>
              </div>
              <div className="grid grid-cols-3 gap-3">
                {/* RR */}
                <div className="text-center">
                  <p className="text-xs text-muted-foreground mb-0.5">
                    R/R Ratio
                  </p>
                  <p
                    className={cn(
                      "text-lg font-mono font-bold",
                      rr !== null && rr >= 1.5
                        ? "text-profit"
                        : rr !== null && rr > 0
                          ? "text-amber-400"
                          : "text-muted-foreground"
                    )}
                  >
                    {rr !== null ? `1:${rr}` : "--"}
                  </p>
                </div>
                {/* Risk pips */}
                <div className="text-center">
                  <p className="text-xs text-muted-foreground mb-0.5">
                    Risk (Pips)
                  </p>
                  <p className="text-lg font-mono font-bold text-loss">
                    {riskPips !== null ? riskPips : "--"}
                  </p>
                </div>
                {/* Reward pips */}
                <div className="text-center">
                  <p className="text-xs text-muted-foreground mb-0.5">
                    Reward (Pips)
                  </p>
                  <p className="text-lg font-mono font-bold text-profit">
                    {rewardPips !== null ? rewardPips : "--"}
                  </p>
                </div>
              </div>
              {riskAmount !== null && (
                <div className="mt-3 pt-3 border-t border-border/50 text-center">
                  <p className="text-xs text-muted-foreground mb-0.5">
                    Estimated Risk Amount
                  </p>
                  <p className="text-sm font-mono font-semibold">
                    ${riskAmount.toLocaleString()}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Action buttons */}
          <div className="flex gap-2 pt-2">
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              className="flex-1"
              disabled={!canSave || createMutation.isPending}
              onClick={handleSave}
            >
              {createMutation.isPending ? (
                "Saving..."
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  Save Trade
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}