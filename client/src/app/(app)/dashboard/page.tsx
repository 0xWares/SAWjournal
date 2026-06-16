"use client";

import { useQuery } from "@tanstack/react-query";
import { useState, useMemo } from "react";
import {
  BookOpen,
  Zap,
  Heart,
  Flag,
  Activity,
  Brain,
  Target,
  TrendingUp,
  DollarSign,
  TrendingDown,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  Cell,
} from "recharts";
import api from "@/lib/api";
import { MetricCard } from "@/components/dashboard/MetricCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { Badge } from "@/components/ui/Badge";
import { cn } from "@/lib/utils";
import type { JournalEntry } from "@/types";

const FEELINGS_LIST = [
  { key: "feelingRelaxed", label: "Relaxed", color: "#10b981" },
  { key: "feelingConfident", label: "Confident", color: "#3b82f6" },
  { key: "feelingGood", label: "Good", color: "#22c55e" },
  { key: "feelingExcited", label: "Excited", color: "#eab308" },
  { key: "feelingFomo", label: "FOMO", color: "#f97316" },
  { key: "feelingYolo", label: "YOLO", color: "#ec4899" },
  { key: "feelingStressed", label: "Stressed", color: "#f59e0b" },
  { key: "feelingScared", label: "Scared", color: "#ef4444" },
  { key: "feelingRevenge", label: "Revenge", color: "#be123c" },
  { key: "feelingBored", label: "Bored", color: "#6b7280" },
  { key: "feelingFurious", label: "Furious", color: "#dc2626" },
];

const SESSION_CONFIG: Record<string, { label: string; color: string }> = {
  london: { label: "London", color: "#3b82f6" },
  new_york: { label: "New York", color: "#f59e0b" },
  asian: { label: "Asian", color: "#8b5cf6" },
  london_ny_overlap: { label: "London/NY Overlap", color: "#a855f7" },
  asian_london_overlap: { label: "Asian/London Overlap", color: "#14b8a6" },
  other: { label: "Other", color: "#6b7280" },
};

const TIME_RANGES = [
  { days: 30, label: "30d" },
  { days: 90, label: "90d" },
  { days: 180, label: "6M" },
  { days: 365, label: "1Y" },
];

function ChartTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-border bg-card px-3 py-2 text-xs shadow-lg">
      <p className="mb-1 font-medium text-foreground">{label}</p>
      {payload.map((entry: any, i: number) => (
        <p key={i} style={{ color: entry.color || entry.fill }} className="font-mono">
          {entry.name}: {entry.value != null ? Number(entry.value).toFixed(2) : "—"}
        </p>
      ))}
    </div>
  );
}

