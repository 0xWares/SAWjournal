"use client";

import { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Trash2, ChevronDown, ChevronUp } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { cn, formatCurrency, formatNumber } from "@/lib/utils";
import api from "@/lib/api";
import type { Trade, Strategy, Screenshot } from "@/types";
import {
  AssetClass,
  Direction,
  TradeStatus,
  Session,
  TrendDirection,
  MarketCondition,
  EmotionalState,
} from "@/types";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { Textarea } from "@/components/ui/Textarea";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";

// ─── Zod Schema ──────────────────────────────────────────────────────────────

const tradeFormSchema = z.object({
  // Identity
  accountId: z.string().optional(),
  strategyId: z.string().optional().nullable(),

  // Trade Basics
  pair: z.string().min(1, "Trading pair is required").toUpperCase().trim(),
  assetClass: z.nativeEnum(AssetClass),
  direction: z.nativeEnum(Direction),
  status: z.nativeEnum(TradeStatus).optional(),
  tradeType: z.string().optional(),

  // Price Data
  entryPrice: z.coerce.number().positive("Entry price must be positive"),
  exitPrice: z.coerce.number().positive().optional().nullable(),
  stopLoss: z.coerce.number().positive().optional().nullable(),
  takeProfit: z.coerce.number().positive().optional().nullable(),

  // Risk Data
  lotSize: z.coerce.number().positive("Lot size must be positive"),
  leverage: z.coerce.number().positive().optional().nullable(),
  riskPercent: z.coerce.number().min(0).max(100).optional().nullable(),
  riskAmount: z.coerce.number().optional().nullable(),
  rewardAmount: z.coerce.number().optional().nullable(),
  RR: z.coerce.number().optional().nullable(),
  RMultiple: z.coerce.number().optional().nullable(),

  // PnL
  grossPnL: z.coerce.number().optional().nullable(),
  netPnL: z.coerce.number().optional().nullable(),
  pnlPercent: z.coerce.number().optional().nullable(),
  pnlPips: z.coerce.number().optional().nullable(),

  // Execution
  spread: z.coerce.number().min(0).optional().nullable(),
  commission: z.coerce.number().optional().nullable(),
  slippage: z.coerce.number().optional().nullable(),
  swapFee: z.coerce.number().optional().nullable(),

  // Session
  session: z.nativeEnum(Session),
  tradeDuration: z.coerce.number().int().min(0).optional().nullable(),
  openTime: z.string().min(1, "Open time is required"),
  closeTime: z.string().optional().nullable(),

  // Market Context
  trendDirection: z.nativeEnum(TrendDirection).optional().nullable(),
  marketCondition: z.nativeEnum(MarketCondition).optional().nullable(),
  HTFBias: z.nativeEnum(Direction).optional().nullable(),
  liquidityContext: z.string().optional(),
  marketStructure: z.string().optional(),

  // Psychology
  confidenceScore: z.coerce.number().int().min(1).max(5).optional().nullable(),
  disciplineScore: z.coerce.number().int().min(1).max(5).optional().nullable(),
  fatigueLevel: z.coerce.number().int().min(1).max(5).optional().nullable(),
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
  screenshots: z
    .array(
      z.object({
        type: z.enum(["before", "after", "analysis"]),
        title: z.string().min(1, "Title is required"),
        url: z.string().url("Must be a valid URL"),
        notes: z.string().optional(),
      })
    )
    .optional(),
});

export type TradeFormValues = z.infer<typeof tradeFormSchema>;

// ─── Constants ───────────────────────────────────────────────────────────────

const ASSET_CLASS_OPTIONS = Object.values(AssetClass);
const DIRECTION_OPTIONS = Object.values(Direction);
const STATUS_OPTIONS = Object.values(TradeStatus);
const SESSION_OPTIONS = Object.values(Session);
const TREND_OPTIONS = Object.values(TrendDirection);
const MARKET_CONDITION_OPTIONS = Object.values(MarketCondition);
const EMOTIONAL_STATE_OPTIONS = Object.values(EmotionalState);
const SCORE_OPTIONS = [1, 2, 3, 4, 5];
const SCREENSHOT_TYPES = ["before", "after", "analysis"] as const;

