"use client";

import { useQuery, useMutation } from "@tanstack/react-query";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useState } from "react";
import jsPDF from "jspdf";
import {
  ArrowLeft,
  Crosshair,
  Heart,
  Brain,
  Zap,
  Shield,
  CheckCircle,
  Activity,
  Edit3,
  Trash2,
  BookOpen,
  Target,
  AlertTriangle,
  TrendingUp,
  Flag,
  Clock,
  User,
  Download,
} from "lucide-react";
import api from "@/lib/api";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Skeleton } from "@/components/ui/Skeleton";
import { cn } from "@/lib/utils";
import type { JournalEntry } from "@/types";

// ─── Score Bar ──────────────────────────────────────────────────────────────

function ScoreBar({ value, max = 5, className, color }: { value: number; max?: number; className?: string; color?: string }) {
  return (
    <div className={cn("flex gap-1", className)}>
      {Array.from({ length: max }, (_, i) => (
        <div
          key={i}
          className={cn(
            "h-2.5 flex-1 rounded-full transition-colors",
            i < value ? (color ?? "bg-current opacity-90") : "bg-muted-foreground/15"
          )}
        />
      ))}
    </div>
  );
}

// ─── Feeling Badge ──────────────────────────────────────────────────────────

const FEELINGS_MAP: Record<string, { label: string; color: string }> = {
  feelingRelaxed: { label: "Relaxed", color: "border-emerald-400/30 text-emerald-400 bg-emerald-400/10" },
  feelingScared: { label: "Scared", color: "border-red-400/30 text-red-400 bg-red-400/10" },
  feelingRevenge: { label: "Revenge", color: "border-rose-500/30 text-rose-500 bg-rose-500/10" },
  feelingStressed: { label: "Stressed", color: "border-amber-400/30 text-amber-400 bg-amber-400/10" },
  feelingExcited: { label: "Excited", color: "border-yellow-400/30 text-yellow-400 bg-yellow-400/10" },
  feelingGood: { label: "Good", color: "border-green-400/30 text-green-400 bg-green-400/10" },
  feelingConfident: { label: "Confident", color: "border-blue-400/30 text-blue-400 bg-blue-400/10" },
  feelingBored: { label: "Bored", color: "border-gray-400/30 text-gray-400 bg-gray-400/10" },
  feelingFomo: { label: "FOMO", color: "border-orange-400/30 text-orange-400 bg-orange-400/10" },
  feelingYolo: { label: "YOLO", color: "border-pink-400/30 text-pink-400 bg-pink-400/10" },
  feelingFurious: { label: "Furious", color: "border-red-600/30 text-red-600 bg-red-600/10" },
} as const;

// ─── Section Wrapper ────────────────────────────────────────────────────────

function Section({ label, children }: { label: string; children: React.ReactNode }) {
  if (!children) return null;
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-medium">{label}</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="whitespace-pre-wrap text-sm text-muted-foreground">{children}</p>
      </CardContent>
    </Card>
  );
}

// ─── Main Page ──────────────────────────────────────────────────────────────

