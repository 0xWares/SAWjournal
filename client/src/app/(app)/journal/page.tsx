"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useState, useCallback } from "react";
import jsPDF from "jspdf";
import {
  BookOpen,
  Plus,
  Crosshair,
  Target,
  Zap,
  Heart,
  Flag,
  Edit3,
  Trash2,
  Download,
} from "lucide-react";
import api from "@/lib/api";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { Badge } from "@/components/ui/Badge";
import { cn } from "@/lib/utils";
import type { JournalEntry } from "@/types";

const FEELINGS_MAP: Record<string, { label: string; color: string }> = {
  feelingRelaxed: { label: "Relaxed", color: "text-emerald-400" },
  feelingConfident: { label: "Confident", color: "text-blue-400" },
  feelingGood: { label: "Good", color: "text-green-400" },
  feelingExcited: { label: "Excited", color: "text-yellow-400" },
  feelingFomo: { label: "FOMO", color: "text-orange-400" },
  feelingYolo: { label: "YOLO", color: "text-pink-400" },
  feelingStressed: { label: "Stressed", color: "text-amber-400" },
  feelingScared: { label: "Scared", color: "text-red-400" },
  feelingRevenge: { label: "Revenge", color: "text-rose-500" },
  feelingBored: { label: "Bored", color: "text-gray-400" },
  feelingFurious: { label: "Furious", color: "text-red-600" },
} as const;