const SESSION_LABELS: Record<Session, string> = {
  [Session.ASIAN]: "Asian",
  [Session.LONDON]: "London",
  [Session.NEW_YORK]: "New York",
  [Session.LONDON_NY_OVERLAP]: "London/NY Overlap",
  [Session.ASIAN_LONDON_OVERLAP]: "Asian/London Overlap",
  [Session.OTHER]: "Other",
};

const EMOTION_LABELS: Record<EmotionalState, string> = {
  [EmotionalState.NEUTRAL]: "Neutral",
  [EmotionalState.CONFIDENT]: "Confident",
  [EmotionalState.FEARFUL]: "Fearful",
  [EmotionalState.GREEDY]: "Greedy",
  [EmotionalState.ANXIOUS]: "Anxious",
  [EmotionalState.IMPATIENT]: "Impatient",
  [EmotionalState.DISCIPLINED]: "Disciplined",
  [EmotionalState.FRUSTRATED]: "Frustrated",
  [EmotionalState.REVENGE]: "Revenge",
  [EmotionalState.OVERTRADING]: "Overtrading",
};

const DIRECTION_COLORS: Record<Direction, string> = {
  [Direction.LONG]: "text-profit border-profit/30 bg-profit/10",
  [Direction.SHORT]: "text-loss border-loss/30 bg-loss/10",
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

function calculatePips(
  entry: number,
  exit: number,
  pair: string
): number {
  if (!entry || !exit) return 0;
  const diff = Math.abs(exit - entry);
  const isJpy = pair.toUpperCase().endsWith("JPY");
  return diff / (isJpy ? 0.01 : 0.0001);
}

function calculateRR(
  entry: number,
  sl: number,
  tp: number,
  direction: Direction
): number | null {
  if (!entry || !sl || !tp) return null;
  const risk = Math.abs(entry - sl);
  const reward = Math.abs(tp - entry);
  if (risk === 0) return null;
  return +(reward / risk).toFixed(2);
}

function calculateRiskAmount(
  entry: number,
  sl: number,
  lotSize: number
): number | null {
  if (!entry || !sl || !lotSize) return null;
  const pipDistance = Math.abs(entry - sl);
  const isJpy = false; // approximate; user can override
  const pipValue = isJpy ? 0.01 : 0.0001;
  const pips = pipDistance / pipValue;
  return +(pips * lotSize * 10).toFixed(2); // rough $10/pip standard lot
}

// ─── TagInput ────────────────────────────────────────────────────────────────

function TagInput({
  label,
  tags,
  onChange,
  placeholder,
}: {
  label: string;
  tags: string[];
  onChange: (tags: string[]) => void;
  placeholder?: string;
}) {
  const [input, setInput] = useState("");

  const addTag = () => {
    const trimmed = input.trim();
    if (trimmed && !tags.includes(trimmed)) {
      onChange([...tags, trimmed]);
      setInput("");
    }
  };

  const removeTag = (tag: string) => {
    onChange(tags.filter((t) => t !== tag));
  };

  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      <div className="flex gap-2">
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              addTag();
            }
          }}
          placeholder={placeholder}
          className="flex-1 h-9 text-sm"
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={addTag}
          className="h-9"
        >
          <Plus className="h-3.5 w-3.5" />
        </Button>
      </div>
      {tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-1">
          {tags.map((tag) => (
            <Badge
              key={tag}
              variant="secondary"
              className="gap-1 pr-1 text-xs cursor-pointer"
              onClick={() => removeTag(tag)}
            >
              {tag}
              <Trash2 className="h-3 w-3 hover:text-destructive" />
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── SectionHeader ───────────────────────────────────────────────────────────

function SectionHeader({
  title,
  collapsed,
  onToggle,
}: {
  title: string;
  collapsed: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className="flex items-center justify-between w-full py-2 border-b border-border/50 mb-4"
    >
      <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
        {title}
      </h3>
      {collapsed ? (
        <ChevronDown className="h-4 w-4 text-muted-foreground" />
      ) : (
        <ChevronUp className="h-4 w-4 text-muted-foreground" />
      )}
    </button>
  );
}

// ─── Main Component ──────────────────────────────────────────────────────────

interface TradeFormProps {
  defaultValues?: Partial<TradeFormValues>;
  isEditing?: boolean;
  onSubmit: (values: TradeFormValues) => Promise<void>;
  isSubmitting?: boolean;
}

export default function TradeForm({
  defaultValues,
  isEditing = false,
  onSubmit: onSubmitProp,
  isSubmitting = false,
}: TradeFormProps) {
  const router = useRouter();

  const [collapsedSections, setCollapsedSections] = useState<
    Record<string, boolean>
  >({
    execution: true,
    marketContext: true,
    psychology: true,
    tags: true,
    screenshots: true,
    notes: true,
  });

  const toggleSection = (section: string) => {
    setCollapsedSections((prev) => ({
      ...prev,
      [section]: !prev[section],
    }));
  };

  // Fetch strategies for the dropdown
  const { data: strategiesData } = useQuery({
    queryKey: ["strategies"],
    queryFn: () => api.strategies.list(),
    staleTime: 60000,
  });

  const strategies = strategiesData?.data || [];

  const form = useForm<TradeFormValues>({
    resolver: zodResolver(tradeFormSchema),
    defaultValues: {
      assetClass: AssetClass.FOREX,
      direction: Direction.LONG,
      status: TradeStatus.CLOSED,
      session: Session.LONDON,
      pair: "",
      entryPrice: undefined as unknown as number,
      lotSize: undefined as unknown as number,
      screenshots: [],
      ...defaultValues,
      openTime: defaultValues?.openTime
        ? new Date(defaultValues.openTime).toISOString().slice(0, 16)
        : new Date().toISOString().slice(0, 16),
      closeTime: defaultValues?.closeTime
        ? new Date(defaultValues.closeTime).toISOString().slice(0, 16)
        : "",
    },
  });

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    control,
    formState: { errors },
  } = form;

  const direction = watch("direction");
  const entryPrice = watch("entryPrice");
  const stopLoss = watch("stopLoss");
  const takeProfit = watch("takeProfit");
  const lotSize = watch("lotSize");
  const pair = watch("pair");

  // Auto-calculate RR when entry, SL, TP, or direction changes
  useEffect(() => {
    if (entryPrice && stopLoss && takeProfit) {
      const rr = calculateRR(entryPrice, stopLoss, takeProfit, direction);
      if (rr !== null) setValue("RR", rr);
    }
  }, [entryPrice, stopLoss, takeProfit, direction, setValue]);

  // Auto-calculate risk amount
  useEffect(() => {
    if (entryPrice && stopLoss && lotSize) {
      const riskAmount = calculateRiskAmount(entryPrice, stopLoss, lotSize);
      if (riskAmount !== null) setValue("riskAmount", riskAmount);
    }
  }, [entryPrice, stopLoss, lotSize, setValue]);

  // Auto-calculate pip PnL when exit price changes
  useEffect(() => {
    const exitPrice = watch("exitPrice");
    if (entryPrice && exitPrice && pair) {
      const pips = calculatePips(entryPrice, exitPrice, pair);
      const isWin =
        direction === Direction.LONG
          ? exitPrice > entryPrice
          : exitPrice < entryPrice;
      setValue("pnlPips", isWin ? pips : -pips);
    }
  }, [watch("exitPrice"), entryPrice, pair, direction, setValue]);

  // ─── Screenshot helpers ────────────────────────────────────────

  const screenshots = watch("screenshots") || [];

  const addScreenshot = () => {
    setValue("screenshots", [
      ...screenshots,
      { type: "before" as const, title: "", url: "", notes: "" },
    ]);
  };

  const removeScreenshot = (index: number) => {
    setValue(
      "screenshots",
      screenshots.filter((_, i) => i !== index)
    );
  };

  const updateScreenshot = (
    index: number,
    field: string,
    value: string
  ) => {
    setValue(
      "screenshots",
      screenshots.map((ss, i) =>
        i === index ? { ...ss, [field]: value } : ss
      )
    );
  };

  // ─── Submit handler ────────────────────────────────────────────

  const onFormSubmit = async (values: TradeFormValues) => {
    try {
      await onSubmitProp(values);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to save trade"
      );
    }
  };

  // ─── Render helpers ────────────────────────────────────────────

  const renderSelect = (
    name: keyof TradeFormValues,
    label: string,
    options: readonly string[],
    labels?: Record<string, string>,
    required = false
  ) => (
    <div className="space-y-1.5">
      <Label htmlFor={name}>
        {label}
        {required && <span className="text-destructive ml-0.5">*</span>}
      </Label>
      <select
        id={name}
        {...register(name as never)}
        className={cn(
          "flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm",
          "ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
          "disabled:cursor-not-allowed disabled:opacity-50",
          "transition-colors duration-200"
        )}
      >
        <option value="">Select...</option>
        {options.map((opt) => (
          <option key={opt} value={opt}>
            {labels?.[opt as string] ?? opt.charAt(0).toUpperCase() + opt.slice(1)}
          </option>
        ))}
      </select>
      {errors[name] && (
        <p className="text-xs text-destructive">
          {(errors[name] as { message?: string })?.message}
        </p>
      )}
    </div>
  );

  const renderNumberInput = (
    name: keyof TradeFormValues,
    label: string,
    opts?: {
      placeholder?: string;
      step?: string;
      required?: boolean;
      readOnly?: boolean;
      prepend?: string;
    }
  ) => {
    const { placeholder, step = "any", required, readOnly, prepend } = opts || {};
    const value = watch(name);

    return (
      <div className="space-y-1.5">
        <Label htmlFor={name}>
          {label}
          {required && <span className="text-destructive ml-0.5">*</span>}
        </Label>
        <div className="relative">
          {prepend && (
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground font-mono">
              {prepend}
            </span>
          )}
          <Input
            id={name}
            type="number"
            step={step}
            placeholder={placeholder}
            readOnly={readOnly}
            className={cn(
              prepend && "pl-10",
              readOnly && "bg-muted/50 cursor-default",
              "font-mono tabular-nums",
              value !== undefined &&
                value !== null &&
                value !== 0 &&
                !readOnly && {
                  "border-profit/50 focus:ring-profit":
                    typeof value === "number" && value > 0,
                  "border-loss/50 focus:ring-loss":
                    typeof value === "number" && value < 0,
                }
            )}
            {...register(name as never)}
          />
        </div>
        {errors[name] && (
          <p className="text-xs text-destructive">
            {(errors[name] as { message?: string })?.message}
          </p>
        )}
      </div>
    );
  };

  const renderScoreSelect = (
    name: keyof TradeFormValues,
    label: string,
    color: "profit" | "loss" | "muted" = "muted"
  ) => {
    const value = watch(name) as number | null | undefined;
    const dots = SCORE_OPTIONS.map((score) => {
      const filled = value !== undefined && value !== null && score <= value;
      const colorClass =
        color === "profit"
          ? "text-profit"
          : color === "loss"
            ? "text-loss"
            : "text-muted-foreground";
      return (
        <button
          key={score}
          type="button"
          onClick={() => setValue(name, score as never)}
          className={cn(
            "h-5 w-5 rounded-full border transition-all",
            filled
              ? `${colorClass} border-current bg-current/20`
              : "border-muted-foreground/30 text-transparent"
          )}
        />
      );
    });
    return (
      <div className="space-y-1.5">
        <Label>{label}</Label>
        <div className="flex gap-2 items-center pt-1">{dots}</div>
      </div>
    );
  };

  const renderCheckbox = (
    name: keyof TradeFormValues,
    label: string
  ) => {
    const checked = watch(name) as boolean;
    return (
      <label className="flex items-center gap-2 cursor-pointer select-none">
        <input
          type="checkbox"
          checked={!!checked}
          onChange={(e) => setValue(name, e.target.checked as never)}
          className="h-4 w-4 rounded border-input accent-primary"
        />
        <span className="text-sm">{label}</span>
      </label>
    );
  };

  return (
    <form onSubmit={handleSubmit(onFormSubmit)} className="space-y-6">
      {/* ── Identity Section ── */}
      <Card>
        <CardContent className="pt-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="space-y-1.5 col-span-2 md:col-span-1">
              <Label htmlFor="pair">
                Pair <span className="text-destructive ml-0.5">*</span>
              </Label>
              <Input
                id="pair"
                placeholder="EURUSD"
                className="font-mono uppercase"
                {...register("pair")}
              />
              {errors.pair && (
                <p className="text-xs text-destructive">
                  {errors.pair.message}
                </p>
              )}
            </div>

            {renderSelect(
              "assetClass",
              "Asset Class",
              ASSET_CLASS_OPTIONS,
              undefined,
              true
            )}

            <div className="space-y-1.5">
              <Label>
                Direction <span className="text-destructive ml-0.5">*</span>
              </Label>
              <div className="flex gap-1 h-10">
                {DIRECTION_OPTIONS.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setValue("direction", d)}
                    className={cn(
                      "flex-1 rounded-md border text-sm font-medium transition-all",
                      direction === d
                        ? `${DIRECTION_COLORS[d]} border-2`
                        : "border-input text-muted-foreground hover:border-muted-foreground"
                    )}
                  >
                    {d === Direction.LONG ? "Long ↑" : "Short ↓"}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="strategyId">Strategy</Label>
              <select
                id="strategyId"
                {...register("strategyId")}
                className={cn(
                  "flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm",
                  "ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
                  "disabled:cursor-not-allowed disabled:opacity-50 transition-colors"
                )}
              >
                <option value="">No strategy</option>
                {strategies.map((s: Strategy) => (
                  <option key={s._id} value={s._id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            {renderSelect("status", "Status", STATUS_OPTIONS)}
          </div>
        </CardContent>
      </Card>

      {/* ── Price Data ── */}
      <Card>
        <CardContent className="pt-6">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-4">
            Price Data
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {renderNumberInput("entryPrice", "Entry Price", { required: true })}
            {renderNumberInput("exitPrice", "Exit Price")}
            {renderNumberInput("stopLoss", "Stop Loss")}
            {renderNumberInput("takeProfit", "Take Profit")}
          </div>
        </CardContent>
      </Card>

      {/* ── Risk & Position ── */}
      <Card>
        <CardContent className="pt-6">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-4">
            Risk & Position
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {renderNumberInput("lotSize", "Lot Size", { required: true, step: "0.01" })}
            {renderNumberInput("leverage", "Leverage", { placeholder: "e.g. 50" })}
            {renderNumberInput("riskPercent", "Risk %", { placeholder: "e.g. 1.0" })}
            {renderNumberInput("RR", "Risk/Reward Ratio", {
              readOnly: true,
              placeholder: "Auto-calculated",
            })}
            {renderNumberInput("riskAmount", "Risk Amount ($)", {
              readOnly: true,
              placeholder: "Auto-calculated",
              prepend: "$",
            })}
            {renderNumberInput("rewardAmount", "Reward Amount", { prepend: "$" })}
            {renderNumberInput("RMultiple", "R Multiple", { placeholder: "e.g. 2.5" })}
          </div>
        </CardContent>
      </Card>

      {/* ── P&L ── */}
      <Card>
        <CardContent className="pt-6">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-4">
            Profit & Loss
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {renderNumberInput("grossPnL", "Gross P&L", { prepend: "$" })}
            {renderNumberInput("netPnL", "Net P&L", { prepend: "$" })}
            {renderNumberInput("pnlPercent", "P&L %", { placeholder: "e.g. 2.5" })}
            {renderNumberInput("pnlPips", "P&L (Pips)", { placeholder: "Auto or manual" })}
          </div>
        </CardContent>
      </Card>

      {/* ── Execution (Collapsible) ── */}
      <Card>
        <CardContent className="pt-4">
          <SectionHeader
            title="Execution"
            collapsed={collapsedSections.execution}
            onToggle={() => toggleSection("execution")}
          />
          {!collapsedSections.execution && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {renderNumberInput("spread", "Spread (Pips)", { step: "0.1" })}
              {renderNumberInput("commission", "Commission", { prepend: "$" })}
              {renderNumberInput("slippage", "Slippage (Pips)", { step: "0.1" })}
              {renderNumberInput("swapFee", "Swap Fee", { prepend: "$" })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* ── Session ── */}
      <Card>
        <CardContent className="pt-6">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-4">
            Session & Timing
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {renderSelect(
              "session",
              "Session",
              SESSION_OPTIONS,
              SESSION_LABELS as Record<string, string>,
              true
            )}
            <div className="space-y-1.5">
              <Label htmlFor="openTime">
                Open Time <span className="text-destructive ml-0.5">*</span>
              </Label>
              <Input
                id="openTime"
                type="datetime-local"
                {...register("openTime")}
              />
              {errors.openTime && (
                <p className="text-xs text-destructive">
                  {errors.openTime.message}
                </p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="closeTime">Close Time</Label>
              <Input
                id="closeTime"
                type="datetime-local"
                {...register("closeTime")}
              />
            </div>
            {renderNumberInput("tradeDuration", "Duration (min)", { step: "1" })}
          </div>
        </CardContent>
      </Card>

      {/* ── Market Context (Collapsible) ── */}
      <Card>
        <CardContent className="pt-4">
          <SectionHeader
            title="Market Context"
            collapsed={collapsedSections.marketContext}
            onToggle={() => toggleSection("marketContext")}
          />
          {!collapsedSections.marketContext && (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {renderSelect(
                "trendDirection",
                "Trend Direction",
                TREND_OPTIONS
              )}
              {renderSelect(
                "marketCondition",
                "Market Condition",
                MARKET_CONDITION_OPTIONS
              )}
              {renderSelect(
                "HTFBias",
                "HTF Bias",
                DIRECTION_OPTIONS
              )}
              <div className="space-y-1.5">
                <Label htmlFor="liquidityContext">Liquidity Context</Label>
                <Input
                  id="liquidityContext"
                  placeholder="e.g. Swept ASH liquidity"
                  {...register("liquidityContext")}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="marketStructure">Market Structure</Label>
                <Input
                  id="marketStructure"
                  placeholder="e.g. BOS, CHoCH"
                  {...register("marketStructure")}
                />
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* ── Psychology (Collapsible) ── */}
      <Card>
        <CardContent className="pt-4">
          <SectionHeader
            title="Psychology"
            collapsed={collapsedSections.psychology}
            onToggle={() => toggleSection("psychology")}
          />
          {!collapsedSections.psychology && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {renderScoreSelect("confidenceScore", "Confidence", "profit")}
                {renderScoreSelect("disciplineScore", "Discipline", "muted")}
                {renderScoreSelect("fatigueLevel", "Fatigue Level", "loss")}
                {renderSelect(
                  "emotionalStatePre",
                  "Emotional State (Pre-Trade)",
                  EMOTIONAL_STATE_OPTIONS,
                  EMOTION_LABELS as Record<string, string>
                )}
                {renderSelect(
                  "emotionalStatePost",
                  "Emotional State (Post-Trade)",
                  EMOTIONAL_STATE_OPTIONS,
                  EMOTION_LABELS as Record<string, string>
                )}
              </div>
              <div className="flex flex-wrap gap-4">
                {renderCheckbox("followedPlan", "Followed Plan")}
                {renderCheckbox("revengeTrade", "Revenge Trade")}
                {renderCheckbox("FOMOTrade", "FOMO Trade")}
                {renderCheckbox("hesitationTrade", "Hesitation")}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* ── Tags (Collapsible) ── */}
      <Card>
        <CardContent className="pt-4">
          <SectionHeader
            title="Tags"
            collapsed={collapsedSections.tags}
            onToggle={() => toggleSection("tags")}
          />
          {!collapsedSections.tags && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <TagInput
                label="Strategy Tags"
                tags={watch("strategyTags") || []}
                onChange={(tags) => setValue("strategyTags", tags)}
                placeholder="e.g. ICT, Supply/Demand"
              />
              <TagInput
                label="Setup Tags"
                tags={watch("setupTags") || []}
                onChange={(tags) => setValue("setupTags", tags)}
                placeholder="e.g. FVG, OB, Liquidity"
              />
              <TagInput
                label="Mistake Tags"
                tags={watch("mistakeTags") || []}
                onChange={(tags) => setValue("mistakeTags", tags)}
                placeholder="e.g. Moved SL, Early Exit"
              />
              <TagInput
                label="Psychology Tags"
                tags={watch("psychologyTags") || []}
                onChange={(tags) => setValue("psychologyTags", tags)}
                placeholder="e.g. Overtrading, Tilt"
              />
            </div>
          )}
        </CardContent>
      </Card>

      {/* ── Screenshots (Collapsible) ── */}
      <Card>
        <CardContent className="pt-4">
          <SectionHeader
            title="Screenshots"
            collapsed={collapsedSections.screenshots}
            onToggle={() => toggleSection("screenshots")}
          />
          {!collapsedSections.screenshots && (
            <div className="space-y-4">
              {screenshots.map((ss, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-1 md:grid-cols-4 gap-3 p-4 rounded-lg border border-border/50 bg-muted/20 relative"
                >
                  <div className="space-y-1.5">
                    <Label>Type</Label>
                    <select
                      value={ss.type}
                      onChange={(e) =>
                        updateScreenshot(idx, "type", e.target.value)
                      }
                      className={cn(
                        "flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm",
                        "focus:outline-none focus:ring-2 focus:ring-ring"
                      )}
                    >
                      {SCREENSHOT_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {t.charAt(0).toUpperCase() + t.slice(1)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Title</Label>
                    <Input
                      value={ss.title}
                      onChange={(e) =>
                        updateScreenshot(idx, "title", e.target.value)
                      }
                      placeholder="e.g. Entry setup"
                    />
                  </div>
                  <div className="space-y-1.5 md:col-span-2">
                    <Label>URL</Label>
                    <Input
                      value={ss.url}
                      onChange={(e) =>
                        updateScreenshot(idx, "url", e.target.value)
                      }
                      placeholder="https://i.imgur.com/..."
                    />
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => removeScreenshot(idx)}
                    className="absolute top-2 right-2 hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addScreenshot}
              >
                <Plus className="h-3.5 w-3.5 mr-1" />
                Add Screenshot
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* ── Notes (Collapsible) ── */}
      <Card>
        <CardContent className="pt-4">
          <SectionHeader
            title="Notes"
            collapsed={collapsedSections.notes}
            onToggle={() => toggleSection("notes")}
          />
          {!collapsedSections.notes && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="executionNotes">Execution Notes</Label>
                <Textarea
                  id="executionNotes"
                  placeholder="Describe your entry & exit reasoning..."
                  rows={3}
                  {...register("executionNotes")}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="reflectionNotes">Reflection Notes</Label>
                <Textarea
                  id="reflectionNotes"
                  placeholder="What went well? What could improve?"
                  rows={3}
                  {...register("reflectionNotes")}
                />
              </div>
              <div className="space-y-1.5 md:col-span-2">
                <Label htmlFor="lessonsLearned">Lessons Learned</Label>
                <Textarea
                  id="lessonsLearned"
                  placeholder="Key takeaways from this trade..."
                  rows={2}
                  {...register("lessonsLearned")}
                />
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* ── Bottom Actions ── */}
      <div className="flex items-center justify-end gap-2 pb-8 sticky bottom-0 bg-background/80 backdrop-blur-sm py-4 -mx-4 px-4 border-t border-border/50">
        <Button
          type="button"
          variant="outline"
          onClick={() => router.back()}
        >
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting} className="min-w-[140px]">
          {isSubmitting
            ? "Saving..."
            : isEditing
              ? "Save Changes"
              : "Create Trade"}
        </Button>
      </div>
    </form>
  );
}