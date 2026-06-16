"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import {
  ArrowLeft,
  Calendar,
  Heart,
  Brain,
  Zap,
  Shield,
  CheckCircle,
  Activity,
  Save,
  Trash2,
  Target,
  AlertTriangle,
  TrendingUp,
  User,
  Clock,
  Moon,
  Sun,
  Edit3,
  Crosshair,
  Flag,
} from "lucide-react";
import api from "@/lib/api";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { Textarea } from "@/components/ui/Textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { cn } from "@/lib/utils";
import type { JournalEntry } from "@/types";

// ─── Schema ─────────────────────────────────────────────────────────────────

const journalFormSchema = z.object({
  date: z.string().min(1, "Date is required"),

  // Trade Info
  trader: z.string().optional(),
  pair: z.string().min(1, "Pair is required"),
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
  mentalCapitalRisk: z.coerce.number().optional(),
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
  expectedRR: z.coerce.number().optional(),
  expectedRRisk: z.coerce.number().optional(),
  achievedRR: z.coerce.number().optional(),
  achievedRRisk: z.coerce.number().optional(),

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

  // Process Ratings
  ratingNarrative: z.number().int().min(1).max(5).optional(),
  ratingRMP: z.number().int().min(1).max(5).optional(),
  ratingChecklist: z.number().int().min(1).max(5).optional(),
  ratingExit: z.number().int().min(1).max(5).optional(),
  ratingAdherence: z.number().int().min(1).max(5).optional(),

  // Post-trade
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

type JournalFormValues = z.infer<typeof journalFormSchema>;

// ─── Score Dot Selector ─────────────────────────────────────────────────────

function ScoreSelect({
  value,
  onChange,
  colorClass,
  label,
  ariaLabel,
}: {
  value: number;
  onChange: (v: number) => void;
  colorClass: string;
  label: string;
  ariaLabel: string;
}) {
  const LABELS = ["Very Low", "Low", "Medium", "High", "Very High"];
  return (
    <div className="flex items-center gap-1.5" role="radiogroup" aria-label={ariaLabel}>
      {[1, 2, 3, 4, 5].map((score) => (
        <button
          key={score}
          type="button"
          role="radio"
          aria-checked={value === score}
          aria-label={`${label}: ${LABELS[score - 1]} (${score}/5)`}
          onClick={() => onChange(score)}
          className={cn(
            "h-5 w-5 rounded-full border transition-all duration-150",
            "hover:scale-110 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1",
            value >= score
              ? `bg-gradient-to-br ${colorClass} border-transparent shadow-sm`
              : "border-muted-foreground/30 bg-transparent"
          )}
        />
      ))}
    </div>
  );
}

// ─── Feeling Toggle ─────────────────────────────────────────────────────────

const FEELING_OPTIONS = [
  { key: "feelingRelaxed", label: "Relaxed", color: "text-emerald-400", active: "bg-emerald-400/20 border-emerald-400/50" },
  { key: "feelingScared", label: "Scared", color: "text-red-400", active: "bg-red-400/20 border-red-400/50" },
  { key: "feelingRevenge", label: "Revenge", color: "text-rose-500", active: "bg-rose-500/20 border-rose-500/50" },
  { key: "feelingStressed", label: "Stressed", color: "text-amber-400", active: "bg-amber-400/20 border-amber-400/50" },
  { key: "feelingExcited", label: "Excited", color: "text-yellow-400", active: "bg-yellow-400/20 border-yellow-400/50" },
  { key: "feelingGood", label: "Good", color: "text-green-400", active: "bg-green-400/20 border-green-400/50" },
  { key: "feelingConfident", label: "Confident", color: "text-blue-400", active: "bg-blue-400/20 border-blue-400/50" },
  { key: "feelingBored", label: "Bored", color: "text-gray-400", active: "bg-gray-400/20 border-gray-400/50" },
  { key: "feelingFomo", label: "FOMO", color: "text-orange-400", active: "bg-orange-400/20 border-orange-400/50" },
  { key: "feelingYolo", label: "YOLO", color: "text-pink-400", active: "bg-pink-400/20 border-pink-400/50" },
  { key: "feelingFurious", label: "Furious", color: "text-red-600", active: "bg-red-600/20 border-red-600/50" },
] as const;

// ─── Dropdown Options ───────────────────────────────────────────────────────

const SESSION_OPTIONS = [
  { value: "", label: "Select session" },
  { value: "asian", label: "Asian" },
  { value: "london", label: "London" },
  { value: "new_york", label: "New York" },
  { value: "london_ny_overlap", label: "London/NY Overlap" },
  { value: "asian_london_overlap", label: "Asian/London Overlap" },
] as const;

const STATE_OF_MIND_OPTIONS = [
  { value: "", label: "Select state" },
  { value: "calm", label: "Calm" },
  { value: "focused", label: "Focused" },
  { value: "confident", label: "Confident" },
  { value: "disciplined", label: "Disciplined" },
  { value: "patient", label: "Patient" },
  { value: "hesitant", label: "Hesitant" },
  { value: "fearful", label: "Fearful" },
  { value: "anxious", label: "Anxious" },
  { value: "fomo", label: "FOMO" },
  { value: "greedy", label: "Greedy" },
  { value: "overconfident", label: "Overconfident" },
  { value: "impulsive", label: "Impulsive" },
  { value: "frustrated", label: "Frustrated" },
  { value: "angry", label: "Angry" },
  { value: "revenge_trading", label: "Revenge Trading" },
  { value: "tired", label: "Tired" },
  { value: "burned_out", label: "Burned Out" },
  { value: "detached", label: "Detached" },
  { value: "euphoric", label: "Euphoric" },
  { value: "distracted", label: "Distracted" },
] as const;

const PHYSICAL_STATE_OPTIONS = [
  { value: "", label: "Select" },
  { value: "rested", label: "Rested" },
  { value: "tired", label: "Tired" },
  { value: "energetic", label: "Energetic" },
] as const;

const FORCED_WAITED_OPTIONS = [
  { value: "", label: "Select" },
  { value: "forced", label: "Forced" },
  { value: "waited", label: "Waited" },
] as const;

const TIMEFRAME_OPTIONS = [
  { value: "", label: "Select timeframe" },
  { value: "1m", label: "1m" },
  { value: "5m", label: "5m" },
  { value: "15m", label: "15m" },
  { value: "30m", label: "30m" },
  { value: "1h", label: "1h" },
  { value: "4h", label: "4h" },
  { value: "1d", label: "1d" },
  { value: "1w", label: "1w" },
  { value: "1M", label: "1M" },
] as const;

const DIRECTION_OPTIONS = [
  { value: "", label: "Select bias" },
  { value: "long_bias", label: "Long bias" },
  { value: "short_bias", label: "Short bias" },
] as const;

const EXIT_OPTIONS = [
  { value: "", label: "Select" },
  { value: "SL", label: "SL" },
  { value: "TP", label: "TP" },
] as const;

const BE_PARTIAL_OPTIONS = [
  { value: "", label: "Select" },
  { value: "BE", label: "BE" },
  { value: "Partial", label: "Partial" },
] as const;

// ─── Main Form Component ────────────────────────────────────────────────────

interface JournalFormProps {
  defaultValues?: Partial<JournalFormValues>;
  isEditing?: boolean;
  entryId?: string;
  isSubmitting?: boolean;
}

export default function JournalForm({
  defaultValues,
  isEditing = false,
  entryId,
  isSubmitting: externalSubmitting = false,
}: JournalFormProps) {
  const router = useRouter();
  const [isDeleting, setIsDeleting] = useState(false);

  const form = useForm<JournalFormValues>({
    resolver: zodResolver(journalFormSchema),
    defaultValues: {
      date: new Date().toISOString().split("T")[0],
      trader: "",
      pair: "",
      sessionTime: "",
      stateOfMind: "",
      energyLevel: 3,
      sleptWell: false,
      physicalState: "",
      premarketChecklist: "",
      amAdgCycle: "",
      goal: "",
      narrativeExpectedSetup: "",
      worstCaseScenario: "",
      whyTakeThisTrade: "",
      executionRating: 3,
      forcedOrWaited: "",
      rmpTimeframe: "",
      rmpDirection: "",
      rmpWaitConfirm: "",
      mentalCapitalRisk: undefined,
      mentalCapitalComfortable: false,
      feelingRelaxed: false,
      feelingScared: false,
      feelingRevenge: false,
      feelingStressed: false,
      feelingExcited: false,
      feelingGood: false,
      feelingConfident: false,
      feelingBored: false,
      feelingFomo: false,
      feelingYolo: false,
      feelingFurious: false,
      expectedRR: undefined,
      expectedRRisk: undefined,
      achievedRR: undefined,
      achievedRRisk: undefined,
      exitSLTP: "",
      exitBEPartial: "",
      exitTrigger: "",
      exitRMTF: "",
      exitRVP: "",
      exitSignalTriggered: false,
      partialExit: false,
      tookProfit: false,
      optimumExit: false,
      ratingNarrative: undefined,
      ratingRMP: undefined,
      ratingChecklist: undefined,
      ratingExit: undefined,
      ratingAdherence: undefined,
      postTradeFeelings: "",
      notes: "",
      observations: "",
      whatYouDidBest: "",
      pcsNotes: "",
      fearGreed: "",
      abundance: "",
      doubtOverconfidence: "",
      ...defaultValues,
    },
  });

  const { register, handleSubmit, watch, setValue, formState } = form;
  const { errors } = formState;

  const createMutation = useMutation({
    mutationFn: (data: JournalFormValues) => api.journal.create(data),
    onSuccess: (res) => {
      router.push(`/journal/${res.data._id}`);
    },
  });

  const updateMutation = useMutation({
    mutationFn: (data: JournalFormValues) =>
      api.journal.update(entryId!, data),
    onSuccess: () => {
      router.push(`/journal/${entryId}`);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => api.journal.delete(entryId!),
    onSuccess: () => {
      router.push("/journal");
    },
  });

  const onSubmit = (data: JournalFormValues) => {
    if (isEditing) {
      updateMutation.mutate(data);
    } else {
      createMutation.mutate(data);
    }
  };

  const handleDelete = async () => {
    if (!confirm("Delete this journal entry? This cannot be undone.")) return;
    setIsDeleting(true);
    deleteMutation.mutate();
  };

  const isSubmitting =
    externalSubmitting ||
    createMutation.isPending ||
    updateMutation.isPending;

  const submitError = createMutation.error || updateMutation.error;

  function FeelingToggle({ fieldKey, label, color, active }: { fieldKey: string; label: string; color: string; active: string }) {
    const checked = watch(fieldKey as keyof JournalFormValues) as boolean;
    return (
      <button
        type="button"
        onClick={() => setValue(fieldKey as keyof JournalFormValues, !checked, { shouldDirty: true })}
        className={cn(
          "flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition-all",
          "hover:scale-[1.02] active:scale-95",
          checked
            ? `${active} border`
            : "border-muted-foreground/20 bg-transparent text-muted-foreground/60 hover:text-foreground"
        )}
      >
        <div className={cn("h-2 w-2 rounded-full", checked ? color : "bg-muted-foreground/30")} />
        {label}
      </button>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="animate-fade-in space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => router.back()}
            className="h-8 w-8 mt-1"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <p className="text-xs font-medium uppercase tracking-widest text-primary/80">
              Trade like your life &amp; family depends on it.
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight">
              {isEditing ? "Edit Journal Entry" : "New Journal Entry"}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {isEditing
                ? "Update your forex trade journal reflection."
                : "Log your pre-trade plan and post-trade review."}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isEditing && (
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={handleDelete}
              disabled={isDeleting}
            >
              <Trash2 className="mr-1.5 h-4 w-4" />
              {isDeleting ? "Deleting..." : "Delete"}
            </Button>
          )}
        </div>
      </div>

      {/* ─── Trade Info ────────────────────────────────────────────── */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Crosshair className="h-4 w-4 text-primary" />
            Trade Details
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1.5">
              <Label htmlFor="trader" className="text-xs font-medium">Trader</Label>
              <Input id="trader" placeholder="Your name" {...register("trader")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pair" className="text-xs font-medium">
                Pair <span className="text-destructive">*</span>
              </Label>
              <Input id="pair" placeholder="EUR/USD" {...register("pair")} />
              {errors.pair && <p className="text-xs text-destructive">{errors.pair.message}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="sessionTime" className="text-xs font-medium">Session Time</Label>
              <select id="sessionTime" className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 transition-colors duration-200" {...register("sessionTime")}>
                {SESSION_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="date" className="flex items-center gap-1.5 text-xs font-medium">
                <Calendar className="h-3 w-3" /> Date
              </Label>
              <Input id="date" type="date" {...register("date")} />
              {errors.date && <p className="text-xs text-destructive">{errors.date.message}</p>}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ─── Emotional & Physical State ─────────────────────────────── */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Heart className="h-4 w-4 text-rose-400" />
            How Are You Feeling Emotionally?
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="stateOfMind" className="text-xs font-medium">State of the Mind</Label>
              <select id="stateOfMind" className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 transition-colors duration-200" {...register("stateOfMind")}>
                {STATE_OF_MIND_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="physicalState" className="text-xs font-medium">Are you Physically?</Label>
              <select id="physicalState" className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 transition-colors duration-200" {...register("physicalState")}>
                {PHYSICAL_STATE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-end gap-6">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Energy Level</Label>
              <ScoreSelect
                value={watch("energyLevel")}
                onChange={(v) => setValue("energyLevel", v, { shouldValidate: true })}
                colorClass="from-sky-500 to-blue-400"
                label="Energy"
                ariaLabel="Energy level"
              />
            </div>
            <div className="flex items-center gap-2 pb-0.5">
              <input
                type="checkbox"
                id="sleptWell"
                className="h-4 w-4 rounded border-muted-foreground/30 accent-primary"
                {...register("sleptWell")}
              />
              <Label htmlFor="sleptWell" className="text-xs font-medium cursor-pointer">Did you sleep well?</Label>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ─── Premarket Checklist ────────────────────────────────────── */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <ClipboardIcon className="h-4 w-4 text-amber-400" />
            Premarket Checklist
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="premarketChecklist" className="text-xs font-medium">Markups</Label>
              <Textarea
                id="premarketChecklist"
                placeholder="Key levels, structure, order flow..."
                className="min-h-[80px] resize-y text-sm"
                {...register("premarketChecklist")}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="amAdgCycle" className="text-xs font-medium">AM/ADG Cycle</Label>
              <Textarea
                id="amAdgCycle"
                placeholder="Asian range, London open, NY open..."
                className="min-h-[80px] resize-y text-sm"
                {...register("amAdgCycle")}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ─── Goal & Narrative ───────────────────────────────────────── */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Target className="h-4 w-4 text-emerald-400" />
            Goal &amp; Narrative
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="goal" className="text-xs font-medium">Goal</Label>
            <Input id="goal" placeholder="What is your goal for this trade/session?" {...register("goal")} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="narrativeExpectedSetup" className="text-xs font-medium">Narrative: Expected Setup</Label>
            <Textarea
              id="narrativeExpectedSetup"
              placeholder="Describe the setup you expect to see..."
              className="min-h-[80px] resize-y text-sm"
              {...register("narrativeExpectedSetup")}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="worstCaseScenario" className="flex items-center gap-1.5 text-xs font-medium">
                <AlertTriangle className="h-3 w-3 text-amber-400" /> Worst Case Scenario
              </Label>
              <Textarea
                id="worstCaseScenario"
                placeholder="What could go wrong?"
                className="min-h-[80px] resize-y text-sm"
                {...register("worstCaseScenario")}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="whyTakeThisTrade" className="flex items-center gap-1.5 text-xs font-medium">
                <TrendingUp className="h-3 w-3 text-blue-400" /> Why Should You Take This Trade?
              </Label>
              <Textarea
                id="whyTakeThisTrade"
                placeholder="High probability reasons..."
                className="min-h-[80px] resize-y text-sm"
                {...register("whyTakeThisTrade")}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ─── Execution & RMP ────────────────────────────────────────── */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Zap className="h-4 w-4 text-purple-400" />
              Execution
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label className="text-xs font-medium">Rating</Label>
              <ScoreSelect
                value={watch("executionRating")}
                onChange={(v) => setValue("executionRating", v, { shouldValidate: true })}
                colorClass="from-purple-500 to-violet-400"
                label="Execution"
                ariaLabel="Execution rating"
              />
              <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-muted-foreground/50">
                <span>Forced</span>
                <span>Waited</span>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="forcedOrWaited" className="text-xs font-medium">Forced / Waited</Label>
              <select id="forcedOrWaited" className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 transition-colors duration-200" {...register("forcedOrWaited")}>
                {FORCED_WAITED_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Shield className="h-4 w-4 text-cyan-400" />
              RMP (Risk Management Plan)
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="rmpTimeframe" className="text-xs font-medium">T- (Timeframe)</Label>
              <select id="rmpTimeframe" className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 transition-colors duration-200" {...register("rmpTimeframe")}>
                {TIMEFRAME_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="rmpDirection" className="text-xs font-medium">D- (Direction)</Label>
              <select id="rmpDirection" className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 transition-colors duration-200" {...register("rmpDirection")}>
                {DIRECTION_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="rmpWaitConfirm" className="text-xs font-medium">W- (Wait / Confirm)</Label>
              <Input id="rmpWaitConfirm" placeholder="What confirmation are you waiting for?" {...register("rmpWaitConfirm")} />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ─── Mental Capital ─────────────────────────────────────────── */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Brain className="h-4 w-4 text-indigo-400" />
            Mental Capital
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap items-end gap-6">
            <div className="space-y-1.5">
              <Label htmlFor="mentalCapitalRisk" className="text-xs font-medium">Risk Amount</Label>
              <Input id="mentalCapitalRisk" type="number" step="0.01" placeholder="0.00" className="w-32" {...register("mentalCapitalRisk")} />
            </div>
            <div className="flex items-center gap-2 pb-0.5">
              <input
                type="checkbox"
                id="mentalCapitalComfortable"
                className="h-4 w-4 rounded border-muted-foreground/30 accent-primary"
                {...register("mentalCapitalComfortable")}
              />
              <Label htmlFor="mentalCapitalComfortable" className="text-xs font-medium cursor-pointer">Comfortable with this risk?</Label>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ─── Feelings ───────────────────────────────────────────────── */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Activity className="h-4 w-4 text-orange-400" />
            Feelings
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {FEELING_OPTIONS.map((opt) => {
              const { key, ...rest } = opt;
              return <FeelingToggle key={key} fieldKey={key} {...rest} />;
            })}
          </div>
        </CardContent>
      </Card>

      {/* ─── PCS & Exit ─────────────────────────────────────────────── */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Target className="h-4 w-4 text-rose-400" />
              PCS
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Expected r:R</Label>
              <div className="flex items-center gap-2">
                <Input type="number" step="0.1" min="0" placeholder="1" className="w-16" {...register("expectedRRisk")} />
                <span className="text-muted-foreground">:</span>
                <Input type="number" step="0.1" min="0" placeholder="2" className="w-16" {...register("expectedRR")} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Achieved r:R</Label>
              <div className="flex items-center gap-2">
                <Input type="number" step="0.1" min="0" placeholder="1" className="w-16" {...register("achievedRRisk")} />
                <span className="text-muted-foreground">:</span>
                <Input type="number" step="0.1" min="0" placeholder="1.5" className="w-16" {...register("achievedRR")} />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Flag className="h-4 w-4 text-amber-400" />
              Exit
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1.5">
                <Label htmlFor="exitSLTP" className="text-xs font-medium">SL/TP</Label>
                <select id="exitSLTP" className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 transition-colors duration-200" {...register("exitSLTP")}>
                  {EXIT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="exitBEPartial" className="text-xs font-medium">BE/Partial</Label>
                <select id="exitBEPartial" className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 transition-colors duration-200" {...register("exitBEPartial")}>
                  {BE_PARTIAL_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="exitTrigger" className="text-xs font-medium">Trigger?</Label>
                <Input id="exitTrigger" placeholder="What triggered exit?" {...register("exitTrigger")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="exitRMTF" className="text-xs font-medium">R:MTF</Label>
                <Input id="exitRMTF" placeholder="Multi-timeframe?" {...register("exitRMTF")} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="exitRVP" className="text-xs font-medium">R:VP</Label>
              <Input id="exitRVP" placeholder="Volume Profile?" {...register("exitRVP")} />
            </div>
            <div className="flex flex-wrap items-center gap-4 pt-1">
              <label className="flex items-center gap-1.5 text-xs font-medium cursor-pointer">
                <input type="checkbox" className="h-3.5 w-3.5 rounded accent-primary" {...register("exitSignalTriggered")} />
                Exit Signal Triggered?
              </label>
              <label className="flex items-center gap-1.5 text-xs font-medium cursor-pointer">
                <input type="checkbox" className="h-3.5 w-3.5 rounded accent-primary" {...register("partialExit")} />
                Partial?
              </label>
              <label className="flex items-center gap-1.5 text-xs font-medium cursor-pointer">
                <input type="checkbox" className="h-3.5 w-3.5 rounded accent-primary" {...register("tookProfit")} />
                TP?
              </label>
              <label className="flex items-center gap-1.5 text-xs font-medium cursor-pointer">
                <input type="checkbox" className="h-3.5 w-3.5 rounded accent-primary" {...register("optimumExit")} />
                Optimum Exit?
              </label>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ─── Process Ratings ────────────────────────────────────────── */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <CheckCircle className="h-4 w-4 text-emerald-400" />
            Rating (Process Based)
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {[
            { key: "ratingNarrative", label: "1. Narrative?" },
            { key: "ratingRMP", label: "2. RMP?" },
            { key: "ratingChecklist", label: "3. Checklist?" },
            { key: "ratingExit", label: "4. Exit?" },
            { key: "ratingAdherence", label: "5. Adherence?" },
          ].map(({ key, label }) => {
            const val = (watch(key as keyof JournalFormValues) as number) ?? 0;
            return (
              <div key={key} className="flex items-center justify-between gap-4">
                <span className="text-sm font-medium">{label}</span>
                <ScoreSelect
                  value={val}
                  onChange={(v) => setValue(key as keyof JournalFormValues, v, { shouldValidate: true })}
                  colorClass="from-emerald-500 to-green-400"
                  label={label}
                  ariaLabel={label}
                />
              </div>
            );
          })}
        </CardContent>
      </Card>

      {/* ─── Post-trade Reflection ──────────────────────────────────── */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Edit3 className="h-4 w-4 text-blue-400" />
            Now the Trade Is Closed — Write Down Your Feelings
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Textarea
            placeholder="Neutralize your emotions. What came up during/after the trade?"
            className="min-h-[100px] resize-y text-sm"
            {...register("postTradeFeelings")}
          />
        </CardContent>
      </Card>

      {/* ─── Notes & Observations ───────────────────────────────────── */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Notes</CardTitle>
          </CardHeader>
          <CardContent>
            <Textarea
              placeholder="General notes about the trade..."
              className="min-h-[100px] resize-y text-sm"
              {...register("notes")}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Observations</CardTitle>
          </CardHeader>
          <CardContent>
            <Textarea
              placeholder="What did you observe in the market?"
              className="min-h-[100px] resize-y text-sm"
              {...register("observations")}
            />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">What You Did Best</CardTitle>
        </CardHeader>
        <CardContent>
          <Textarea
            placeholder="Highlight your best execution or decision today..."
            className="min-h-[80px] resize-y text-sm"
            {...register("whatYouDidBest")}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-sm">
            <Target className="h-3.5 w-3.5 text-rose-400" />
            PCS Notes
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Textarea
            placeholder="Performance Coaching System notes..."
            className="min-h-[80px] resize-y text-sm"
            {...register("pcsNotes")}
          />
        </CardContent>
      </Card>

      {/* ─── Final Reflection ───────────────────────────────────────── */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <Zap className="h-3.5 w-3.5 text-amber-400" />
              Fear / Greed
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Textarea
              placeholder="Fear, greed, or a balance?"
              className="min-h-[80px] resize-y text-sm"
              {...register("fearGreed")}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <TrendingUp className="h-3.5 w-3.5 text-emerald-400" />
              Abundance
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Textarea
              placeholder="Are you trading from abundance or scarcity?"
              className="min-h-[80px] resize-y text-sm"
              {...register("abundance")}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <AlertTriangle className="h-3.5 w-3.5 text-red-400" />
              Doubt / Overconfidence
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Textarea
              placeholder="Did doubt or overconfidence affect you?"
              className="min-h-[80px] resize-y text-sm"
              {...register("doubtOverconfidence")}
            />
          </CardContent>
        </Card>
      </div>

      {/* Bottom Actions */}
      <div className="flex items-center justify-end gap-2 pb-8 sticky bottom-0 bg-background/80 backdrop-blur-sm py-4 -mx-4 px-4 border-t border-border/50">
        {submitError && (
          <p className="mr-auto text-xs text-destructive">
            {((submitError as any)?.error ||
              (submitError as any)?.message) || ""}
          </p>
        )}
        <Button type="button" variant="outline" onClick={() => router.back()}>
          Cancel
        </Button>
        {isEditing && (
          <Button
            type="button"
            variant="destructive"
            size="sm"
            onClick={handleDelete}
            disabled={isDeleting}
          >
            <Trash2 className="mr-1.5 h-4 w-4" />
            {isDeleting ? "Deleting..." : "Delete"}
          </Button>
        )}
        <Button type="submit" disabled={isSubmitting} className="min-w-[140px]">
          {isSubmitting ? "Saving..." : isEditing ? "Update Entry" : "Save Entry"}
        </Button>
      </div>
    </form>
  );
}

function ClipboardIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="8" y="2" width="8" height="4" rx="1" ry="1" />
      <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
      <path d="M12 11h4" /><path d="M12 16h4" /><path d="M8 11h.01" /><path d="M8 16h.01" />
    </svg>
  );
}

export { journalFormSchema };
export type { JournalFormValues };