export default function JournalDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [isDeleting, setIsDeleting] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  const { data: entry, isLoading, error } = useQuery({
    queryKey: ["journal", id],
    queryFn: async () => {
      const res = await api.journal.getById(id);
      return res.data;
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => api.journal.delete(id),
    onSuccess: () => {
      router.push("/journal");
    },
  });

  const handleDelete = async () => {
    if (!confirm("Delete this journal entry? This cannot be undone.")) return;
    setIsDeleting(true);
    deleteMutation.mutate();
  };

  const handleDownloadPdf = () => {
    if (!entry) return;
    setIsDownloading(true);

    const pdf = new jsPDF("p", "mm", "a4");
    const pw = pdf.internal.pageSize.getWidth();
    const ph = pdf.internal.pageSize.getHeight();
    const m = 16;
    const cw = pw - m * 2;
    let y = m;

    // ── Minimal palette ──
    const C = {
      text: [30, 30, 30] as const,
      muted: [140, 140, 140] as const,
      line: [230, 230, 230] as const,
      fill: [247, 247, 249] as const,
      white: [255, 255, 255] as const,
      dot: [180, 180, 180] as const,
      dotFill: [60, 60, 60] as const,
    };

    function checkPage() {
      if (y > ph - m - 6) { pdf.addPage(); y = m; }
    }

    function divider() {
      checkPage(); y += 2;
      pdf.setDrawColor(...C.line);
      pdf.line(m, y, pw - m, y);
      y += 5;
    }

    function sectionTitle(title: string) {
      checkPage();
      pdf.setTextColor(...C.muted);
      pdf.setFontSize(7);
      pdf.setFont("helvetica", "bold");
      pdf.text(title.toUpperCase(), m, y);
      y += 5;
    }

    function bodyText(text: string) {
      if (!text) return;
      pdf.setTextColor(...C.text);
      pdf.setFontSize(9);
      pdf.setFont("helvetica", "normal");
      const lines = pdf.splitTextToSize(text, cw);
      lines.forEach((l: string) => {
        checkPage();
        pdf.text(l, m, y);
        y += 4.5;
      });
      y += 2;
    }

    function dotBar(val: number, max = 5) {
      const d = 2;
      const gap = 2.5;
      const startX = m + 28;
      for (let i = 0; i < max; i++) {
        pdf.setFillColor(i < val ? C.dotFill[0] : C.dot[0], i < val ? C.dotFill[1] : C.dot[1], i < val ? C.dotFill[2] : C.dot[2]);
        pdf.circle(startX + i * (d + gap), y - 1.5, d / 2, "F");
      }
    }

    function miniCard(label: string, value: string) {
      if (!value) return;
      checkPage();
      const lw = pdf.getTextWidth(label.toUpperCase());
      const vw = pdf.getTextWidth(value);
      const pad = 4;
      const w = Math.max(lw, vw) + pad * 2 + 4;
      pdf.setFillColor(...C.fill);
      pdf.roundedRect(pw - m - w, y - 3, w, 10, 1, 1, "F");
      pdf.setTextColor(...C.muted);
      pdf.setFontSize(6);
      pdf.setFont("helvetica", "bold");
      pdf.text(label.toUpperCase(), pw - m - w + pad, y + 1);
      pdf.setTextColor(...C.text);
      pdf.setFontSize(8);
      pdf.setFont("helvetica", "normal");
      pdf.text(value, pw - m - w + pad, y + 7);
    }

    // ═══════════════════════════ HEADER ═══════════════════════════
    pdf.setTextColor(...C.text);
    pdf.setFontSize(20);
    pdf.setFont("helvetica", "bold");
    pdf.text("Trade Journal", m, y);
    y += 8;

    const dateStr = new Date(entry.date).toLocaleDateString("en-US", {
      weekday: "short", month: "short", day: "numeric", year: "numeric",
    });

    pdf.setTextColor(...C.muted);
    pdf.setFontSize(8);
    pdf.setFont("helvetica", "normal");
    pdf.text(`${entry.pair || "—"}  ·  ${dateStr}  ·  ${entry.trader || "—"}`, m, y);
    if (entry.sessionTime) {
      miniCard("session", entry.sessionTime);
    }
    y += 10;

    divider();

    // ═══════════════════════════ EXECUTION ═══════════════════════════
    if (entry.executionRating) {
      sectionTitle("Execution Quality");

      const labels = ["Poor", "Fair", "Good", "Great", "Excellent"];
      const val = entry.executionRating;
      pdf.setTextColor(...C.text);
      pdf.setFontSize(14);
      pdf.setFont("helvetica", "bold");
      pdf.text(`${val}/5`, m, y + 1);
      pdf.setTextColor(...C.muted);
      pdf.setFontSize(8);
      pdf.setFont("helvetica", "normal");
      pdf.text(labels[val - 1] || "", m + 12, y + 1);

      const d = 2.5;
      const gap = 3;
      const startX = m + 38;
      for (let i = 0; i < 5; i++) {
        const c = i < val ? C.dotFill : C.dot;
        pdf.setFillColor(c[0], c[1], c[2]);
        pdf.circle(startX + i * (d + gap), y, d / 2, "F");
      }
      y += 8;

      if (entry.forcedOrWaited) {
        pdf.setTextColor(...C.muted);
        pdf.setFontSize(7);
        pdf.setFont("helvetica", "bold");
        pdf.text(entry.forcedOrWaited === "waited" ? "WAITED" : "FORCED", m, y);
        y += 8;
      }

      divider();
    }

    // ═══════════════════════════ STATE & FEELINGS ═══════════════════════════
    const stateItems: string[] = [];
    if (entry.stateOfMind) stateItems.push(entry.stateOfMind);
    if (entry.physicalState) stateItems.push(entry.physicalState);
    if (entry.sleptWell) stateItems.push("Rested");

    const activeFeelings = Object.entries(FEELINGS_MAP)
      .filter(([key]) => (entry as any)[key])
      .map(([, v]) => v.label);

    if (stateItems.length > 0 || activeFeelings.length > 0) {
      if (stateItems.length > 0) {
        sectionTitle("State of Mind");
        pdf.setTextColor(...C.text);
        pdf.setFontSize(9);
        pdf.setFont("helvetica", "normal");
        pdf.text(stateItems.join("  ·  "), m, y);
        y += 5;

        pdf.setTextColor(...C.muted);
        pdf.setFontSize(7);
        if (entry.energyLevel) {
          pdf.text(`Energy ${entry.energyLevel}/5`, m, y);
          dotBar(entry.energyLevel);
        }
        y += 8;
        divider();
      }

      if (activeFeelings.length > 0) {
        sectionTitle("Feelings");
        pdf.setTextColor(...C.text);
        pdf.setFontSize(9);
        pdf.setFont("helvetica", "normal");
        pdf.text(activeFeelings.join("  ·  "), m, y);
        y += 8;
        divider();
      }
    }

    // ═══════════════════════════ PREMARKET ═══════════════════════════
    if (entry.premarketChecklist) {
      sectionTitle("Premarket Checklist");
      bodyText(entry.premarketChecklist);
      divider();
    }

    if (entry.amAdgCycle) {
      sectionTitle("AM / ADG Cycle");
      bodyText(entry.amAdgCycle);
      divider();
    }

    // ═══════════════════════════ GOAL & NARRATIVE ═══════════════════════════
    if (entry.goal) { sectionTitle("Goal"); bodyText(entry.goal); divider(); }
    if (entry.narrativeExpectedSetup) { sectionTitle("Narrative — Expected Setup"); bodyText(entry.narrativeExpectedSetup); divider(); }
    if (entry.worstCaseScenario) { sectionTitle("Worst Case Scenario"); bodyText(entry.worstCaseScenario); divider(); }
    if (entry.whyTakeThisTrade) { sectionTitle("Why Take This Trade"); bodyText(entry.whyTakeThisTrade); divider(); }

    // ═══════════════════════════ RMP ═══════════════════════════
    if (entry.rmpTimeframe || entry.rmpDirection || entry.rmpWaitConfirm) {
      sectionTitle("Risk Management Plan");
      const rmpItems = [
        entry.rmpTimeframe && `T  ${entry.rmpTimeframe}`,
        entry.rmpDirection && `D  ${entry.rmpDirection}`,
        entry.rmpWaitConfirm && `W  ${entry.rmpWaitConfirm}`,
      ].filter(Boolean);
      pdf.setTextColor(...C.text);
      pdf.setFontSize(9);
      pdf.setFont("helvetica", "normal");
      pdf.text((rmpItems as string[]).join("     "), m, y);
      y += 8;
      divider();
    }

    // ═══════════════════════════ MENTAL CAPITAL ═══════════════════════════
    if (entry.mentalCapitalRisk != null) {
      sectionTitle("Mental Capital");
      pdf.setTextColor(...C.text);
      pdf.setFontSize(9);
      pdf.setFont("helvetica", "normal");
      pdf.text(`Risk: $${entry.mentalCapitalRisk}  ·  ${entry.mentalCapitalComfortable ? "Comfortable" : "Uncomfortable"}`, m, y);
      y += 8;
      divider();
    }

    // ═══════════════════════════ PCS ═══════════════════════════
    if (entry.expectedRR != null || entry.achievedRR != null) {
      sectionTitle("PCS");
      const pcsItems = [
        entry.expectedRR != null ? `Expected  ${entry.expectedRRisk ?? 1}:${entry.expectedRR}` : "",
        entry.achievedRR != null ? `Achieved  ${entry.achievedRRisk ?? 1}:${entry.achievedRR}` : "",
      ].filter(Boolean);
      pdf.setTextColor(...C.text);
      pdf.setFontSize(9);
      pdf.setFont("helvetica", "normal");
      pdf.text((pcsItems as string[]).join("     "), m, y);
      y += 8;
      divider();
    }

    // ═══════════════════════════ EXIT ═══════════════════════════
    const exitItems = [
      entry.exitSLTP,
      entry.exitBEPartial,
      entry.exitTrigger,
      entry.exitRMTF,
      entry.exitRVP,
    ].filter(Boolean);
    if (exitItems.length > 0) {
      sectionTitle("Exit");
      pdf.setTextColor(...C.text);
      pdf.setFontSize(9);
      pdf.setFont("helvetica", "normal");
      pdf.text((exitItems as string[]).join("  ·  "), m, y);
      y += 6;
    }

    const exitFlags = [
      entry.exitSignalTriggered && "Signal Triggered",
      entry.partialExit && "Partial",
      entry.tookProfit && "TP Hit",
      entry.optimumExit && "Optimum Exit",
    ].filter(Boolean);
    if (exitFlags.length > 0) {
      pdf.setTextColor(...C.muted);
      pdf.setFontSize(7);
      pdf.setFont("helvetica", "bold");
      pdf.text((exitFlags as string[]).join("  ·  "), m, y);
      y += 8;
      divider();
    } else if (exitItems.length > 0) {
      divider();
    }

    // ═══════════════════════════ PROCESS RATINGS ═══════════════════════════
    const ratings = [
      { label: "Narrative", val: entry.ratingNarrative },
      { label: "RMP", val: entry.ratingRMP },
      { label: "Checklist", val: entry.ratingChecklist },
      { label: "Exit", val: entry.ratingExit },
      { label: "Adherence", val: entry.ratingAdherence },
    ].filter((r) => r.val != null);
    if (ratings.length > 0) {
      sectionTitle("Process Ratings");

      pdf.setFillColor(...C.fill);
      pdf.roundedRect(m, y - 2, cw, ratings.length * 6 + 4, 1.5, 1.5, "F");

      ratings.forEach((r, i) => {
        const iy = y + i * 6;
        pdf.setTextColor(...C.text);
        pdf.setFontSize(7);
        pdf.setFont("helvetica", "normal");
        pdf.text(r.label, m + 3, iy + 2);

        const d = 1.5;
        const gap = 2;
        const sX = m + 28;
        for (let j = 0; j < 5; j++) {
          const c = j < r.val! ? C.dotFill : C.dot;
          pdf.setFillColor(c[0], c[1], c[2]);
          pdf.circle(sX + j * (d + gap), iy + 2, d / 2, "F");
        }

        pdf.setTextColor(...C.muted);
        pdf.setFontSize(6);
        pdf.setFont("helvetica", "normal");
        pdf.text(`${r.val}/5`, sX + 5 * (d + gap) + 2, iy + 2);
      });

      const avg = Math.round(ratings.reduce((s, r) => s + (r.val || 0), 0) / ratings.length);
      pdf.setTextColor(...C.text);
      pdf.setFontSize(10);
      pdf.setFont("helvetica", "bold");
      const avgStr = `${avg}/5`;
      const avgW = pdf.getTextWidth(avgStr);
      pdf.text(avgStr, pw - m - avgW - 3, y + ratings.length * 3 - 2);
      pdf.setTextColor(...C.muted);
      pdf.setFontSize(5);
      pdf.setFont("helvetica", "bold");
      pdf.text("AVG", pw - m - avgW - 3, y + ratings.length * 3 - 6);

      y += ratings.length * 6 + 8;
      divider();
    }

    // ═══════════════════════════ TEXT SECTIONS ═══════════════════════════
    const textSections: { label: string; body: string }[] = [
      { label: "Post-Trade Feelings", body: entry.postTradeFeelings || "" },
      { label: "Notes", body: entry.notes || "" },
      { label: "Observations", body: entry.observations || "" },
      { label: "What You Did Best", body: entry.whatYouDidBest || "" },
      { label: "PCS Notes", body: entry.pcsNotes || "" },
      { label: "Fear / Greed", body: entry.fearGreed || "" },
      { label: "Abundance", body: entry.abundance || "" },
      { label: "Doubt / Overconfidence", body: entry.doubtOverconfidence || "" },
    ];

    textSections.forEach((s) => {
      if (!s.body) return;
      sectionTitle(s.label);
      bodyText(s.body);
      divider();
    });

    // ═══════════════════════════ FOOTER ═══════════════════════════
    pdf.setTextColor(...C.muted);
    pdf.setFontSize(6);
    pdf.setFont("helvetica", "normal");
    const ft = "Trade like your life & family depends on it.";
    pdf.text(ft, (pw - pdf.getTextWidth(ft)) / 2, ph - 6);

    const dateStrFile = new Date(entry.date).toISOString().split("T")[0];
    pdf.save(`journal-${dateStrFile}-${entry.pair || "trade"}.pdf`);
    setIsDownloading(false);
  };

  if (isLoading) {
    return <DetailSkeleton />;
  }

  if (error || !entry) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <BookOpen className="mb-4 h-12 w-12 text-muted-foreground/50" />
        <h3 className="text-lg font-medium text-muted-foreground">
          Journal entry not found
        </h3>
        <p className="mt-1 text-sm text-muted-foreground/70">
          {error instanceof Error ? error.message : "This entry may have been deleted."}
        </p>
        <Button variant="outline" className="mt-4" asChild>
          <Link href="/journal">Back to Journal</Link>
        </Button>
      </div>
    );
  }

  const activeFeelings = Object.entries(FEELINGS_MAP).filter(
    ([key]) => (entry as any)[key]
  );

  const textSections: { label: string; content: string | null | undefined }[] = [
    { label: "Narrative: Expected Setup", content: entry.narrativeExpectedSetup },
    { label: "Worst Case Scenario", content: entry.worstCaseScenario },
    { label: "Why Take This Trade", content: entry.whyTakeThisTrade },
    { label: "Premarket Checklist", content: entry.premarketChecklist },
    { label: "AM/ADG Cycle", content: entry.amAdgCycle },
    { label: "Forced / Waited", content: entry.forcedOrWaited },
    { label: "Post-Trade Feelings", content: entry.postTradeFeelings },
    { label: "Notes", content: entry.notes },
    { label: "Observations", content: entry.observations },
    { label: "What You Did Best", content: entry.whatYouDidBest },
    { label: "PCS Notes", content: entry.pcsNotes },
    { label: "Fear / Greed", content: entry.fearGreed },
    { label: "Abundance", content: entry.abundance },
    { label: "Doubt / Overconfidence", content: entry.doubtOverconfidence },
  ];

  const nonEmptySections = textSections.filter((s) => s.content);

  const processRatings = [
    { key: "ratingNarrative", label: "1. Narrative" },
    { key: "ratingRMP", label: "2. RMP" },
    { key: "ratingChecklist", label: "3. Checklist" },
    { key: "ratingExit", label: "4. Exit" },
    { key: "ratingAdherence", label: "5. Adherence" },
  ] as const;

  return (
    <div className="animate-fade-in space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" className="h-8 w-8" asChild>
            <Link href="/journal">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight">
                {new Date(entry.date).toLocaleDateString("en-US", {
                  weekday: "short",
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })}
              </h1>
              <Badge variant="outline" className="font-mono text-xs">
                {entry.pair}
              </Badge>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
              {entry.trader && <span className="flex items-center gap-1"><User className="h-3 w-3" />{entry.trader}</span>}
              {entry.sessionTime && <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{entry.sessionTime}</span>}
              <span className="flex items-center gap-1"><Zap className="h-3 w-3" />Execution: {entry.executionRating}/5</span>
              <span className="flex items-center gap-1"><Activity className="h-3 w-3" />Energy: {entry.energyLevel}/5</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleDownloadPdf} disabled={isDownloading}>
            <Download className="mr-1.5 h-4 w-4" />
            {isDownloading ? "Downloading..." : "PDF"}
          </Button>
          <Button variant="outline" size="sm" asChild>
            <Link href={`/journal/${id}/edit`}>
              <Edit3 className="mr-1.5 h-4 w-4" />
              Edit
            </Link>
          </Button>
          <Button variant="destructive" size="sm" onClick={handleDelete} disabled={isDeleting}>
            <Trash2 className="mr-1.5 h-4 w-4" />
            {isDeleting ? "Deleting..." : "Delete"}
          </Button>
        </div>
      </div>

      {/* Exit Summary */}
      <div className="flex flex-wrap gap-2">
        {entry.exitSignalTriggered && <Badge variant="secondary" className="text-xs">Exit Signal Triggered</Badge>}
        {entry.partialExit && <Badge variant="secondary" className="text-xs">Partial Exit</Badge>}
        {entry.tookProfit && <Badge variant="secondary" className="text-xs text-profit">TP Hit</Badge>}
        {entry.optimumExit && <Badge variant="secondary" className="text-xs text-profit">Optimum Exit</Badge>}
        {entry.mentalCapitalComfortable && <Badge variant="secondary" className="text-xs">Risk Comfortable</Badge>}
        {entry.sleptWell && <Badge variant="secondary" className="text-xs">Slept Well</Badge>}
      </div>

      {/* Goal */}
      {entry.goal && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm font-medium">
              <Target className="h-4 w-4 text-emerald-400" />
              Goal
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="whitespace-pre-wrap text-sm text-muted-foreground">{entry.goal}</p>
          </CardContent>
        </Card>
      )}

      {/* State of Mind / Physical */}
      {(entry.stateOfMind || entry.physicalState) && (
        <div className="grid gap-6 lg:grid-cols-2">
          {entry.stateOfMind && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-sm font-medium">
                  <Brain className="h-4 w-4 text-rose-400" />
                  State of Mind
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="whitespace-pre-wrap text-sm text-muted-foreground">{entry.stateOfMind}</p>
              </CardContent>
            </Card>
          )}
          {entry.physicalState && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-sm font-medium">
                  <Heart className="h-4 w-4 text-rose-400" />
                  Physical State
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="whitespace-pre-wrap text-sm text-muted-foreground">{entry.physicalState}</p>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* RMP */}
      {(entry.rmpTimeframe || entry.rmpDirection || entry.rmpWaitConfirm) && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm font-medium">
              <Shield className="h-4 w-4 text-cyan-400" />
              RMP (Risk Management Plan)
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 text-sm sm:grid-cols-3">
            {entry.rmpTimeframe && (
              <div>
                <span className="text-xs font-medium text-muted-foreground">T- (Timeframe)</span>
                <p className="mt-0.5 text-muted-foreground">{entry.rmpTimeframe}</p>
              </div>
            )}
            {entry.rmpDirection && (
              <div>
                <span className="text-xs font-medium text-muted-foreground">D- (Direction)</span>
                <p className="mt-0.5 text-muted-foreground">{entry.rmpDirection}</p>
              </div>
            )}
            {entry.rmpWaitConfirm && (
              <div>
                <span className="text-xs font-medium text-muted-foreground">W- (Wait/Confirm)</span>
                <p className="mt-0.5 text-muted-foreground">{entry.rmpWaitConfirm}</p>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Mental Capital */}
      {entry.mentalCapitalRisk != null && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm font-medium">
              <Brain className="h-4 w-4 text-indigo-400" />
              Mental Capital
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-4 text-sm">
              <span className="text-muted-foreground">Risk: <span className="font-mono text-foreground">{entry.mentalCapitalRisk}</span></span>
              {entry.mentalCapitalComfortable !== undefined && (
                <span className={entry.mentalCapitalComfortable ? "text-profit" : "text-loss"}>
                  {entry.mentalCapitalComfortable ? "✓ Comfortable" : "✗ Not Comfortable"}
                </span>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Feelings */}
      {activeFeelings.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm font-medium">
              <Activity className="h-4 w-4 text-orange-400" />
              Feelings
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {activeFeelings.map(([key, { label, color }]) => (
                <Badge key={key} className={cn("text-xs", color)}>
                  {label}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* PCS */}
      {(entry.expectedRR != null || entry.achievedRR != null) && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm font-medium">
              <Target className="h-4 w-4 text-rose-400" />
              PCS
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-6 text-sm">
              {entry.expectedRR != null && (
                <span className="text-muted-foreground">Expected r:R <span className="font-mono text-foreground">{entry.expectedRRisk ?? 1}:{entry.expectedRR}</span></span>
              )}
              {entry.achievedRR != null && (
                <span className="text-muted-foreground">Achieved r:R <span className="font-mono text-foreground">{entry.achievedRRisk ?? 1}:{entry.achievedRR}</span></span>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Exit Details */}
      {(entry.exitSLTP || entry.exitBEPartial || entry.exitTrigger || entry.exitRMTF || entry.exitRVP) && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm font-medium">
              <Flag className="h-4 w-4 text-amber-400" />
              Exit Details
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 text-sm sm:grid-cols-2">
            {entry.exitSLTP && <div><span className="text-xs font-medium text-muted-foreground">SL/TP</span><p className="mt-0.5 text-muted-foreground">{entry.exitSLTP}</p></div>}
            {entry.exitBEPartial && <div><span className="text-xs font-medium text-muted-foreground">BE/Partial</span><p className="mt-0.5 text-muted-foreground">{entry.exitBEPartial}</p></div>}
            {entry.exitTrigger && <div><span className="text-xs font-medium text-muted-foreground">Trigger</span><p className="mt-0.5 text-muted-foreground">{entry.exitTrigger}</p></div>}
            {entry.exitRMTF && <div><span className="text-xs font-medium text-muted-foreground">R:MTF</span><p className="mt-0.5 text-muted-foreground">{entry.exitRMTF}</p></div>}
            {entry.exitRVP && <div><span className="text-xs font-medium text-muted-foreground">R:VP</span><p className="mt-0.5 text-muted-foreground">{entry.exitRVP}</p></div>}
          </CardContent>
        </Card>
      )}

      {/* Process Ratings */}
      {processRatings.some((r) => (entry as any)[r.key] != null) && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm font-medium">
              <CheckCircle className="h-4 w-4 text-emerald-400" />
              Process Ratings
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {processRatings.map((r) => {
              const val = (entry as any)[r.key] as number | undefined;
              if (val == null) return null;
              return (
                <div key={r.key} className="flex items-center justify-between gap-4">
                  <span className="text-sm text-muted-foreground">{r.label}</span>
                  <div className="flex items-center gap-2">
                    <ScoreBar value={val} max={5} className="w-20" color="bg-emerald-400" />
                    <span className="font-mono text-xs text-muted-foreground">{val}/5</span>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}

      {/* Text Sections */}
      {nonEmptySections.length > 0 && (
        <div className="grid gap-6 lg:grid-cols-2">
          {nonEmptySections.map((s) => (
            <Section key={s.label} label={s.label}>
              {s.content}
            </Section>
          ))}
        </div>
      )}

      {nonEmptySections.length === 0 && (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            No written reflections for this entry.
          </CardContent>
        </Card>
      )}
    </div>
  );
}

// ─── Skeleton ───────────────────────────────────────────────────────────────

function DetailSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Skeleton className="h-8 w-8 rounded-md" />
        <div className="space-y-2">
          <Skeleton className="h-6 w-64" />
          <Skeleton className="h-4 w-48" />
        </div>
      </div>
      <Skeleton className="h-[200px] w-full" />
      <Skeleton className="h-[150px] w-full" />
      <div className="grid gap-6 lg:grid-cols-2">
        <Skeleton className="h-[120px] w-full" />
        <Skeleton className="h-[120px] w-full" />
      </div>
    </div>
  );
}