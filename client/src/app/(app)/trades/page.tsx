"use client";

import { useState, useCallback } from "react";
import { TradeTableRow } from "@/components/trade/TradeTableRow";
import { TradeMobileCard } from "@/components/trade/TradeMobileCard";
import { useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  PlusCircle,
  Search,
  Filter,
  X,
  ChevronLeft,
  ChevronRight,
  Copy,
  Archive,
  ArrowUpDown,
  Trash2,
  Edit3,
  Download,
} from "lucide-react";
import api from "@/lib/api";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Badge } from "@/components/ui/Badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/Select";
import {
  Card,
  CardContent,
} from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import {
  formatCurrency,
  formatRR,
  formatDate,
  cn,
} from "@/lib/utils";
import { toast } from "sonner";
import type { Trade, TradeFilters } from "@/types";
import { Direction, TradeOutcome, Session } from "@/types";

const EMPTY: never[] = [];

const SESSION_LABELS: Record<string, string> = {
  asian: "Asian",
  london: "London",
  new_york: "New York",
  london_ny_overlap: "London/NY Overlap",
  asian_london_overlap: "Asian/London Overlap",
  other: "Other",
};

const OUTCOME_COLORS: Record<string, string> = {
  win: "text-profit border-profit/30 bg-profit/10",
  loss: "text-loss border-loss/30 bg-loss/10",
  breakeven: "text-amber-400 border-amber-400/30 bg-amber-400/10",
  pending: "text-muted-foreground border-border bg-muted/50",
};