export default function DashboardPage() {
  const [timeRange, setTimeRange] = useState(90);

  const { data: entries, isLoading, error } = useQuery({
    queryKey: ["journal"],
    queryFn: async () => {
      const res = await api.journal.list({ limit: 500 });
      return res.data as JournalEntry[];
    },
  });

  const { data: tradeSummary, isLoading: tradeLoading } = useQuery({
    queryKey: ["tradeDashboard", timeRange],
    queryFn: async () => {
      const res = await api.analytics.dashboard({ days: timeRange });
      return res.data;
    },
  });

  const filtered = useMemo(() => {
    if (!entries) return [];
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - timeRange);
    return entries.filter((e) => new Date(e.date) >= cutoff);
  }, [entries, timeRange]);

  const defaultMetrics = {
    totalEntries: 0,
    avgExec: 0,
    avgEnergy: 0,
    topSession: "—",
    topPair: "—",
    sessions: {} as Record<string, number>,
    pairs: {} as Record<string, number>,
    feelings: {} as Record<string, number>,
    stateOfMind: {} as Record<string, number>,
    physicalState: {} as Record<string, number>,
    directions: {} as Record<string, number>,
    avgNarrative: 0,
    avgRmp: 0,
    avgChecklist: 0,
    avgExit: 0,
    avgAdherence: 0,
    avgExpectedRR: 0,
    avgAchievedRR: 0,
  };

  const metrics = useMemo(() => {
    if (!filtered.length) return defaultMetrics;

    const avgExec =
      filtered.reduce((s, e) => s + e.executionRating, 0) / filtered.length;
    const avgEnergy =
      filtered.reduce((s, e) => s + (e.energyLevel || 0), 0) / filtered.length;

    const sessions: Record<string, number> = {};
    const pairs: Record<string, number> = {};
    const feelings: Record<string, number> = {};
    const stateOfMind: Record<string, number> = {};
    const physicalState: Record<string, number> = {};
    const directions: Record<string, number> = {};
    let narrativeSum = 0,
      narrativeCount = 0;
    let rmpSum = 0,
      rmpCount = 0;
    let checklistSum = 0,
      checklistCount = 0;
    let exitSum = 0,
      exitCount = 0;
    let adherenceSum = 0,
      adherenceCount = 0;
    let expectedRRSum = 0,
      expectedRRCount = 0;
    let achievedRRSum = 0,
      achievedRRCount = 0;

    for (const e of filtered) {
      if (e.sessionTime) {
        const key = e.sessionTime.toLowerCase().trim();
        sessions[key] = (sessions[key] || 0) + 1;
      }
      if (e.pair) pairs[e.pair] = (pairs[e.pair] || 0) + 1;
      if (e.stateOfMind) stateOfMind[e.stateOfMind] = (stateOfMind[e.stateOfMind] || 0) + 1;
      if (e.physicalState) physicalState[e.physicalState] = (physicalState[e.physicalState] || 0) + 1;
      if (e.rmpDirection) directions[e.rmpDirection] = (directions[e.rmpDirection] || 0) + 1;

      for (const f of FEELINGS_LIST) {
        if ((e as any)[f.key]) feelings[f.label] = (feelings[f.label] || 0) + 1;
      }

      if (e.ratingNarrative) { narrativeSum += e.ratingNarrative; narrativeCount++; }
      if (e.ratingRMP) { rmpSum += e.ratingRMP; rmpCount++; }
      if (e.ratingChecklist) { checklistSum += e.ratingChecklist; checklistCount++; }
      if (e.ratingExit) { exitSum += e.ratingExit; exitCount++; }
      if (e.ratingAdherence) { adherenceSum += e.ratingAdherence; adherenceCount++; }
      if (e.expectedRR) { expectedRRSum += e.expectedRR; expectedRRCount++; }
      if (e.achievedRR) { achievedRRSum += e.achievedRR; achievedRRCount++; }
    }

    const topSession = Object.entries(sessions).sort((a, b) => b[1] - a[1])[0];
    const topPair = Object.entries(pairs).sort((a, b) => b[1] - a[1])[0];

    return {
      totalEntries: filtered.length,
      avgExec,
      avgEnergy,
      topSession: topSession
        ? SESSION_CONFIG[topSession[0]]?.label || topSession[0]
        : "—",
      topPair: topPair ? topPair[0] : "—",
      sessions,
      pairs,
      feelings,
      stateOfMind,
      physicalState,
      directions,
      avgNarrative: narrativeCount ? narrativeSum / narrativeCount : 0,
      avgRmp: rmpCount ? rmpSum / rmpCount : 0,
      avgChecklist: checklistCount ? checklistSum / checklistCount : 0,
      avgExit: exitCount ? exitSum / exitCount : 0,
      avgAdherence: adherenceCount ? adherenceSum / adherenceCount : 0,
      avgExpectedRR: expectedRRCount ? expectedRRSum / expectedRRCount : 0,
      avgAchievedRR: achievedRRCount ? achievedRRSum / achievedRRCount : 0,
    };
  }, [filtered]);

  const execTrend = useMemo(() => {
    return filtered
      .slice()
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
      .map((e) => ({
        date: new Date(e.date).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
        Execution: e.executionRating,
      }));
  }, [filtered]);

  const energyTrend = useMemo(() => {
    return filtered
      .slice()
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
      .map((e) => ({
        date: new Date(e.date).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
        Energy: e.energyLevel || 0,
      }));
  }, [filtered]);

  const feelingsData = useMemo(() => {
    if (!metrics) return [];
    return FEELINGS_LIST.map((f) => ({
      name: f.label,
      count: metrics.feelings[f.label] || 0,
      color: f.color,
    })).sort((a, b) => b.count - a.count);
  }, [metrics]);

  const sessionData = useMemo(() => {
    if (!metrics) return [];
    return Object.entries(metrics.sessions)
      .map(([key, count]) => ({
        name: SESSION_CONFIG[key]?.label || key,
        count,
        color: SESSION_CONFIG[key]?.color || "#6b7280",
      }))
      .sort((a, b) => b.count - a.count);
  }, [metrics]);

  const processData = useMemo(() => {
    if (!metrics) return [];
    return [
      { name: "Narrative", rating: Math.round(metrics.avgNarrative * 10) / 10 },
      { name: "RMP", rating: Math.round(metrics.avgRmp * 10) / 10 },
      { name: "Checklist", rating: Math.round(metrics.avgChecklist * 10) / 10 },
      { name: "Exit", rating: Math.round(metrics.avgExit * 10) / 10 },
      { name: "Adherence", rating: Math.round(metrics.avgAdherence * 10) / 10 },
    ];
  }, [metrics]);

  const rrData = useMemo(() => {
    if (!metrics) return [];
    return [
      { name: "Expected R:R", value: Math.round(metrics.avgExpectedRR * 100) / 100 },
      { name: "Achieved R:R", value: Math.round(metrics.avgAchievedRR * 100) / 100 },
    ];
  }, [metrics]);

  const stateData = useMemo(() => {
    if (!metrics) return [];
    return Object.entries(metrics.stateOfMind)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);
  }, [metrics]);

  const recentEntries = useMemo(() => {
    return filtered
      .slice()
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 5);
  }, [filtered]);

  if (isLoading || tradeLoading) {
    return <DashboardSkeleton />;
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <Activity className="mb-4 h-12 w-12 text-muted-foreground/50" />
        <h3 className="text-lg font-medium text-muted-foreground">
          Unable to load dashboard
        </h3>
        <p className="mt-1 text-sm text-muted-foreground/70">
          {error instanceof Error ? error.message : "Please try again later."}
        </p>
      </div>
    );
  }

  if (!entries?.length && !tradeSummary?.totalTrades) {
    return <EmptyDashboard />;
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Your trading psychology & execution dashboard.
            {entries?.length
              ? <>
                  {" "}
                  <span className="text-primary">{metrics.totalEntries} entries</span>
                  {tradeSummary && (
                    <>
                      {" · "}
                      <span className="text-primary">{tradeSummary.totalTrades} trades</span>
                    </>
                  )}
                  {" "}analyzed.
                </>
              : tradeSummary && (
                  <>
                    {" "}
                    <span className="text-primary">{tradeSummary.totalTrades} trades</span>
                    {" "}tracked.
                  </>
                )
            }
          </p>
        </div>
        <div className="flex items-center gap-1 rounded-lg border p-0.5">
          {TIME_RANGES.map((r) => (
            <button
              key={r.days}
              onClick={() => setTimeRange(r.days)}
              className={cn(
                "rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                timeRange === r.days
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          title="Total Entries"
          value={metrics.totalEntries}
          icon={<BookOpen className="h-4 w-4" />}
          subtitle={`In the last ${timeRange} days`}
        />
        <MetricCard
          title="Avg Execution"
          value={Number(metrics.avgExec).toFixed(1)}
          icon={<Zap className="h-4 w-4" />}
          subtitle="/ 5"
          trend={metrics.avgExec >= 4 ? "up" : metrics.avgExec >= 3 ? "neutral" : "down"}
          trendValue={`${metrics.avgExec >= 4 ? "Strong" : metrics.avgExec >= 3 ? "Okay" : "Needs work"}`}
          valueClassName={
            metrics.avgExec >= 4 ? "text-profit" : metrics.avgExec >= 3 ? "text-foreground" : "text-loss"
          }
        />
        <MetricCard
          title="Avg Energy"
          value={Number(metrics.avgEnergy).toFixed(1)}
          icon={<Heart className="h-4 w-4" />}
          subtitle="/ 5"
          trend={metrics.avgEnergy >= 4 ? "up" : metrics.avgEnergy >= 3 ? "neutral" : "down"}
          trendValue={`${metrics.avgEnergy >= 4 ? "High" : metrics.avgEnergy >= 3 ? "Moderate" : "Low"}`}
        />
        <MetricCard
          title="Top Session"
          value={metrics.topSession}
          icon={<Flag className="h-4 w-4" />}
          subtitle={metrics.topPair !== "—" ? `Most traded: ${metrics.topPair}` : undefined}
        />
      </div>

      {tradeSummary && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <MetricCard
            title="Total Trades"
            value={tradeSummary.totalTrades}
            icon={<Activity className="h-4 w-4" />}
            subtitle={`In the last ${timeRange} days`}
          />
          <MetricCard
            title="Win Rate"
            value={`${tradeSummary.winRate.toFixed(1)}%`}
            icon={<Target className="h-4 w-4" />}
            trend={tradeSummary.winRate >= 50 ? "up" : "down"}
            trendValue={tradeSummary.winRate >= 50 ? "Profitable" : "Needs work"}
            valueClassName={
              tradeSummary.winRate >= 50
                ? "text-profit"
                : tradeSummary.winRate >= 40
                  ? "text-foreground"
                  : "text-loss"
            }
          />
          <MetricCard
            title="Total P&L"
            value={`$${tradeSummary.totalPnL.toFixed(2)}`}
            icon={<DollarSign className="h-4 w-4" />}
            trend={tradeSummary.totalPnL >= 0 ? "up" : "down"}
            trendValue={tradeSummary.totalPnL >= 0 ? "Profit" : "Loss"}
            valueClassName={tradeSummary.totalPnL >= 0 ? "text-profit" : "text-loss"}
          />
          <MetricCard
            title="Profit Factor"
            value={tradeSummary.profitFactor === 999 ? "∞" : tradeSummary.profitFactor.toFixed(2)}
            icon={<TrendingUp className="h-4 w-4" />}
            trend={tradeSummary.profitFactor >= 1.5 ? "up" : tradeSummary.profitFactor >= 1 ? "neutral" : "down"}
            trendValue={
              tradeSummary.profitFactor >= 1.5
                ? "Strong"
                : tradeSummary.profitFactor >= 1
                  ? "Okay"
                  : "Low"
            }
          />
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
              Execution Rating Trend
            </CardTitle>
          </CardHeader>
          <CardContent>
            {execTrend.length === 0 ? (
              <div className="flex h-[200px] items-center justify-center text-xs text-muted-foreground">
                No data for selected period
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={execTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
                  <YAxis domain={[1, 5]} ticks={[1, 2, 3, 4, 5]} tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
                  <Tooltip content={<ChartTooltip />} />
                  <Line type="monotone" dataKey="Execution" stroke="#3b82f6" strokeWidth={2} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
              Energy Level Trend
            </CardTitle>
          </CardHeader>
          <CardContent>
            {energyTrend.length === 0 ? (
              <div className="flex h-[200px] items-center justify-center text-xs text-muted-foreground">
                No data for selected period
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={energyTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
                  <YAxis domain={[1, 5]} ticks={[1, 2, 3, 4, 5]} tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
                  <Tooltip content={<ChartTooltip />} />
                  <Line type="monotone" dataKey="Energy" stroke="#10b981" strokeWidth={2} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
            Feelings Distribution
          </CardTitle>
        </CardHeader>
        <CardContent>
          {feelingsData.filter((f) => f.count > 0).length === 0 ? (
            <div className="flex h-[200px] items-center justify-center text-xs text-muted-foreground">
              No feelings data recorded
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={feelingsData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis type="number" tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
                <YAxis dataKey="name" type="category" tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" width={80} />
                <Tooltip content={<ChartTooltip />} />
                <Bar dataKey="count" name="Count" radius={[0, 4, 4, 0]}>
                  {feelingsData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
              Process Ratings (Avg)
            </CardTitle>
          </CardHeader>
          <CardContent>
            {processData.every((p) => p.rating === 0) ? (
              <div className="flex h-[200px] items-center justify-center text-xs text-muted-foreground">
                No process ratings recorded
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={processData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="name" tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
                  <YAxis domain={[1, 5]} ticks={[1, 2, 3, 4, 5]} tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
                  <Tooltip content={<ChartTooltip />} />
                  <Bar dataKey="rating" name="Rating" radius={[4, 4, 0, 0]}>
                    {processData.map((_, idx) => (
                      <Cell key={idx} fill={["#3b82f6", "#8b5cf6", "#10b981", "#f59e0b", "#ec4899"][idx]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
              Session Distribution
            </CardTitle>
          </CardHeader>
          <CardContent>
            {sessionData.length === 0 ? (
              <div className="flex h-[200px] items-center justify-center text-xs text-muted-foreground">
                No session data recorded
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={sessionData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="name" tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
                  <YAxis tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
                  <Tooltip content={<ChartTooltip />} />
                  <Bar dataKey="count" name="Trades" radius={[4, 4, 0, 0]}>
                    {sessionData.map((entry, idx) => (
                      <Cell key={idx} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {metrics.avgExpectedRR > 0 && (
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
                Expected vs Achieved R:R
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={rrData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="name" tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
                  <YAxis tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
                  <Tooltip content={<ChartTooltip />} />
                  <Bar dataKey="value" name="R:R" radius={[4, 4, 0, 0]}>
                    <Cell fill="#3b82f6" />
                    <Cell fill={metrics.avgAchievedRR >= metrics.avgExpectedRR ? "#10b981" : "#ef4444"} />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}

        {stateData.length > 0 && (
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
                State of Mind
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={stateData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis type="number" tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
                  <YAxis dataKey="name" type="category" tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" width={100} />
                  <Tooltip content={<ChartTooltip />} />
                  <Bar dataKey="count" name="Count" radius={[0, 4, 4, 0]} fill="#8b5cf6" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}
      </div>

      {tradeSummary && (
        <div className="pt-4">
          <div className="mb-4 flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-primary" />
            <h2 className="text-lg font-semibold">Trading Performance</h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <MetricCard
              title="Avg Win"
              value={`$${tradeSummary.averageWin.toFixed(2)}`}
              icon={<TrendingUp className="h-4 w-4" />}
              valueClassName="text-profit"
            />
            <MetricCard
              title="Avg Loss"
              value={`$${tradeSummary.averageLoss.toFixed(2)}`}
              icon={<TrendingDown className="h-4 w-4" />}
              valueClassName="text-loss"
            />
            <MetricCard
              title="Max Drawdown"
              value={`$${tradeSummary.maxDrawdown.toFixed(2)}`}
              icon={<TrendingDown className="h-4 w-4" />}
              valueClassName="text-loss"
            />
            <MetricCard
              title="Expectancy"
              value={`${tradeSummary.expectancy.toFixed(2)}R`}
              icon={<Brain className="h-4 w-4" />}
              trend={tradeSummary.expectancy > 0 ? "up" : "down"}
              trendValue={tradeSummary.expectancy > 0 ? "Positive" : "Negative"}
            />
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <MetricCard
              title="Consecutive Wins"
              value={tradeSummary.consecutiveWins}
              icon={<TrendingUp className="h-4 w-4" />}
              valueClassName="text-profit"
            />
            <MetricCard
              title="Consecutive Losses"
              value={tradeSummary.consecutiveLosses}
              icon={<TrendingDown className="h-4 w-4" />}
              valueClassName="text-loss"
            />
            <MetricCard
              title="Sharpe Ratio"
              value={tradeSummary.sharpeRatio.toFixed(2)}
              icon={<Activity className="h-4 w-4" />}
              trend={tradeSummary.sharpeRatio >= 1 ? "up" : tradeSummary.sharpeRatio >= 0 ? "neutral" : "down"}
              trendValue={tradeSummary.sharpeRatio >= 1 ? "Good" : tradeSummary.sharpeRatio >= 0 ? "Okay" : "Poor"}
            />
            <MetricCard
              title="Recovery Factor"
              value={tradeSummary.recoveryFactor === 999 ? "∞" : tradeSummary.recoveryFactor.toFixed(2)}
              icon={<Activity className="h-4 w-4" />}
              trend={tradeSummary.recoveryFactor >= 2 ? "up" : tradeSummary.recoveryFactor >= 1 ? "neutral" : "down"}
              trendValue={tradeSummary.recoveryFactor >= 2 ? "Strong" : tradeSummary.recoveryFactor >= 1 ? "Okay" : "Low"}
            />
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {tradeSummary.bestPair && (
              <MetricCard
                title="Best Pair"
                value={tradeSummary.bestPair.pair}
                icon={<Target className="h-4 w-4" />}
                subtitle={`+$${tradeSummary.bestPair.pnl.toFixed(2)}`}
                valueClassName="text-profit"
              />
            )}
            {tradeSummary.worstPair && (
              <MetricCard
                title="Worst Pair"
                value={tradeSummary.worstPair.pair}
                icon={<Target className="h-4 w-4" />}
                subtitle={`$${tradeSummary.worstPair.pnl.toFixed(2)}`}
                valueClassName="text-loss"
              />
            )}
            <MetricCard
              title="Avg R:R"
              value={tradeSummary.avgRR.toFixed(2)}
              icon={<Brain className="h-4 w-4" />}
              trend={tradeSummary.avgRR >= 1.5 ? "up" : tradeSummary.avgRR >= 1 ? "neutral" : "down"}
              trendValue={tradeSummary.avgRR >= 1.5 ? "Good" : tradeSummary.avgRR >= 1 ? "Okay" : "Low"}
            />
            <MetricCard
              title="Total R"
              value={`${tradeSummary.totalR.toFixed(2)}R`}
              icon={<Activity className="h-4 w-4" />}
              trend={tradeSummary.totalR >= 0 ? "up" : "down"}
              trendValue={tradeSummary.totalR >= 0 ? "Positive" : "Negative"}
              valueClassName={tradeSummary.totalR >= 0 ? "text-profit" : "text-loss"}
            />
          </div>
        </div>
      )}

      {recentEntries.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
              Recent Entries
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y divide-border">
              {recentEntries.map((entry) => (
                <a
                  key={entry._id}
                  href={`/journal/${entry._id}`}
                  className="flex items-center justify-between px-6 py-3 transition-colors hover:bg-secondary/30"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-xs">
                      {entry.executionRating >= 4 ? "⚡" : entry.executionRating >= 3 ? "📊" : "🎯"}
                    </div>
                    <div>
                      <p className="text-sm font-medium">
                        {entry.pair || "—"}
                        {entry.sessionTime && (
                          <span className="ml-2 text-xs text-muted-foreground">
                            {SESSION_CONFIG[entry.sessionTime.toLowerCase().trim()]?.label || entry.sessionTime}
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(entry.date).toLocaleDateString("en-US", {
                          weekday: "short", month: "short", day: "numeric",
                        })}
                        {" · "}Exec {entry.executionRating}/5
                        {entry.energyLevel && ` · Energy ${entry.energyLevel}/5`}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {entry.expectedRR && (
                      <Badge variant="outline" className="text-[10px] font-mono">
                        {entry.expectedRRisk ?? 1}:{entry.expectedRR}
                      </Badge>
                    )}
                    <TrendingUp className="h-4 w-4 text-muted-foreground/40" />
                  </div>
                </a>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function EmptyDashboard() {
  return (
    <div className="flex flex-col items-center justify-center py-20 animate-fade-in">
      <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-primary/10 ring-1 ring-primary/20 mb-6">
        <Activity className="h-10 w-10 text-primary/60" />
      </div>
      <h2 className="text-xl font-semibold">Welcome to SAW Journal</h2>
      <p className="mt-2 max-w-md text-center text-sm text-muted-foreground">
        Your dashboard will populate once you start logging journal entries or trades.
        Head over to the journal or trades page to get started.
      </p>
      <div className="mt-6 flex gap-3">
        <a
          href="/journal/new"
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
        >
          <BookOpen className="h-4 w-4" />
          Create Entry
        </a>
        <a
          href="/trades/new"
          className="inline-flex items-center gap-2 rounded-lg bg-secondary px-4 py-2 text-sm font-medium text-secondary-foreground hover:bg-secondary/90 transition-colors"
        >
          <TrendingUp className="h-4 w-4" />
          Log Trade
        </a>
      </div>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <Skeleton className="h-8 w-48 mb-2" />
          <Skeleton className="h-4 w-64" />
        </div>
        <Skeleton className="h-8 w-48" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="rounded-lg border border-border p-4 space-y-3">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-8 w-28" />
            <Skeleton className="h-3 w-16" />
          </div>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        {Array.from({ length: 2 }).map((_, i) => (
          <div key={i} className="rounded-lg border border-border p-6 space-y-3">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-[200px] w-full" />
          </div>
        ))}
      </div>
      <div className="rounded-lg border border-border p-6 space-y-3">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-[250px] w-full" />
      </div>
    </div>
  );
}
