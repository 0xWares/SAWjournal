"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter, useParams } from "next/navigation";
import { notFound } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowLeft,
  Edit,
  Trash2,
  Copy,
  Archive,
  ArchiveRestore,
  TrendingUp,
  TrendingDown,
  Minus,
  Clock,
  DollarSign,
  Target,
  Shield,
  BarChart3,
  Brain,
  Tag,
  Image,
  FileText,
  AlertTriangle,
} from "lucide-react";
import { cn, formatCurrency, formatDate, formatDateTime, formatRR } from "@/lib/utils";
import api from "@/lib/api";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import {
  Direction,
  TradeOutcome,
  Session,
  AssetClass,
  TrendDirection,
  MarketCondition,
  EmotionalState,
  TradeStatus,
} from "@/types";
import type { Trade } from "@/types";

// ─── Constants ───────────────────────────────────────────────────────────────

const DIRECTION_CONFIG: Record<
  Direction,
  { icon: React.ReactNode; color: string; label: string }
> = {
  [Direction.LONG]: {
    icon: <TrendingUp className="h-4 w-4" />,
    color: "text-profit bg-profit/10 border-profit/30",
    label: "Long",
  },
  [Direction.SHORT]: {
    icon: <TrendingDown className="h-4 w-4" />,
    color: "text-loss bg-loss/10 border-loss/30",
    label: "Short",
  },
};

const OUTCOME_CONFIG: Record<
  TradeOutcome,
  { color: string; label: string }
> = {
  [TradeOutcome.WIN]: {
    color: "text-profit bg-profit/10 border-profit/30",
    label: "Win",
  },
  [TradeOutcome.LOSS]: {
    color: "text-loss bg-loss/10 border-loss/30",
    label: "Loss",
  },
  [TradeOutcome.BREAKEVEN]: {
    color: "text-muted-foreground bg-muted/50 border-muted-foreground/30",
    label: "Breakeven",
  },
  [TradeOutcome.PENDING]: {
    color: "text-amber-400 bg-amber-400/10 border-amber-400/30",
    label: "Pending",
  },
};

const SESSION_LABELS: Record<Session, string> = {
  [Session.ASIAN]: "Asian",
  [Session.LONDON]: "London",
  [Session.NEW_YORK]: "New York",
  [Session.LONDON_NY_OVERLAP]: "London/NY Overlap",
  [Session.ASIAN_LONDON_OVERLAP]: "Asian/London Overlap",
  [Session.OTHER]: "Other",
};

const ASSET_CLASS_LABELS: Record<AssetClass, string> = {
  [AssetClass.FOREX]: "Forex",
  [AssetClass.CRYPTO]: "Crypto",
  [AssetClass.INDICES]: "Indices",
  [AssetClass.COMMODITIES]: "Commodities",
  [AssetClass.EQUITIES]: "Equities",
};

const TREND_LABELS: Record<TrendDirection, string> = {
  [TrendDirection.UPTREND]: "Uptrend",
  [TrendDirection.DOWNTREND]: "Downtrend",
  [TrendDirection.RANGING]: "Ranging",
  [TrendDirection.UNKNOWN]: "Unknown",
};