async function downloadSingleTradePdf(trade: Trade) {
  const { default: jsPDF } = await import("jspdf");
  const pdf = new jsPDF("p", "mm", "a4");
  const pw = pdf.internal.pageSize.getWidth();
  const ph = pdf.internal.pageSize.getHeight();
  const m = 14;
  const cw = pw - m * 2;
  const C = {
    text: [30, 30, 30] as const,
    muted: [140, 140, 140] as const,
    line: [225, 225, 225] as const,
    fill: [247, 247, 249] as const,
    dot: [185, 185, 185] as const,
    dotFill: [65, 65, 65] as const,
  };
  let y = 20;

  function cp() { if (y > ph - m - 8) { pdf.addPage(); y = m; } }
  function div() { cp(); y += 1; pdf.setDrawColor(...C.line); pdf.line(m, y, pw - m, y); y += 2.5; }
  function st(title: string) { cp(); pdf.setTextColor(...C.muted); pdf.setFontSize(6); pdf.setFont("helvetica", "bold"); pdf.text(title.toUpperCase(), m, y); y += 3.5; }

  function kvInline(label: string, value: string, x: number) {
    if (!value) return x;
    cp();
    pdf.setTextColor(...C.muted); pdf.setFontSize(5.5); pdf.setFont("helvetica", "bold");
    pdf.text(label + ":", x, y);
    const ll = pdf.getTextWidth(label + ": ");
    pdf.setTextColor(...C.text); pdf.setFontSize(7.5); pdf.setFont("helvetica", "normal");
    pdf.text(value, x + ll + 0.5, y);
    return x + ll + pdf.getTextWidth(value) + 5;
  }

  // ═══════ HEADER ═══════
  pdf.setTextColor(...C.text);
  pdf.setFontSize(16);
  pdf.setFont("helvetica", "bold");
  pdf.text("Trade Report", m, y);
  y += 5;

  pdf.setTextColor(...C.muted);
  pdf.setFontSize(7);
  pdf.setFont("helvetica", "normal");
  const d1 = new Date(trade.openTime).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" });
  const d2 = trade.closeTime ? " → " + new Date(trade.closeTime).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" }) : "";
  pdf.text(`${trade.pair}  ·  ${trade.direction.toUpperCase()}  ·  ${SESSION_LABELS[trade.session] || trade.session}  ·  ${trade.assetClass}  ·  ${trade.status || "closed"}`, m, y);
  y += 3.2;
  pdf.text(`${d1}${d2}`, m, y);
  y += 5;
  div();

  // ═══════ PRICE + RISK + P&L (2-col) ═══════
  const pxDec = trade.assetClass === "forex" ? 5 : 2;
  const px = trade.entryPrice.toFixed(pxDec);
  const ex = trade.exitPrice != null ? trade.exitPrice.toFixed(pxDec) : "—";
  const sl = trade.stopLoss != null ? trade.stopLoss.toFixed(pxDec) : "—";
  const tp = trade.takeProfit != null ? trade.takeProfit.toFixed(pxDec) : "—";
  const part = trade.partialExitPrice ? `part ${trade.partialExitPrice.toFixed(pxDec)} ${trade.partialExitSize ?? ""}` : "";

  const leftCol: [string, string][] = [
    ["Entry", px], ["Exit", ex], ["SL", sl], ["TP", tp],
  ];
  if (trade.lotSize != null) leftCol.push(["Lots", String(trade.lotSize)]);
  if (trade.leverage != null) leftCol.push(["Lev", `${trade.leverage}x`]);
  if (trade.riskPercent != null) leftCol.push(["Risk%", `${trade.riskPercent}%`]);
  const rightCol: [string, string][] = [
    ["Gross", trade.grossPnL != null ? formatCurrency(trade.grossPnL) : "—"],
    ["Net", trade.netPnL != null ? formatCurrency(trade.netPnL) : "—"],
    ["P&L%", trade.pnlPercent != null ? `${trade.pnlPercent.toFixed(2)}%` : "—"],
    ["Pips", trade.pnlPips != null ? String(trade.pnlPips) : "—"],
  ];
  if (trade.riskAmount != null) rightCol.push(["Risk$", formatCurrency(trade.riskAmount)]);
  if (trade.rewardAmount != null) rightCol.push(["Reward", formatCurrency(trade.rewardAmount)]);
  if (trade.RR != null) rightCol.push(["R:R", String(trade.RR)]);
  if (trade.RMultiple != null) rightCol.push(["R", String(trade.RMultiple)]);

  const h = Math.max(leftCol.length, rightCol.length);
  st("Price / Risk / P&L");
  const colW2 = (cw - 4) / 2;
  for (let i = 0; i < h; i++) {
    if (i < leftCol.length) {
      const [l, v] = leftCol[i];
      pdf.setTextColor(...C.muted); pdf.setFontSize(5.5); pdf.setFont("helvetica", "bold");
      pdf.text(l + ":", m, y);
      pdf.setTextColor(...C.text); pdf.setFontSize(7.5); pdf.setFont("helvetica", "normal");
      pdf.text(v, m + pdf.getTextWidth(l + ": ") + 1, y);
    }
    if (i < rightCol.length) {
      const [l, v] = rightCol[i];
      const x = m + colW2 + 6;
      pdf.setTextColor(...C.muted); pdf.setFontSize(5.5); pdf.setFont("helvetica", "bold");
      pdf.text(l + ":", x, y);
      pdf.setTextColor(...C.text); pdf.setFontSize(7.5); pdf.setFont("helvetica", "normal");
      pdf.text(v, x + pdf.getTextWidth(l + ": ") + 1, y);
    }
    y += 3.5;
  }
  if (part) { pdf.setTextColor(...C.muted); pdf.setFontSize(5.5); pdf.setFont("helvetica", "bold"); pdf.text("Partial:", m, y); pdf.setTextColor(...C.text); pdf.setFontSize(7); pdf.setFont("helvetica", "normal"); pdf.text(part, m + 18, y); y += 3.5; }
  div();

  // ═══════ 2-COLUMN: EXECUTION │ MARKET ═══════
  const colW3 = (cw - 5) / 2;

  // ─── LEFT COLUMN: Execution ───
  let colX = m;
  pdf.setTextColor(...C.muted); pdf.setFontSize(6); pdf.setFont("helvetica", "bold");
  pdf.text("EXECUTION", colX, y);
  let nx = colX + 28;
  if (trade.spread != null) nx = kvInline("Spread", String(trade.spread), nx);
  if (trade.commission != null) nx = kvInline("Comm", formatCurrency(trade.commission), nx);
  if (trade.slippage != null) nx = kvInline("Slip", String(trade.slippage), nx);
  if (trade.swapFee != null) nx = kvInline("Swap", formatCurrency(trade.swapFee), nx);
  if (trade.tradeDuration != null) nx = kvInline("Dur", `${trade.tradeDuration}m`, nx);
  if (trade.entryTimeframe || trade.higherTimeframe || trade.tradeType) {
    y += 4;
    const tf: string[] = [];
    if (trade.entryTimeframe) tf.push(`Entry ${trade.entryTimeframe}`);
    if (trade.higherTimeframe) tf.push(`Higher ${trade.higherTimeframe}`);
    if (trade.tradeType) tf.push(trade.tradeType);
    cp();
    pdf.setTextColor(...C.muted); pdf.setFontSize(5.5); pdf.setFont("helvetica", "normal");
    pdf.text(tf.join("  ·  "), colX, y);
  }
  y += 4;

  // ─── RIGHT COLUMN: Market Context ───
  const mktParts: string[] = [];
  if (trade.trendDirection) mktParts.push(`Trend ${trade.trendDirection}`);
  if (trade.marketCondition) mktParts.push(trade.marketCondition.replace(/_/g, " "));
  if (trade.HTFBias) mktParts.push(`HTF ${trade.HTFBias}`);
  if (trade.liquidityContext) mktParts.push(`Liq ${trade.liquidityContext}`);
  if (trade.marketStructure) mktParts.push(`Struct ${trade.marketStructure}`);

  const mktY = y - (nx > colX + 28 ? 4 : 0); // align with execution if execution has content
  cp();
  pdf.setTextColor(...C.muted); pdf.setFontSize(6); pdf.setFont("helvetica", "bold");
  pdf.text("MARKET", m + colW3 + 5, mktY);
  if (mktParts.length > 0) {
    pdf.setTextColor(...C.text); pdf.setFontSize(6.5); pdf.setFont("helvetica", "normal");
    const mktText = pdf.splitTextToSize(mktParts.join("  ·  "), colW3);
    mktText.forEach((l: string, i: number) => {
      cp();
      pdf.text(l, m + colW3 + 5, mktY + 3.5 + i * 3);
    });
  }
  y = Math.max(y, mktY + 3.5 + (mktParts.length > 0 ? Math.ceil(mktParts.join("  ·  ").length / (colW3 / 4)) * 3 : 0));

  // ═══════ 2-COLUMN: PSYCHOLOGY │ TAGS ═══════
  // ─── LEFT COLUMN: Psychology ───
  const psychParts: string[] = [];
  if (trade.confidenceScore != null) psychParts.push(`Conf ${trade.confidenceScore}/5`);
  if (trade.disciplineScore != null) psychParts.push(`Disc ${trade.disciplineScore}/5`);
  if (trade.fatigueLevel != null) psychParts.push(`Fat ${trade.fatigueLevel}/5`);
  if (trade.emotionalStatePre) psychParts.push(`Pre ${trade.emotionalStatePre}`);
  if (trade.emotionalStatePost) psychParts.push(`Post ${trade.emotionalStatePost}`);
  const flags: string[] = [];
  if (trade.revengeTrade) flags.push("Revenge");
  if (trade.FOMOTrade) flags.push("FOMO");
  if (trade.hesitationTrade) flags.push("Hesitation");
  if (trade.followedPlan) flags.push("FollowPlan");
  if (flags.length > 0) psychParts.push(flags.join(" "));

  const psychY = y + 1;
  if (psychParts.length > 0) {
    cp();
    pdf.setTextColor(...C.muted); pdf.setFontSize(6); pdf.setFont("helvetica", "bold");
    pdf.text("PSYCHOLOGY", m, psychY);
    pdf.setTextColor(...C.text); pdf.setFontSize(6.5); pdf.setFont("helvetica", "normal");
    const psychText = pdf.splitTextToSize(psychParts.join("  ·  "), colW3);
    psychText.forEach((l: string, i: number) => {
      cp();
      pdf.text(l, m, psychY + 3.5 + i * 3);
    });
  }

  // ─── RIGHT COLUMN: Tags ───
  const tagParts: string[] = [];
  const allTags: [string, string[]][] = [];
  if ((trade.strategyTags || []).length > 0) allTags.push(["S", trade.strategyTags!]);
  if ((trade.setupTags || []).length > 0) allTags.push(["St", trade.setupTags!]);
  if ((trade.mistakeTags || []).length > 0) allTags.push(["M", trade.mistakeTags!]);
  if ((trade.psychologyTags || []).length > 0) allTags.push(["P", trade.psychologyTags!]);
  if (allTags.length > 0) {
    for (const [g, tags] of allTags) { tagParts.push(`${g}:${tags.join(",")}`); }
    cp();
    pdf.setTextColor(...C.muted); pdf.setFontSize(6); pdf.setFont("helvetica", "bold");
    pdf.text("TAGS", m + colW3 + 5, psychY);
    pdf.setTextColor(...C.muted); pdf.setFontSize(6); pdf.setFont("helvetica", "normal");
    pdf.text(tagParts.join("  ·  "), m + colW3 + 5, psychY + 3.5);
  }

  const psychH = psychParts.length > 0 ? 3.5 + Math.ceil(psychParts.join("  ·  ").length / (colW3 / 4)) * 3 + 2 : 0;
  y = Math.max(y, psychY + psychH);
  div();

  // ═══════ SCREENSHOTS ═══════
  if ((trade.screenshots || []).length > 0) {
    st("Screenshots");
    pdf.setFontSize(6); pdf.setFont("helvetica", "normal");
    for (const s of trade.screenshots!) {
      const ssParts: string[] = [];
      if (s.title) ssParts.push(s.title);
      if (s.type) ssParts.push(s.type);
      if (s.url) ssParts.push(s.url.replace(/^https?:\/\//, "").slice(0, 55));
      pdf.setTextColor(...C.text);
      const line = ssParts.join("  ·  ");
      pdf.splitTextToSize(line, cw).forEach((l: string) => { cp(); pdf.text(l, m, y); y += 2.8; });
    }
  }

  // ═══════ CHECKLIST ═══════
  if (trade.checklist && Object.keys(trade.checklist).length > 0) {
    st("Checklist");
    pdf.setFontSize(6); pdf.setFont("helvetica", "normal");
    for (const [key, val] of Object.entries(trade.checklist)) {
      cp();
      pdf.setTextColor(val ? 40 : 200, val ? 170 : 70, val ? 80 : 70);
      pdf.text(val ? "✓" : "✗", m, y);
      pdf.setTextColor(...C.text);
      const label = key.replace(/([A-Z])/g, " $1").replace(/^./, (s) => s.toUpperCase());
      pdf.splitTextToSize(label, cw - 8).forEach((l: string) => { pdf.text(l, m + 5, y); y += 2.8; });
    }
  }

  // ═══════ NOTES (2-col reflections) ═══════
  const noteItems: { label: string; body: string }[] = [
    { label: "Execution", body: trade.executionNotes || "" },
    { label: "Reflection", body: trade.reflectionNotes || "" },
    { label: "Lessons", body: trade.lessonsLearned || "" },
  ].filter((s) => s.body);
  if (noteItems.length > 0) {
    st("Notes");
    const colW2 = (cw - 6) / 2;
    const gap = 6;
    for (let i = 0; i < noteItems.length; i += 2) {
      const left = noteItems[i];
      const right = noteItems[i + 1];
      const leftLines = pdf.splitTextToSize(left.body, colW2);
      const rightLines = right ? pdf.splitTextToSize(right.body, colW2) : [];
      const rowH = 4 + Math.max(leftLines.length, rightLines.length) * 3;
      if (y + rowH > ph - m - 8) { pdf.addPage(); y = m; }

      for (const s of [left, right].filter(Boolean)) {
        if (!s) continue;
        const cx = m + ((noteItems.indexOf(s) % 2) === 0 ? 0 : colW2 + gap);
        let cy = y;
        pdf.setTextColor(...C.muted); pdf.setFontSize(5.5); pdf.setFont("helvetica", "bold");
        pdf.text(s.label.toUpperCase() + ":", cx, cy);
        cy += 3.5;
        pdf.setTextColor(...C.text); pdf.setFontSize(6.5); pdf.setFont("helvetica", "normal");
        pdf.splitTextToSize(s.body, colW2).forEach((l: string) => { pdf.text(l, cx, cy); cy += 3; });
      }
      y += rowH;
    }
  }

  pdf.setTextColor(...C.muted);
  pdf.setFontSize(5.5);
  pdf.setFont("helvetica", "normal");
  const ft = "Trade like your life & family depends on it.";
  pdf.text(ft, (pw - pdf.getTextWidth(ft)) / 2, ph - 6);

  const pairSlug = trade.pair.replace("/", "-");
  const dateStrFile = new Date(trade.openTime).toISOString().split("T")[0];
  pdf.save(`trade-${pairSlug}-${dateStrFile}.pdf`);
}

async function downloadMultipleTradesPdf(trades: Trade[]) {
  if (trades.length === 0) return;
  const { default: jsPDF } = await import("jspdf");
  const pdf = new jsPDF("p", "mm", "a4");
  const pw = pdf.internal.pageSize.getWidth();
  const ph = pdf.internal.pageSize.getHeight();
  const m = 14;
  const cw = pw - m * 2;
  const C = {
    text: [30, 30, 30] as const,
    muted: [140, 140, 140] as const,
    line: [225, 225, 225] as const,
    fill: [247, 247, 249] as const,
    dot: [185, 185, 185] as const,
    dotFill: [65, 65, 65] as const,
  };
  let y = 20;

  function cp() { if (y > ph - m - 8) { pdf.addPage(); y = m; } }
  function div() { cp(); y += 1; pdf.setDrawColor(...C.line); pdf.line(m, y, pw - m, y); y += 3; }
  function st(title: string) { cp(); pdf.setTextColor(...C.muted); pdf.setFontSize(6); pdf.setFont("helvetica", "bold"); pdf.text(title.toUpperCase(), m, y); y += 4; }
  function kvi(label: string, value: string, x: number) {
    if (!value) return x;
    cp();
    pdf.setTextColor(...C.muted); pdf.setFontSize(5.5); pdf.setFont("helvetica", "bold");
    pdf.text(label + ":", x, y);
    const ll = pdf.getTextWidth(label + ": ");
    pdf.setTextColor(...C.text); pdf.setFontSize(7.5); pdf.setFont("helvetica", "normal");
    pdf.text(value, x + ll + 0.5, y);
    return x + ll + pdf.getTextWidth(value) + 5;
  }

  pdf.setTextColor(...C.text);
  pdf.setFontSize(16);
  pdf.setFont("helvetica", "bold");
  pdf.text("Trades Export", m, y);
  y += 5;
  pdf.setTextColor(...C.muted);
  pdf.setFontSize(7);
  pdf.setFont("helvetica", "normal");
  pdf.text(`${trades.length} trades  ·  ${new Date().toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" })}`, m, y);
  y += 7;
  div();

  const getPd = (t: Trade) => t.assetClass === "forex" ? 5 : 2;

  trades.forEach((trade, i) => {
    const dateStr = new Date(trade.openTime).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" });
    const cStr = trade.closeTime ? " → " + new Date(trade.closeTime).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" }) : "";

    if (y > ph - m - 50) { pdf.addPage(); y = m; }

    // Trade header card
    pdf.setFillColor(...C.fill);
    pdf.roundedRect(m, y - 2, cw, 11, 1.5, 1.5, "F");
    pdf.setTextColor(...C.text);
    pdf.setFontSize(10);
    pdf.setFont("helvetica", "bold");
    pdf.text(`${trade.pair}`, m + 4, y + 3);
    pdf.setTextColor(...C.muted);
    pdf.setFontSize(7);
    pdf.setFont("helvetica", "normal");
    const headerMid = `${dateStr}${cStr}  ·  ${trade.direction.toUpperCase()}  ·  ${SESSION_LABELS[trade.session] || trade.session}  ·  ${trade.assetClass}`;
    pdf.text(headerMid, m + 4 + pdf.getTextWidth(trade.pair + "  "), y + 3);
    const statusTag = (trade.status || "closed").toUpperCase();
    const stW = pdf.getTextWidth(statusTag);
    pdf.setFillColor(...C.line);
    pdf.roundedRect(pw - m - stW - 8, y, stW + 8, 7, 1, 1, "F");
    pdf.setTextColor(...C.text);
    pdf.setFontSize(6);
    pdf.setFont("helvetica", "bold");
    pdf.text(statusTag, pw - m - stW - 4, y + 5);
    y += 13;

    // Price Data row
    const pd = getPd(trade);
    st("Price");
    let kx = m;
    kx = kvi("Entry", trade.entryPrice.toFixed(pd), kx);
    if (trade.exitPrice != null) kx = kvi("Exit", trade.exitPrice.toFixed(pd), kx);
    if (trade.stopLoss != null) kx = kvi("Stop Loss", trade.stopLoss.toFixed(pd), kx);
    if (trade.takeProfit != null) kx = kvi("Take Profit", trade.takeProfit.toFixed(pd), kx);
    if (trade.partialExitPrice) kx = kvi("Partial", `${trade.partialExitPrice.toFixed(pd)} (${trade.partialExitSize ?? ""})`, kx);
    y += 4.5;

    // Risk & P&L row
    st("Risk & P&L");
    kx = m;
    kx = kvi("Lots", String(trade.lotSize), kx);
    if (trade.leverage != null) kx = kvi("Leverage", `${trade.leverage}x`, kx);
    if (trade.riskPercent != null) kx = kvi("Risk%", `${trade.riskPercent}%`, kx);
    if (trade.riskAmount != null) kx = kvi("Risk$", formatCurrency(trade.riskAmount), kx);
    if (trade.rewardAmount != null) kx = kvi("Reward", formatCurrency(trade.rewardAmount), kx);
    if (trade.RR != null) kx = kvi("R:R", String(trade.RR), kx);
    if (trade.RMultiple != null) kx = kvi("R", String(trade.RMultiple), kx);
    y += 3;
    kx = m;
    if (trade.grossPnL != null) kx = kvi("Gross", formatCurrency(trade.grossPnL), kx);
    if (trade.netPnL != null) kx = kvi("Net", formatCurrency(trade.netPnL), kx);
    if (trade.pnlPercent != null) kx = kvi("P&L%", `${trade.pnlPercent.toFixed(2)}%`, kx);
    if (trade.pnlPips != null) kx = kvi("Pips", String(trade.pnlPips), kx);
    y += 4.5;

    // Execution row
    const execKvs: string[] = [];
    if (trade.spread != null) execKvs.push(`Spread ${trade.spread}`);
    if (trade.commission != null) execKvs.push(`Comm ${formatCurrency(trade.commission)}`);
    if (trade.slippage != null) execKvs.push(`Slip ${trade.slippage}`);
    if (trade.swapFee != null) execKvs.push(`Swap ${formatCurrency(trade.swapFee)}`);
    if (trade.tradeDuration != null) execKvs.push(`Dur ${trade.tradeDuration}m`);
    if (execKvs.length > 0 || trade.entryTimeframe || trade.higherTimeframe || trade.tradeType) {
      st("Execution");
      if (execKvs.length > 0) {
        pdf.setTextColor(...C.text); pdf.setFontSize(7.5); pdf.setFont("helvetica", "normal");
        pdf.text(execKvs.join("  ·  "), m, y);
        y += 4;
      }
      const tfKvs: string[] = [];
      if (trade.entryTimeframe) tfKvs.push(`Entry ${trade.entryTimeframe}`);
      if (trade.higherTimeframe) tfKvs.push(`Higher ${trade.higherTimeframe}`);
      if (trade.tradeType) tfKvs.push(trade.tradeType);
      if (tfKvs.length > 0) {
        pdf.setTextColor(...C.muted); pdf.setFontSize(6); pdf.setFont("helvetica", "normal");
        pdf.text(tfKvs.join("  ·  "), m, y);
        y += 3.5;
      }
    }

    // Market Context row
    const mktKvs: string[] = [];
    if (trade.trendDirection) mktKvs.push(trade.trendDirection);
    if (trade.marketCondition) mktKvs.push(trade.marketCondition.replace(/_/g, " "));
    if (trade.HTFBias) mktKvs.push(`HTF ${trade.HTFBias}`);
    if (trade.liquidityContext) mktKvs.push(`Liq ${trade.liquidityContext}`);
    if (trade.marketStructure) mktKvs.push(`Struct ${trade.marketStructure}`);
    if (mktKvs.length > 0) {
      st("Market");
      pdf.setTextColor(...C.text); pdf.setFontSize(7.5); pdf.setFont("helvetica", "normal");
      pdf.text(mktKvs.join("  ·  "), m, y);
      y += 4.5;
    }

    // Psychology row
    const psychKvs: string[] = [];
    if (trade.confidenceScore != null) psychKvs.push(`Conf ${trade.confidenceScore}/5`);
    if (trade.disciplineScore != null) psychKvs.push(`Disc ${trade.disciplineScore}/5`);
    if (trade.fatigueLevel != null) psychKvs.push(`Fat ${trade.fatigueLevel}/5`);
    if (trade.emotionalStatePre) psychKvs.push(`Pre ${trade.emotionalStatePre}`);
    if (trade.emotionalStatePost) psychKvs.push(`Post ${trade.emotionalStatePost}`);
    const flags: string[] = [];
    if (trade.revengeTrade) flags.push("Revenge");
    if (trade.FOMOTrade) flags.push("FOMO");
    if (trade.hesitationTrade) flags.push("Hesitation");
    if (trade.followedPlan) flags.push("Plan");
    if (flags.length > 0) psychKvs.push(flags.join(" "));
    if (psychKvs.length > 0) {
      st("Psychology");
      pdf.setTextColor(...C.text); pdf.setFontSize(7.5); pdf.setFont("helvetica", "normal");
      pdf.text(psychKvs.join("  ·  "), m, y);
      y += 4.5;
    }

    // Tags row
    const tagStrs: string[] = [];
    if ((trade.strategyTags || []).length > 0) tagStrs.push("Strategy: " + trade.strategyTags!.join(", "));
    if ((trade.setupTags || []).length > 0) tagStrs.push("Setup: " + trade.setupTags!.join(", "));
    if ((trade.mistakeTags || []).length > 0) tagStrs.push("Mistake: " + trade.mistakeTags!.join(", "));
    if ((trade.psychologyTags || []).length > 0) tagStrs.push("Psych: " + trade.psychologyTags!.join(", "));
    if (tagStrs.length > 0) {
      st("Tags");
      pdf.setTextColor(...C.text); pdf.setFontSize(7); pdf.setFont("helvetica", "normal");
      pdf.text(tagStrs.join("  |  "), m, y);
      y += 4;
    }

    // Screenshots row
    if ((trade.screenshots || []).length > 0) {
      st("Screenshots");
      pdf.setTextColor(...C.text); pdf.setFontSize(6.5); pdf.setFont("helvetica", "normal");
      const ssLines: string[] = trade.screenshots!.map((s) => {
        const parts: string[] = [];
        if (s.title) parts.push(s.title);
        if (s.type) parts.push(s.type);
        if (s.url) parts.push(s.url.replace(/^https?:\/\//, "").slice(0, 50));
        return parts.join(" - ");
      });
      pdf.splitTextToSize(ssLines.join("  |  "), cw).forEach((l: string) => { cp(); pdf.text(l, m, y); y += 3; });
    }

    // Notes row
    const noteStrs: string[] = [];
    if (trade.executionNotes) noteStrs.push("Exec: " + trade.executionNotes);
    if (trade.reflectionNotes) noteStrs.push("Refl: " + trade.reflectionNotes);
    if (trade.lessonsLearned) noteStrs.push("Learn: " + trade.lessonsLearned);
    if (noteStrs.length > 0) {
      st("Notes");
      pdf.setTextColor(...C.text); pdf.setFontSize(6.5); pdf.setFont("helvetica", "normal");
      pdf.splitTextToSize(noteStrs.join("  |  "), cw).forEach((l: string) => { cp(); pdf.text(l, m, y); y += 2.8; });
    }

    // Checklist (compact for multi)
    if (trade.checklist && Object.keys(trade.checklist).length > 0) {
      st("Checklist");
      pdf.setTextColor(...C.text); pdf.setFontSize(6); pdf.setFont("helvetica", "normal");
      const ckItems = Object.entries(trade.checklist).map(([k, v]) => {
        const label = k.replace(/([A-Z])/g, " $1").replace(/^./, (s) => s.toUpperCase());
        return (v ? "✓" : "✗") + " " + label;
      });
      pdf.splitTextToSize(ckItems.join("  ·  "), cw).forEach((l: string) => { cp(); pdf.text(l, m, y); y += 2.5; });
    }

    y += 3;
    if (i < trades.length - 1) div();
  });

  pdf.setTextColor(...C.muted);
  pdf.setFontSize(5.5);
  pdf.setFont("helvetica", "normal");
  const ft = "Trade like your life & family depends on it.";
  pdf.text(ft, (pw - pdf.getTextWidth(ft)) / 2, ph - 6);

  pdf.save(`trades-export-${trades.length}-trades.pdf`);
}

export default function TradesPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState<TradeFilters>({
    page: 1,
    limit: 20,
    sort: "openTime",
    order: "desc",
  });
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const { data, isLoading, error } = useQuery({
    queryKey: ["trades", filters],
    queryFn: async () => {
      const res = await api.trades.list(filters);
      return res;
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.trades.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["trades"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      toast.success("Trade deleted");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const duplicateMutation = useMutation({
    mutationFn: (id: string) => api.trades.duplicate(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["trades"] });
      toast.success("Trade duplicated");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const archiveMutation = useMutation({
    mutationFn: (id: string) => api.trades.toggleArchive(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["trades"] });
      toast.success("Archive status updated");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const bulkDeleteMutation = useMutation({
    mutationFn: async (ids: string[]) => {
      await Promise.all(ids.map((id) => api.trades.delete(id)));
    },
    onSuccess: () => {
      setSelectedIds(new Set());
      queryClient.invalidateQueries({ queryKey: ["trades"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      toast.success("Trades deleted");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const tradesList = data?.data ?? EMPTY as Trade[];
  const pagination = data?.pagination;
  const hasActiveFilters =
    filters.pair ||
    filters.session ||
    filters.direction ||
    filters.outcome ||
    filters.search ||
    filters.strategyId;

  const handleSearch = (value: string) => {
    setSearch(value);
    setFilters((prev) => ({ ...prev, search: value || undefined, page: 1 }));
  };

  const handleSort = (field: string) => {
    setFilters((prev) => ({
      ...prev,
      sort: field,
      order: prev.sort === field && prev.order === "asc" ? "desc" : "asc",
    }));
  };

  const clearFilters = () => {
    setFilters({ page: 1, limit: 20, sort: "openTime", order: "desc" });
    setSearch("");
  };

  const handleToggleSelect = useCallback((id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const handleSelectAll = useCallback(() => {
    if (!tradesList) return;
    if (selectedIds.size === tradesList.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(tradesList.map((t) => t._id)));
    }
  }, [tradesList, selectedIds.size]);

  const handleBulkDelete = useCallback(() => {
    if (selectedIds.size === 0) return;
    if (!confirm(`Delete ${selectedIds.size} trade${selectedIds.size === 1 ? "" : "s"}? This cannot be undone.`)) return;
    bulkDeleteMutation.mutate(Array.from(selectedIds));
  }, [selectedIds, bulkDeleteMutation]);

  const handleDownloadAll = useCallback(async () => {
    if (!tradesList || tradesList.length === 0) return;
    await downloadMultipleTradesPdf(tradesList);
  }, [tradesList]);

  const handleDownloadSelected = useCallback(async () => {
    if (!tradesList || selectedIds.size === 0) return;
    const selected = tradesList.filter((t) => selectedIds.has(t._id));
    await downloadMultipleTradesPdf(selected);
  }, [tradesList, selectedIds]);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Trades</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {pagination ? `${pagination.total} total trades` : "Manage your trade journal"}
          </p>
        </div>
        <div className="flex gap-2">
          {tradesList.length > 0 && selectedIds.size === 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleDownloadAll}
            >
              <Download className="mr-2 h-4 w-4" />
              Download All
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowFilters(!showFilters)}
            className={cn(showFilters && "bg-accent")}
          >
            <Filter className="mr-2 h-4 w-4" />
            Filters
            {hasActiveFilters && (
              <span className="ml-1 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[10px] text-primary-foreground">
                !
              </span>
            )}
          </Button>
          <Button size="sm" onClick={() => router.push("/trades/new")}>
            <PlusCircle className="mr-2 h-4 w-4" />
            New Trade
          </Button>
        </div>
      </div>

      {/* Search bar */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Search by pair, tags, notes, or ticket ID..."
          value={search}
          onChange={(e) => handleSearch(e.target.value)}
          className="pl-10"
        />
        {search && (
          <button
            onClick={() => handleSearch("")}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Filter panel */}
      {showFilters && (
        <div className="rounded-lg border border-border bg-card p-4 animate-slide-in-right">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">Direction</label>
              <Select
                value={filters.direction || "all"}
                onValueChange={(v) =>
                  setFilters((prev) => ({
                    ...prev,
                    direction: v === "all" ? undefined : (v as Direction),
                    page: 1,
                  }))
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="All" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Directions</SelectItem>
                  <SelectItem value="long">Long</SelectItem>
                  <SelectItem value="short">Short</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">Outcome</label>
              <Select
                value={filters.outcome || "all"}
                onValueChange={(v) =>
                  setFilters((prev) => ({
                    ...prev,
                    outcome: v === "all" ? undefined : (v as TradeOutcome),
                    page: 1,
                  }))
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="All" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Outcomes</SelectItem>
                  <SelectItem value="win">Win</SelectItem>
                  <SelectItem value="loss">Loss</SelectItem>
                  <SelectItem value="breakeven">Breakeven</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">Session</label>
              <Select
                value={filters.session || "all"}
                onValueChange={(v) =>
                  setFilters((prev) => ({
                    ...prev,
                    session: v === "all" ? undefined : (v as Session),
                    page: 1,
                  }))
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="All" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Sessions</SelectItem>
                  <SelectItem value="asian">Asian</SelectItem>
                  <SelectItem value="london">London</SelectItem>
                  <SelectItem value="new_york">New York</SelectItem>
                  <SelectItem value="london_ny_overlap">London/NY Overlap</SelectItem>
                  <SelectItem value="asian_london_overlap">Asian/London Overlap</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">Sort By</label>
              <Select
                value={`${filters.sort}-${filters.order}`}
                onValueChange={(v) => {
                  const [sort, order] = v.split("-");
                  setFilters((prev) => ({
                    ...prev,
                    sort,
                    order: order as "asc" | "desc",
                  }));
                }}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="openTime-desc">Newest First</SelectItem>
                  <SelectItem value="openTime-asc">Oldest First</SelectItem>
                  <SelectItem value="netPnL-desc">Largest P&L</SelectItem>
                  <SelectItem value="RMultiple-desc">Highest R</SelectItem>
                  <SelectItem value="pair-asc">Pair (A-Z)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {hasActiveFilters && (
            <div className="mt-4 flex justify-end">
              <Button variant="ghost" size="sm" onClick={clearFilters}>
                <X className="mr-2 h-3 w-3" />
                Clear All Filters
              </Button>
            </div>
          )}
        </div>
      )}

      {/* Trade list */}
      {isLoading ? (
        <TradeListSkeleton />
      ) : error ? (
        <Card>
          <CardContent className="flex flex-col items-center py-12">
            <p className="text-muted-foreground">
              {error instanceof Error ? error.message : "Failed to load trades"}
            </p>
          </CardContent>
        </Card>
      ) : tradesList.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center py-16">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-muted mb-4">
              <ArrowUpDown className="h-8 w-8 text-muted-foreground/50" />
            </div>
            <h3 className="text-lg font-medium">
              {hasActiveFilters ? "No trades match your filters" : "No trades yet"}
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              {hasActiveFilters
                ? "Try adjusting your filters or search query."
                : "Log your first trade to start building your journal."}
            </p>
            {!hasActiveFilters && (
              <Button
                className="mt-4"
                onClick={() => router.push("/trades/new")}
              >
                <PlusCircle className="mr-2 h-4 w-4" />
                Log Your First Trade
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Bulk actions toolbar */}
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

          {/* Select all row */}
          <div className="flex items-center gap-2 px-1">
            <input
              type="checkbox"
              checked={tradesList.length > 0 && selectedIds.size === tradesList.length}
              onChange={handleSelectAll}
              className="h-4 w-4 cursor-pointer accent-primary"
            />
            <span className="text-xs text-muted-foreground">
              {selectedIds.size === tradesList.length ? "Deselect all" : "Select all"}
            </span>
          </div>

          {/* Desktop table */}
          <div className="hidden lg:block">
            <Card>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-border text-left">
                        <th className="px-4 py-3 w-10"></th>
                        <th
                          className="cursor-pointer px-4 py-3 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
                          onClick={() => handleSort("pair")}
                        >
                          <div className="flex items-center gap-1">
                            Pair
                            {filters.sort === "pair" && (
                              <ArrowUpDown className="h-3 w-3" />
                            )}
                          </div>
                        </th>
                        <th className="px-4 py-3 text-xs font-medium text-muted-foreground">Direction</th>
                        <th className="px-4 py-3 text-xs font-medium text-muted-foreground">Entry</th>
                        <th className="px-4 py-3 text-xs font-medium text-muted-foreground">Exit</th>
                        <th className="px-4 py-3 text-xs font-medium text-muted-foreground">SL</th>
                        <th className="px-4 py-3 text-xs font-medium text-muted-foreground">TP</th>
                        <th
                          className="cursor-pointer px-4 py-3 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
                          onClick={() => handleSort("netPnL")}
                        >
                          <div className="flex items-center gap-1">
                            P&L
                            {filters.sort === "netPnL" && (
                              <ArrowUpDown className="h-3 w-3" />
                            )}
                          </div>
                        </th>
                        <th
                          className="cursor-pointer px-4 py-3 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
                          onClick={() => handleSort("RMultiple")}
                        >
                          <div className="flex items-center gap-1">
                            R
                            {filters.sort === "RMultiple" && (
                              <ArrowUpDown className="h-3 w-3" />
                            )}
                          </div>
                        </th>
                        <th className="px-4 py-3 text-xs font-medium text-muted-foreground">Session</th>
                        <th className="px-4 py-3 text-xs font-medium text-muted-foreground">Date</th>
                        <th className="px-4 py-3 text-xs font-medium text-muted-foreground w-24"></th>
                      </tr>
                    </thead>
                    <tbody>
                      {tradesList.map((trade) => (
                        <TradeTableRow
                          key={trade._id}
                          trade={trade}
                          isSelected={selectedIds.has(trade._id)}
                          onToggleSelect={handleToggleSelect}
                          onDownloadPdf={downloadSingleTradePdf}
                          onDuplicate={duplicateMutation.mutate}
                          onArchive={archiveMutation.mutate}
                          onDelete={deleteMutation.mutate}
                        />
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Mobile cards */}
          <div className="space-y-3 lg:hidden">
            {tradesList.map((trade) => (
              <TradeMobileCard
                key={trade._id}
                trade={trade}
                isSelected={selectedIds.has(trade._id)}
                onToggleSelect={handleToggleSelect}
                onDownloadPdf={downloadSingleTradePdf}
                onDuplicate={duplicateMutation.mutate}
                onArchive={archiveMutation.mutate}
                onDelete={deleteMutation.mutate}
              />
            ))}
          </div>

          {/* Pagination */}
          {pagination && pagination.pages > 1 && (
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                Page {pagination.page} of {pagination.pages}
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={pagination.page <= 1}
                  onClick={() =>
                    setFilters((prev) => ({
                      ...prev,
                      page: prev.page! - 1,
                    }))
                  }
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={pagination.page >= pagination.pages}
                  onClick={() =>
                    setFilters((prev) => ({
                      ...prev,
                      page: prev.page! + 1,
                    }))
                  }
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function TradeListSkeleton() {
  return (
    <div className="space-y-3">
      {Array.from({ length: 8 }).map((_, i) => (
        <Card key={i}>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Skeleton className="h-5 w-20" />
                <Skeleton className="h-5 w-14 rounded-full" />
                <Skeleton className="h-5 w-16 rounded-full" />
              </div>
              <Skeleton className="h-4 w-24" />
            </div>
            <div className="mt-3 grid grid-cols-4 gap-4">
              <Skeleton className="h-4 w-16" />
              <Skeleton className="h-4 w-16" />
              <Skeleton className="h-4 w-16" />
              <Skeleton className="h-4 w-16" />
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