function addEntryToPdf(pdf: jsPDF, entry: JournalEntry, showHeader?: boolean) {
  const pw = pdf.internal.pageSize.getWidth();
  const ph = pdf.internal.pageSize.getHeight();
  const m = 16;
  const cw = pw - m * 2;

  const C = {
    text: [30, 30, 30] as const,
    muted: [140, 140, 140] as const,
    line: [230, 230, 230] as const,
    fill: [247, 247, 249] as const,
    white: [255, 255, 255] as const,
    dot: [180, 180, 180] as const,
    dotFill: [60, 60, 60] as const,
  };

  let y = showHeader ? 22 : 20;

  function checkPage() {
    if (y > ph - m - 6) { pdf.addPage(); y = m; }
  }

  function divider() {
    checkPage(); y += 1;
    pdf.setDrawColor(...C.line);
    pdf.line(m, y, pw - m, y);
    y += 4;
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
      const c = i < val ? C.dotFill : C.dot;
      pdf.setFillColor(c[0], c[1], c[2]);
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
  if (showHeader) {
    pdf.setTextColor(...C.text);
    pdf.setFontSize(20);
    pdf.setFont("helvetica", "bold");
    pdf.text("Trade Journal", m, y);
    y += 8;
  }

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
    const d = 2.5, gap = 3, startX = m + 38;
    for (let i = 0; i < 5; i++) {
      const cDot = i < val ? C.dotFill : C.dot;
      pdf.setFillColor(cDot[0], cDot[1], cDot[2]);
      pdf.circle(startX + i * (d + gap), y, d / 2, "F");
    }
    y += 6;
    if (entry.forcedOrWaited) {
      pdf.setTextColor(...C.muted);
      pdf.setFontSize(7);
      pdf.setFont("helvetica", "bold");
      pdf.text(entry.forcedOrWaited === "waited" ? "WAITED" : "FORCED", m, y);
      y += 4.5;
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
    sectionTitle("State & Feelings");

    if (stateItems.length > 0) {
      pdf.setTextColor(...C.text);
      pdf.setFontSize(9);
      pdf.setFont("helvetica", "normal");
      pdf.text(stateItems.join("  ·  "), m, y);
    }
    if (entry.energyLevel) {
      pdf.setTextColor(...C.muted);
      pdf.setFontSize(7);
      pdf.text(`Energy ${entry.energyLevel}/5`, m + 50, y);
      dotBar(entry.energyLevel);
    }
    y += 4.5;

    if (activeFeelings.length > 0) {
      pdf.setTextColor(...C.muted);
      pdf.setFontSize(7);
      pdf.setFont("helvetica", "bold");
      pdf.text(activeFeelings.join("  ·  "), m, y);
      y += 4.5;
    }

    divider();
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
  const narrativeItems: { label: string; body: string }[] = [];
  if (entry.goal) narrativeItems.push({ label: "Goal", body: entry.goal });
  if (entry.narrativeExpectedSetup) narrativeItems.push({ label: "Narrative", body: entry.narrativeExpectedSetup });

  if (narrativeItems.length > 0) {
    sectionTitle("Plan");
    const colW = (cw - 4) / 2;
    narrativeItems.forEach((item, i) => {
      const x = m + (i % 2 === 0 ? 0 : colW + 4);
      pdf.setTextColor(...C.muted);
      pdf.setFontSize(7);
      pdf.setFont("helvetica", "bold");
      pdf.text(item.label.toUpperCase(), x, y);
      pdf.setTextColor(...C.text);
      pdf.setFontSize(8);
      pdf.setFont("helvetica", "normal");
      const lines = pdf.splitTextToSize(item.body, colW - 2);
      lines.forEach((l: string, j: number) => {
        const ly = y + 4 + j * 3.2;
        if (ly > ph - m - 6) { pdf.addPage(); y = m + 4; }
        pdf.text(l, x, ly);
      });
      if (i % 2 === 1 || i === narrativeItems.length - 1) {
        y += Math.max(
          (pdf.splitTextToSize(narrativeItems[i - (i % 2)]?.body || "", colW - 2) || []).length,
          (pdf.splitTextToSize(narrativeItems[i]?.body || "", colW - 2) || []).length
        ) * 3.2 + 6;
      }
    });
    divider();
  }

  if (entry.worstCaseScenario || entry.whyTakeThisTrade) {
    const items: { label: string; body: string }[] = [];
    if (entry.worstCaseScenario) items.push({ label: "Worst Case", body: entry.worstCaseScenario });
    if (entry.whyTakeThisTrade) items.push({ label: "Why Take", body: entry.whyTakeThisTrade });
    sectionTitle("Scenarios");
    const colW = (cw - 4) / 2;
    items.forEach((item, i) => {
      const x = m + (i % 2 === 0 ? 0 : colW + 4);
      pdf.setTextColor(...C.muted);
      pdf.setFontSize(7);
      pdf.setFont("helvetica", "bold");
      pdf.text(item.label.toUpperCase(), x, y);
      pdf.setTextColor(...C.text);
      pdf.setFontSize(8);
      pdf.setFont("helvetica", "normal");
      const lines = pdf.splitTextToSize(item.body, colW - 2);
      lines.forEach((l: string, j: number) => {
        const ly = y + 4 + j * 3.2;
        if (ly > ph - m - 6) { pdf.addPage(); y = m + 4; }
        pdf.text(l, x, ly);
      });
      if (i % 2 === 1 || i === items.length - 1) {
        y += Math.max(
          (pdf.splitTextToSize(items[i - (i % 2)]?.body || "", colW - 2) || []).length,
          (pdf.splitTextToSize(items[i]?.body || "", colW - 2) || []).length
        ) * 3.2 + 6;
      }
    });
    divider();
  }

  // ═══════════════════════════ RMP + CAPITAL ═══════════════════════════
  const hasRMP = entry.rmpTimeframe || entry.rmpDirection || entry.rmpWaitConfirm;
  const hasCapital = entry.mentalCapitalRisk != null;

  if (hasRMP || hasCapital) {
    sectionTitle("Risk");
    if (hasRMP) {
      const rmpItems = [
        entry.rmpTimeframe && `T  ${entry.rmpTimeframe}`,
        entry.rmpDirection && `D  ${entry.rmpDirection}`,
        entry.rmpWaitConfirm && `W  ${entry.rmpWaitConfirm}`,
      ].filter(Boolean);
      pdf.setTextColor(...C.text);
      pdf.setFontSize(9);
      pdf.setFont("helvetica", "normal");
      pdf.text((rmpItems as string[]).join("     "), m, y);
      y += 4.5;
    }
    if (hasCapital) {
      pdf.setTextColor(...C.muted);
      pdf.setFontSize(8);
      pdf.setFont("helvetica", "normal");
      let mc = `Risk $${entry.mentalCapitalRisk}`;
      if (entry.mentalCapitalComfortable !== undefined) {
        mc += entry.mentalCapitalComfortable ? "  ·  Comfortable" : "  ·  Uncomfortable";
      }
      pdf.text(mc, m, y);
      y += 4.5;
    }
    divider();
  }

  // ═══════════════════════════ PCS + EXIT ═══════════════════════════
  const hasPCS = entry.expectedRR != null || entry.achievedRR != null;
  const exitItems = [
    entry.exitSLTP, entry.exitBEPartial, entry.exitTrigger,
    entry.exitRMTF, entry.exitRVP,
  ].filter(Boolean);
  const exitFlags = [
    entry.exitSignalTriggered && "Signal Triggered",
    entry.partialExit && "Partial",
    entry.tookProfit && "TP Hit",
    entry.optimumExit && "Optimum Exit",
  ].filter(Boolean);

  if (hasPCS || exitItems.length > 0 || exitFlags.length > 0) {
    sectionTitle("Exit");
    const rowParts: string[] = [];
    if (entry.expectedRR != null) rowParts.push(`Exp  ${entry.expectedRRisk ?? 1}:${entry.expectedRR}`);
    if (entry.achievedRR != null) rowParts.push(`Ach  ${entry.achievedRRisk ?? 1}:${entry.achievedRR}`);
    if (exitItems.length > 0) rowParts.push(exitItems.join("  ·  "));
    pdf.setTextColor(...C.text);
    pdf.setFontSize(8);
    pdf.setFont("helvetica", "normal");
    pdf.text(rowParts.join("     "), m, y);
    y += 4.5;
    if (exitFlags.length > 0) {
      pdf.setTextColor(...C.muted);
      pdf.setFontSize(7);
      pdf.setFont("helvetica", "bold");
      pdf.text((exitFlags as string[]).join("  ·  "), m, y);
      y += 4.5;
    }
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
    const cols = 3, gap2 = 6, iw = (cw - gap2 * (cols - 1)) / cols;
    const rows = Math.ceil(ratings.length / cols);
    pdf.setFillColor(...C.fill);
    pdf.roundedRect(m, y - 2, cw, rows * 6 + 4, 1.5, 1.5, "F");
    ratings.forEach((r, i) => {
      const col = i % cols, row = Math.floor(i / cols);
      const ix = m + col * (iw + gap2);
      const iy = y + row * 6;
      pdf.setTextColor(...C.text);
      pdf.setFontSize(7);
      pdf.setFont("helvetica", "normal");
      pdf.text(r.label, ix + 3, iy + 2);
      const dd = 1.5, dg = 2, sx = ix + 28;
      for (let j = 0; j < 5; j++) {
        const c = j < r.val! ? C.dotFill : C.dot;
        pdf.setFillColor(c[0], c[1], c[2]);
        pdf.circle(sx + j * (dd + dg), iy + 2, dd / 2, "F");
      }
      pdf.setTextColor(...C.muted);
      pdf.setFontSize(6);
      pdf.text(`${r.val}/5`, sx + 5 * (dd + dg) + 2, iy + 2);
    });
    const avg = Math.round(ratings.reduce((s, r) => s + (r.val || 0), 0) / ratings.length);
    pdf.setTextColor(...C.text);
    pdf.setFontSize(10);
    pdf.setFont("helvetica", "bold");
    const avgStr = `${avg}/5`;
    const avgW = pdf.getTextWidth(avgStr);
    pdf.text(avgStr, pw - m - avgW - 3, y + rows * 6 + 2);
    pdf.setTextColor(...C.muted);
    pdf.setFontSize(5);
    pdf.setFont("helvetica", "bold");
    pdf.text("AVG", pw - m - avgW - 3, y + rows * 6 - 2);
    y += rows * 6 + 4 + 4;
    divider();
  }

  // ═══════════════════════════ TEXT SECTIONS (ROW-WISE) ═══════════════════════════
  const textSections: { label: string; body: string }[] = [
    { label: "What You Did Best", body: entry.whatYouDidBest || "" },
    { label: "Post-Trade Feelings", body: entry.postTradeFeelings || "" },
    { label: "PCS Notes", body: entry.pcsNotes || "" },
    { label: "Notes", body: entry.notes || "" },
    { label: "Observations", body: entry.observations || "" },
    { label: "Fear / Greed", body: entry.fearGreed || "" },
    { label: "Abundance", body: entry.abundance || "" },
    { label: "Doubt / Overconfidence", body: entry.doubtOverconfidence || "" },
  ];

  const filled = textSections.filter((s) => s.body);
  if (filled.length > 0) {
    sectionTitle("Reflections");
    const colW2 = (cw - 6) / 2;
    const gap = 6;
    for (let i = 0; i < filled.length; i += 2) {
      checkPage();
      const left = filled[i];
      const right = filled[i + 1];
      const leftLines = pdf.splitTextToSize(left.body, colW2);
      const rightLines = right ? pdf.splitTextToSize(right.body, colW2) : [];
      const leftH = 3.5 + leftLines.length * 3.2;
      const rightH = 3.5 + rightLines.length * 3.2;
      const rowH = Math.max(leftH, rightH);

      if (y + rowH > ph - m - 8) { pdf.addPage(); y = m; }

      for (const s of [left, right].filter(Boolean)) {
        if (!s) continue;
        const cx = m + ((filled.indexOf(s) % 2) === 0 ? 0 : colW2 + gap);
        let cy = y;
        pdf.setTextColor(...C.muted);
        pdf.setFontSize(6);
        pdf.setFont("helvetica", "bold");
        pdf.text(s.label.toUpperCase(), cx, cy);
        cy += 3.5;
        pdf.setTextColor(...C.text);
        pdf.setFontSize(8);
        pdf.setFont("helvetica", "normal");
        const lines = pdf.splitTextToSize(s.body, colW2);
        lines.forEach((l: string) => {
          pdf.text(l, cx, cy);
          cy += 3.2;
        });
      }

      y += rowH;
    }
    y += 2;
    divider();
  }

  // ═══════════════════════════ FOOTER ═══════════════════════════
  pdf.setTextColor(...C.muted);
  pdf.setFontSize(6);
  pdf.setFont("helvetica", "normal");
  const ft = "Trade like your life & family depends on it.";
  pdf.text(ft, (pw - pdf.getTextWidth(ft)) / 2, ph - 6);
}

function downloadEntryPdf(entry: JournalEntry) {
  const pdf = new jsPDF("p", "mm", "a4");
  addEntryToPdf(pdf, entry, true);
  const dateStrFile = new Date(entry.date).toISOString().split("T")[0];
  pdf.save(`journal-${dateStrFile}-${entry.pair || "trade"}.pdf`);
}

function downloadMultiplePdf(entries: JournalEntry[]) {
  if (entries.length === 0) return;
  const pdf = new jsPDF("p", "mm", "a4");
  entries.forEach((entry, i) => {
    if (i > 0) pdf.addPage();
    addEntryToPdf(pdf, entry, i === 0);
  });
  pdf.save(`journal-export-${entries.length}-entries.pdf`);
}

function JournalCard({
  entry,
  selected,
  onToggleSelect,
  onDelete,
}: {
  entry: JournalEntry;
  selected: boolean;
  onToggleSelect: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  const [isDeleting, setIsDeleting] = useState(false);

  const activeFeelings = Object.entries(FEELINGS_MAP).filter(
    ([key]) => (entry as any)[key]
  );

  const handleDelete = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!confirm("Delete this journal entry? This cannot be undone.")) return;
    setIsDeleting(true);
    onDelete(entry._id);
  };

  const handleEdit = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    window.location.href = `/journal/${entry._id}/edit`;
  };

  const handleDownload = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    downloadEntryPdf(entry);
  };

  const handleCheck = (e: React.MouseEvent<HTMLInputElement>) => {
    e.stopPropagation();
    onToggleSelect(entry._id);
  };

  return (
    <div>
      <Link href={`/journal/${entry._id}`}>
        <Card
          className={cn(
            "group cursor-pointer transition-all hover:border-primary/40 hover:shadow-lg",
            selected && "border-primary/50 bg-primary/[0.02]"
          )}
        >
          <CardContent className="p-5">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="shrink-0">
                  <input
                    type="checkbox"
                    checked={selected}
                    onClick={handleCheck}
                    onChange={() => {}}
                    className="mt-1 h-4 w-4 cursor-pointer accent-primary"
                  />
                </div>
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-lg">
                  {entry.executionRating >= 4 ? "⚡" : entry.executionRating >= 3 ? "📊" : "🎯"}
                </div>
                <div>
                  <p className="text-sm font-medium">
                    {new Date(entry.date).toLocaleDateString("en-US", {
                      weekday: "short",
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    {entry.pair && (
                      <Badge variant="outline" className="gap-1 border-transparent bg-secondary/50 px-1.5 py-0 text-[10px] font-mono">
                        <Crosshair className="h-3 w-3" />
                        {entry.pair}
                      </Badge>
                    )}
                    {entry.sessionTime && (
                      <Badge variant="outline" className="gap-1 border-transparent bg-secondary/50 px-1.5 py-0 text-[10px]">
                        <Flag className="h-3 w-3" />
                        {entry.sessionTime}
                      </Badge>
                    )}
                    <Badge variant="outline" className="gap-1 border-transparent bg-secondary/50 px-1.5 py-0 text-[10px]">
                      <Zap className="h-3 w-3" />
                      Exec {entry.executionRating}/5
                    </Badge>
                    {entry.energyLevel && (
                      <Badge variant="outline" className="gap-1 border-transparent bg-secondary/50 px-1.5 py-0 text-[10px]">
                        <Heart className="h-3 w-3" />
                        Energy {entry.energyLevel}/5
                      </Badge>
                    )}
                    {entry.expectedRR ? (
                      <Badge variant="outline" className="gap-1 border-transparent bg-secondary/50 px-1.5 py-0 text-[10px] font-mono text-profit">
                        <Target className="h-3 w-3" />
                        {entry.expectedRRisk ?? 1}:{entry.expectedRR}
                      </Badge>
                    ) : null}
                    {activeFeelings.slice(0, 2).map(([key, { label, color }]) => (
                      <span key={key} className={cn("text-[10px] font-medium", color)}>
                        {label}
                      </span>
                    ))}
                    {activeFeelings.length > 2 && (
                      <span className="text-[10px] text-muted-foreground">
                        +{activeFeelings.length - 2}
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1" onClick={(e) => e.preventDefault()}>
                <button
                  onClick={handleDownload}
                  className="rounded-md p-1.5 text-muted-foreground/50 transition-colors hover:bg-secondary/80 hover:text-foreground"
                  title="Download PDF"
                >
                  <Download className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={handleEdit}
                  className="rounded-md p-1.5 text-muted-foreground/50 transition-colors hover:bg-secondary/80 hover:text-foreground"
                  title="Edit"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={handleDelete}
                  disabled={isDeleting}
                  className="rounded-md p-1.5 text-muted-foreground/50 transition-colors hover:bg-destructive/10 hover:text-destructive"
                  title="Delete"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {entry.observations && (
              <p className="mt-3 line-clamp-2 text-xs text-muted-foreground">
                {entry.observations}
              </p>
            )}
          </CardContent>
        </Card>
      </Link>
    </div>
  );
}

export default function JournalListPage() {
  const queryClient = useQueryClient();
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const { data, isLoading, error } = useQuery({
    queryKey: ["journal"],
    queryFn: async () => {
      const res = await api.journal.list({ limit: 100 });
      return res.data;
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.journal.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["journal"] });
    },
  });

  const bulkDeleteMutation = useMutation({
    mutationFn: async (ids: string[]) => {
      await Promise.all(ids.map((id) => api.journal.delete(id)));
    },
    onSuccess: () => {
      setSelectedIds(new Set());
      queryClient.invalidateQueries({ queryKey: ["journal"] });
    },
  });

  const handleDelete = useCallback(
    (id: string) => deleteMutation.mutate(id),
    [deleteMutation]
  );

  const handleToggleSelect = useCallback((id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const handleSelectAll = useCallback(() => {
    if (!data) return;
    if (selectedIds.size === data.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(data.map((e) => e._id)));
    }
  }, [data, selectedIds.size]);

  const handleBulkDelete = useCallback(() => {
    if (selectedIds.size === 0) return;
    if (!confirm(`Delete ${selectedIds.size} journal entr${selectedIds.size === 1 ? "y" : "ies"}? This cannot be undone.`)) return;
    bulkDeleteMutation.mutate(Array.from(selectedIds));
  }, [selectedIds, bulkDeleteMutation]);

  const handleDownloadAll = useCallback(() => {
    if (!data || data.length === 0) return;
    downloadMultiplePdf(data);
  }, [data]);

  const handleDownloadSelected = useCallback(() => {
    if (!data || selectedIds.size === 0) return;
    const selected = data.filter((e) => selectedIds.has(e._id));
    downloadMultiplePdf(selected);
  }, [data, selectedIds]);

  if (isLoading) {
    return (
      <div className="animate-fade-in space-y-4">
        <div className="flex items-center justify-between">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-9 w-32" />
        </div>
        {[1, 2, 3, 4, 5].map((i) => (
          <Skeleton key={i} className="h-[120px] w-full" />
        ))}
      </div>
    );
  }

  return (
    <div className="animate-fade-in space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Forex Journal
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Plan your trades, track your psychology, review your execution.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {data && data.length > 0 && selectedIds.size === 0 && (
            <Button variant="outline" size="sm" onClick={handleDownloadAll}>
              <Download className="mr-1.5 h-4 w-4" />
              Download All
            </Button>
          )}
          <Button asChild>
            <Link href="/journal/new">
              <Plus className="mr-1.5 h-4 w-4" />
              New Entry
            </Link>
          </Button>
        </div>
      </div>

      {error ? (
        <div className="flex flex-col items-center justify-center py-20">
          <BookOpen className="mb-4 h-12 w-12 text-muted-foreground/50" />
          <h3 className="text-lg font-medium text-muted-foreground">
            Failed to load journal
          </h3>
        </div>
      ) : !data?.length ? (
        <div className="flex flex-col items-center justify-center py-20">
          <BookOpen className="mb-4 h-16 w-16 text-muted-foreground/25" />
          <h3 className="text-lg font-medium text-muted-foreground">
            No Journal Entries Yet
          </h3>
          <p className="mt-1 text-sm text-muted-foreground/70">
            Start logging your forex trades to build discipline and awareness.
          </p>
          <Button className="mt-4" asChild>
            <Link href="/journal/new">
              <Plus className="mr-1.5 h-4 w-4" />
              Create Your First Entry
            </Link>
          </Button>
        </div>
      ) : (
        <div className="space-y-5">
          {selectedIds.size > 0 && (
            <div className="flex items-center justify-between rounded-lg border bg-secondary/30 px-4 py-2.5">
              <span className="text-sm text-muted-foreground">
                {selectedIds.size} selected
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedIds(new Set())}
                >
                  Clear
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleDownloadSelected}
                >
                  <Download className="mr-1.5 h-3.5 w-3.5" />
                  Download ({selectedIds.size})
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={handleBulkDelete}
                  disabled={bulkDeleteMutation.isPending}
                >
                  <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                  {bulkDeleteMutation.isPending ? "Deleting..." : `Delete (${selectedIds.size})`}
                </Button>
              </div>
            </div>
          )}
          <div className="flex items-center gap-2 px-1">
            <input
              type="checkbox"
              checked={data.length > 0 && selectedIds.size === data.length}
              onChange={handleSelectAll}
              className="h-4 w-4 cursor-pointer accent-primary"
            />
            <span className="text-xs text-muted-foreground">
              {selectedIds.size === data.length ? "Deselect all" : "Select all"}
            </span>
          </div>
          {data.map((entry) => (
            <JournalCard
              key={entry._id}
              entry={entry}
              selected={selectedIds.has(entry._id)}
              onToggleSelect={handleToggleSelect}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}
    </div>
  );
}