const MARKET_CONDITION_LABELS: Record<MarketCondition, string> = {
  [MarketCondition.TRENDING]: "Trending",
  [MarketCondition.RANGING]: "Ranging",
  [MarketCondition.BREAKOUT]: "Breakout",
  [MarketCondition.CHOPPY]: "Choppy",
  [MarketCondition.HIGH_VOLATILITY]: "High Volatility",
  [MarketCondition.LOW_VOLATILITY]: "Low Volatility",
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

// ─── DataField ───────────────────────────────────────────────────────────────

function DataField({
  label,
  value,
  icon,
  className,
  mono = false,
}: {
  label: string;
  value: string | number | null | undefined;
  icon?: React.ReactNode;
  className?: string;
  mono?: boolean;
}) {
  if (value === null || value === undefined || value === "") return null;

  return (
    <div className="space-y-1">
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
        {icon}
        <span>{label}</span>
      </div>
      <p
        className={cn(
          "text-sm font-medium",
          mono && "font-mono tabular-nums",
          className
        )}
      >
        {value}
      </p>
    </div>
  );
}

// ─── Main Page Component ─────────────────────────────────────────────────────

export default function TradeDetailPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;
  const queryClient = useQueryClient();

  const {
    data: tradeData,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["trade", id],
    queryFn: () => api.trades.getById(id),
    enabled: !!id,
  });

  const trade = tradeData?.data;

  const deleteMutation = useMutation({
    mutationFn: () => api.trades.delete(id),
    onSuccess: () => {
      toast.success("Trade deleted");
      queryClient.invalidateQueries({ queryKey: ["trades"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      router.push("/trades");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const duplicateMutation = useMutation({
    mutationFn: () => api.trades.duplicate(id),
    onSuccess: (data) => {
      toast.success("Trade duplicated");
      queryClient.invalidateQueries({ queryKey: ["trades"] });
      router.push(`/trades/${data.data._id}`);
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const archiveMutation = useMutation({
    mutationFn: () => api.trades.toggleArchive(id),
    onSuccess: () => {
      toast.success(
        trade?.isArchived ? "Trade restored" : "Trade archived"
      );
      queryClient.invalidateQueries({ queryKey: ["trade", id] });
      queryClient.invalidateQueries({ queryKey: ["trades"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const handleDelete = () => {
    if (window.confirm("Are you sure you want to delete this trade?")) {
      deleteMutation.mutate();
    }
  };

  // ─── Loading state ─────────────────────────────────────────────

  if (isLoading) {
    return (
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex items-center gap-4">
          <Skeleton className="h-9 w-24" />
          <Skeleton className="h-8 w-48" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Skeleton className="h-40" />
          <Skeleton className="h-40" />
          <Skeleton className="h-40" />
        </div>
        <Skeleton className="h-64" />
      </div>
    );
  }

  // ─── Error / Not Found ─────────────────────────────────────────

  if (error || !trade) {
    return (
      <div className="max-w-5xl mx-auto text-center py-20">
        <AlertTriangle className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
        <h2 className="text-xl font-semibold mb-2">Trade Not Found</h2>
        <p className="text-muted-foreground mb-6">
          The trade you're looking for doesn't exist or you don't
          have access to it.
        </p>
        <Button onClick={() => router.push("/trades")}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Trades
        </Button>
      </div>
    );
  }

  const directionConfig = DIRECTION_CONFIG[trade.direction];
  const allTags = [
    ...(trade.strategyTags ?? []),
    ...(trade.setupTags ?? []),
    ...(trade.mistakeTags ?? []),
    ...(trade.psychologyTags ?? []),
  ];
  const outcome =
    trade.status === TradeStatus.CLOSED
      ? (trade.netPnL ?? 0) > 0
        ? TradeOutcome.WIN
        : (trade.netPnL ?? 0) < 0
          ? TradeOutcome.LOSS
          : TradeOutcome.BREAKEVEN
      : TradeOutcome.PENDING;
  const outcomeConfig = OUTCOME_CONFIG[outcome];

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* ── Header ───────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => router.push("/trades")}
          className="self-start"
        >
          <ArrowLeft className="h-4 w-4 mr-1" />
          Back
        </Button>

        <div className="flex-1 flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <Badge
              variant="outline"
              className={cn(
                "text-sm font-mono font-semibold px-3 py-1",
                directionConfig.color
              )}
            >
              {directionConfig.icon}
              <span className="ml-1">{trade.pair}</span>
            </Badge>
            <Badge
              variant="outline"
              className={cn("text-xs px-2 py-0.5", outcomeConfig.color)}
            >
              {outcomeConfig.label}
            </Badge>
            {trade.isArchived && (
              <Badge variant="secondary" className="text-xs">
                Archived
              </Badge>
            )}
          </div>

          <div className="flex items-center gap-1 ml-auto">
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => duplicateMutation.mutate()}
              disabled={duplicateMutation.isPending}
              title="Duplicate trade"
            >
              <Copy className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => archiveMutation.mutate()}
              disabled={archiveMutation.isPending}
              title={trade.isArchived ? "Restore" : "Archive"}
            >
              {trade.isArchived ? (
                <ArchiveRestore className="h-4 w-4" />
              ) : (
                <Archive className="h-4 w-4" />
              )}
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() =>
                router.push(`/trades/${trade._id}/edit`)
              }
              title="Edit trade"
            >
              <Edit className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={handleDelete}
              disabled={deleteMutation.isPending}
              className="hover:text-destructive"
              title="Delete trade"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* ── Key Metrics Row ───────────────────────────────────────── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="bg-muted/20">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
              <DollarSign className="h-3.5 w-3.5" />
              <span>P&L</span>
            </div>
            <p
              className={cn(
                "text-xl font-mono font-bold tabular-nums",
                (trade.netPnL ?? 0) > 0
                  ? "text-profit"
                  : (trade.netPnL ?? 0) < 0
                    ? "text-loss"
                    : "text-muted-foreground"
              )}
            >
              {trade.netPnL !== undefined && trade.netPnL !== null
                ? formatCurrency(trade.netPnL)
                : "--"}
            </p>
          </CardContent>
        </Card>

        <Card className="bg-muted/20">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
              <Target className="h-3.5 w-3.5" />
              <span>R Multiple</span>
            </div>
            <p
              className={cn(
                "text-xl font-mono font-bold tabular-nums",
                (trade.RMultiple ?? 0) > 0
                  ? "text-profit"
                  : (trade.RMultiple ?? 0) < 0
                    ? "text-loss"
                    : "text-muted-foreground"
              )}
            >
              {trade.RMultiple != null
                ? `${trade.RMultiple > 0 ? "+" : ""}${formatRR(trade.RMultiple)}R`
                : "--"}
            </p>
          </CardContent>
        </Card>

        <Card className="bg-muted/20">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
              <Shield className="h-3.5 w-3.5" />
              <span>Risk %</span>
            </div>
            <p className="text-xl font-mono font-bold tabular-nums">
              {trade.riskPercent != null
                ? `${trade.riskPercent}%`
                : "--"}
            </p>
          </CardContent>
        </Card>

        <Card className="bg-muted/20">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
              <BarChart3 className="h-3.5 w-3.5" />
              <span>RR Ratio</span>
            </div>
            <p className="text-xl font-mono font-bold tabular-nums">
              {trade.RR != null
                ? `1:${formatRR(trade.RR)}`
                : "--"}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* ── Main Content Grid ─────────────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left column: Price, Position, Entry/Exit */}
        <div className="md:col-span-2 space-y-6">
          {/* Price Details */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                Price Details
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <DataField
                  label="Entry"
                  value={trade.entryPrice}
                  mono
                  className="text-foreground"
                />
                <DataField
                  label="Stop Loss"
                  value={trade.stopLoss}
                  mono
                  className="text-loss"
                />
                <DataField
                  label="Take Profit"
                  value={trade.takeProfit}
                  mono
                  className="text-profit"
                />
                <DataField
                  label="Exit Price"
                  value={trade.exitPrice}
                  mono
                />
              </div>
            </CardContent>
          </Card>

          {/* Position Details */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                Position Details
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <DataField
                  label="Position Size"
                  value={trade.lotSize}
                  mono
                />
                <DataField
                  label="Commission"
                  value={
                    trade.commission != null
                      ? formatCurrency(trade.commission)
                      : undefined
                  }
                  mono
                />
                <DataField
                  label="Swap"
                  value={
                    trade.swapFee != null
                      ? formatCurrency(trade.swapFee)
                      : undefined
                  }
                  mono
                />
              </div>
            </CardContent>
          </Card>

          {/* Execution Details */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                Execution & Timing
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <DataField
                  label="Entry Type"
                  value={trade.tradeType}
                />
                <DataField
                  label="Session"
                  value={SESSION_LABELS[trade.session]}
                  icon={<Clock className="h-3.5 w-3.5" />}
                />
                <DataField
                  label="Open Time"
                  value={formatDateTime(trade.openTime)}
                  icon={<Clock className="h-3.5 w-3.5" />}
                />
                <DataField
                  label="Close Time"
                  value={
                    trade.closeTime
                      ? formatDateTime(trade.closeTime)
                      : undefined
                  }
                  icon={<Clock className="h-3.5 w-3.5" />}
                />
                <DataField
                  label="Holding Period"
                  value={
                    trade.tradeDuration
                      ? `${trade.tradeDuration} min`
                      : undefined
                  }
                />
                <DataField
                  label="P&L %"
                  value={
                    trade.pnlPercent != null
                      ? `${trade.pnlPercent > 0 ? "+" : ""}${trade.pnlPercent.toFixed(2)}%`
                      : undefined
                  }
                  className={
                    (trade.pnlPercent ?? 0) > 0
                      ? "text-profit"
                      : (trade.pnlPercent ?? 0) < 0
                        ? "text-loss"
                        : undefined
                  }
                  mono
                />
                <DataField
                  label="Risk Amount"
                  value={
                    trade.riskAmount != null
                      ? formatCurrency(trade.riskAmount)
                      : undefined
                  }
                  mono
                />
              </div>
            </CardContent>
          </Card>

          {/* Market Context */}
          {(trade.trendDirection ||
            trade.marketCondition ||
            trade.entryTimeframe ||
            trade.higherTimeframe ||
            trade.marketStructure) && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                  Market Context
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  <DataField
                    label="Trend Direction"
                    value={
                      trade.trendDirection
                        ? TREND_LABELS[trade.trendDirection]
                        : undefined
                    }
                  />
                  <DataField
                    label="Market Condition"
                    value={
                      trade.marketCondition
                        ? MARKET_CONDITION_LABELS[trade.marketCondition]
                        : undefined
                    }
                  />
                  <DataField
                    label="Timeframe"
                    value={trade.entryTimeframe}
                  />
                  <DataField
                    label="HTF Bias"
                    value={trade.HTFBias ? trade.HTFBias.charAt(0).toUpperCase() + trade.HTFBias.slice(1) : undefined}
                  />
                  <DataField
                    label="Market Structure"
                    value={trade.marketStructure}
                  />
                </div>
              </CardContent>
            </Card>
          )}

          {/* Notes */}
          {(trade.executionNotes || trade.reflectionNotes || trade.lessonsLearned) && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4" />
                    Notes
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {trade.executionNotes && (
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Execution Notes</p>
                    <p className="text-sm text-muted-foreground whitespace-pre-wrap">{trade.executionNotes}</p>
                  </div>
                )}
                {trade.reflectionNotes && (
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Reflection Notes</p>
                    <p className="text-sm text-muted-foreground whitespace-pre-wrap">{trade.reflectionNotes}</p>
                  </div>
                )}
                {trade.lessonsLearned && (
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Lessons Learned</p>
                    <p className="text-sm text-muted-foreground whitespace-pre-wrap">{trade.lessonsLearned}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right column: Meta info */}
        <div className="space-y-6">
          {/* Quick Info */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                Trade Info
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <DataField
                label="Asset Class"
                value={ASSET_CLASS_LABELS[trade.assetClass]}
              />
              <DataField
                label="Created"
                value={formatDate(trade.createdAt)}
                icon={<Clock className="h-3.5 w-3.5" />}
              />
              <DataField
                label="Updated"
                value={formatDate(trade.updatedAt)}
                icon={<Clock className="h-3.5 w-3.5" />}
              />
            </CardContent>
          </Card>

          {/* Psychology */}
          {(trade.emotionalStatePost ||
            trade.disciplineScore != null ||
            trade.followedPlan != null) && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <Brain className="h-4 w-4" />
                    Psychology
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <DataField
                  label="Emotional State"
                  value={
                    trade.emotionalStatePost
                      ? EMOTION_LABELS[trade.emotionalStatePost]
                      : undefined
                  }
                />
                <DataField
                  label="Discipline Score"
                  value={
                    trade.disciplineScore != null
                      ? `${trade.disciplineScore}/5`
                      : undefined
                  }
                />
                <DataField
                  label="Followed Plan"
                  value={
                    trade.followedPlan !== null &&
                    trade.followedPlan !== undefined
                      ? trade.followedPlan
                        ? "Yes ✓"
                        : "No ✗"
                      : undefined
                  }
                  className={
                    trade.followedPlan
                      ? "text-profit"
                      : trade.followedPlan === false
                        ? "text-loss"
                        : undefined
                  }
                />
              </CardContent>
            </Card>
          )}

          {/* Strategy */}
          {trade.strategyId && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <Target className="h-4 w-4" />
                    Strategy
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <DataField
                  label="Strategy"
                  value={
                    typeof trade.strategyId === "object"
                      ? (trade.strategyId as { name?: string })?.name || "Unknown"
                      : trade.strategyId
                  }
                />
              </CardContent>
            </Card>
          )}

          {/* Tags */}
          {allTags.length > 0 && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <Tag className="h-4 w-4" />
                    Tags
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-1.5">
                  {allTags.map((tag) => (
                    <Badge key={tag} variant="secondary" className="text-xs">
                      {tag}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Mistakes */}
          {trade.mistakeTags && trade.mistakeTags.length > 0 && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-loss" />
                    Mistakes
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-1.5">
                  {trade.mistakeTags.map((mistake) => (
                    <Badge
                      key={mistake}
                      variant="destructive"
                      className="text-xs"
                    >
                      {mistake}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Screenshots */}
          {trade.screenshots && trade.screenshots.length > 0 && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <Image className="h-4 w-4" />
                    Screenshots
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {trade.screenshots.map((ss, idx) => (
                    <div key={idx}>
                      <p className="text-xs text-muted-foreground mb-1">
                        {ss.title || `${ss.type.charAt(0).toUpperCase() + ss.type.slice(1)} Screenshot ${idx + 1}`}
                      </p>
                      <a
                        href={ss.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-primary hover:underline break-all"
                      >
                        {ss.url}
                      </a>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}