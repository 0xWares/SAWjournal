"use client";

import { useQuery } from "@tanstack/react-query";
import { useRef, useEffect, useState, useMemo } from "react";
import {
  TrendingDown,
  BarChart3,
  Activity,
  PieChart,
  Target,
  Calendar,
  Filter,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import api from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { Badge } from "@/components/ui/Badge";
import { formatCurrency, cn } from "@/lib/utils";
import type {
  EquityCurvePoint,
  PairPerformance,
  SessionPerformance,
  RDistribution,
} from "@/types";

// ─── Constants ──────────────────────────────────────────────────────────────

const SESSION_CONFIG: Record<
  string,
  { label: string; color: string; icon: string }
> = {
  london: { label: "London", color: "#3b82f6", icon: "🇬🇧" },
  new_york: { label: "New York", color: "#f59e0b", icon: "🇺🇸" },
  asian: { label: "Asian", color: "#8b5cf6", icon: "🇯🇵" },
  london_ny_overlap: { label: "London/NY Overlap", color: "#a855f7", icon: "🇪🇺" },
  asian_london_overlap: { label: "Asian/London Overlap", color: "#14b8a6", icon: "🌏" },
  other: { label: "Other", color: "#6b7280", icon: "❓" },
};

const R_BUCKET_COLORS = [
  "#ef4444", // < -3R
  "#f87171", // -3R to -2R
  "#fca5a5", // -2R to -1R
  "#6b7280", // -1R to 0R
  "#86efac", // 0R to 1R
  "#4ade80", // 1R to 2R
  "#22c55e", // 2R to 3R
  "#16a34a", // 3R+
];

const TIME_RANGES = [
  { days: 30, label: "30d" },
  { days: 90, label: "90d" },
  { days: 180, label: "6M" },
  { days: 365, label: "1Y" },
];

interface DrawdownPoint {
  date: string;
  drawdown: number;
  peak: number;
}

// ─── Custom Recharts Tooltip ────────────────────────────────────────────────

function ChartTooltip({
  active,
  payload,
  label,
  valuePrefix = "$",
  valueDecimals = 2,
}: {
  active?: boolean;
  payload?: any[];
  label?: string;
  valuePrefix?: string;
  valueDecimals?: number;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-border bg-card px-3 py-2 text-xs shadow-lg">
      <p className="mb-1 font-medium text-foreground">{label}</p>
      {payload.map((entry: any, i: number) => (
        <p
          key={i}
          style={{ color: entry.color || entry.fill }}
          className="font-mono"
        >
          {entry.name}: {valuePrefix}
          {Number(entry.value).toFixed(valueDecimals)}
        </p>
      ))}
    </div>
  );
}

function dedupeByDate<T extends { date: string }>(data: T[], valueKey: keyof T): { time: string; value: number }[] {
  const map = new Map<string, number>();
  for (const point of data) {
    map.set(point.date, point[valueKey] as number);
  }
  return Array.from(map.entries()).map(([time, value]) => ({ time, value }));
}

// ─── Equity Curve Chart (lightweight-charts) ───────────────────────────────

function EquityCurveChart({ data }: { data: EquityCurvePoint[] | undefined }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<any>(null);

  useEffect(() => {
    if (!containerRef.current || !data?.length) return;

    let disposed = false;

    const initChart = async () => {
      const { createChart, ColorType } = await import("lightweight-charts");

      if (disposed) return;
      if (chartRef.current) {
        chartRef.current.remove();
      }

      const el = containerRef.current;
      if (!el) return;
      const chart = createChart(el, {
        layout: {
          background: { type: ColorType.Solid, color: "transparent" },
          textColor: "#9ca3af",
          fontSize: 11,
        },
        grid: {
          vertLines: { color: "rgba(255,255,255,0.04)" },
          horzLines: { color: "rgba(255,255,255,0.04)" },
        },
        width: el.clientWidth,
        height: 340,
        rightPriceScale: {
          borderColor: "rgba(255,255,255,0.08)",
          scaleMargins: { top: 0.1, bottom: 0.1 },
        },
        timeScale: {
          borderColor: "rgba(255,255,255,0.08)",
          timeVisible: true,
          secondsVisible: false,
        },
        crosshair: { mode: 0 },
      });

      const areaSeries = chart.addAreaSeries({
        lineColor: "#22c55e",
        topColor: "rgba(34, 197, 94, 0.28)",
        bottomColor: "rgba(34, 197, 94, 0.02)",
        lineWidth: 2,
        priceFormat: { type: "price", precision: 2, minMove: 0.01 },
      });

      const chartData = dedupeByDate(data, "cumulativePnL");

      areaSeries.setData(chartData);
      chart.timeScale().fitContent();

      chartRef.current = chart;
    };

    initChart();

    const handleResize = () => {
      if (containerRef.current && chartRef.current) {
        chartRef.current.applyOptions({
          width: containerRef.current.clientWidth,
        });
      }
    };

    window.addEventListener("resize", handleResize);

    return () => {
      disposed = true;
      window.removeEventListener("resize", handleResize);
      if (chartRef.current) {
        chartRef.current.remove();
        chartRef.current = null;
      }
    };
  }, [data]);

  if (!data?.length) {
    return (
      <div className="flex h-[340px] items-center justify-center text-muted-foreground">
        <div className="text-center">
          <Activity className="mx-auto mb-2 h-8 w-8 opacity-30" />
          <p className="text-sm">No equity curve data yet</p>
          <p className="text-xs text-muted-foreground/70">
            Close some trades to see your curve
          </p>
        </div>
      </div>
    );
  }

  return <div ref={containerRef} className="h-[340px] w-full" />;
}

// ─── Drawdown Chart (lightweight-charts) ───────────────────────────────────

function DrawdownChart({ data }: { data: DrawdownPoint[] | undefined }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<any>(null);

  useEffect(() => {
    if (!containerRef.current || !data?.length) return;

    let disposed = false;

    const initChart = async () => {
      const { createChart, ColorType } = await import("lightweight-charts");

      if (disposed) return;
      if (chartRef.current) {
        chartRef.current.remove();
      }

      const el = containerRef.current;
      if (!el) return;
      const chart = createChart(el, {
        layout: {
          background: { type: ColorType.Solid, color: "transparent" },
          textColor: "#9ca3af",
          fontSize: 11,
        },
        grid: {
          vertLines: { color: "rgba(255,255,255,0.04)" },
          horzLines: { color: "rgba(255,255,255,0.04)" },
        },
        width: el.clientWidth,
        height: 240,
        rightPriceScale: {
          borderColor: "rgba(255,255,255,0.08)",
          scaleMargins: { top: 0.08, bottom: 0.08 },
        },
        timeScale: {
          borderColor: "rgba(255,255,255,0.08)",
          timeVisible: true,
        },
      });

      const areaSeries = chart.addAreaSeries({
        lineColor: "#ef4444",
        topColor: "rgba(239, 68, 68, 0.35)",
        bottomColor: "rgba(239, 68, 68, 0.01)",
        lineWidth: 2,
        invertFilledArea: true,
      });

      const chartData = dedupeByDate(data, "drawdown");

      areaSeries.setData(chartData);
      chart.timeScale().fitContent();

      chartRef.current = chart;
    };

    initChart();

    const handleResize = () => {
      if (containerRef.current && chartRef.current) {
        chartRef.current.applyOptions({
          width: containerRef.current.clientWidth,
        });
      }
    };

    window.addEventListener("resize", handleResize);

    return () => {
      disposed = true;
      window.removeEventListener("resize", handleResize);
      if (chartRef.current) {
        chartRef.current.remove();
        chartRef.current = null;
      }
    };
  }, [data]);

  if (!data?.length) {
    return (
      <div className="flex h-[240px] items-center justify-center text-sm text-muted-foreground">
        <p>No drawdown data yet</p>
      </div>
    );
  }

  return <div ref={containerRef} className="h-[240px] w-full" />;
}

// ─── Monthly P&L (derived from equity curve data) ──────────────────────────

function MonthlyPnLChart({
  equityData,
}: {
  equityData: EquityCurvePoint[] | undefined;
}) {
  const monthlyData = useMemo(() => {
    if (!equityData?.length) return [];

    const monthlyMap = new Map<
      string,
      { pnl: number; trades: number; wins: number; losses: number }
    >();

    for (const point of equityData) {
      const monthKey = point.date.substring(0, 7); // YYYY-MM
      const existing = monthlyMap.get(monthKey) || {
        pnl: 0,
        trades: 0,
        wins: 0,
        losses: 0,
      };
      const pnl = (point as any).pnl ?? 0;
      existing.pnl += pnl;
      existing.trades += 1;
      if (pnl > 0) existing.wins += 1;
      else if (pnl < 0) existing.losses += 1;
      monthlyMap.set(monthKey, existing);
    }

    return Array.from(monthlyMap.entries())
      .map(([month, d]) => ({
        month,
        ...d,
        label: new Date(month + "-01").toLocaleDateString("en-US", {
          month: "short",
          year: "2-digit",
        }),
      }))
      .sort((a, b) => a.month.localeCompare(b.month));
  }, [equityData]);

  if (!monthlyData.length) {
    return (
      <div className="flex h-[280px] items-center justify-center text-sm text-muted-foreground">
        No monthly data yet
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart
        data={monthlyData}
        margin={{ top: 5, right: 20, left: 10, bottom: 5 }}
      >
        <CartesianGrid
          strokeDasharray="3 3"
          stroke="rgba(255,255,255,0.04)"
          vertical={false}
        />
        <XAxis
          dataKey="label"
          stroke="#6b7280"
          fontSize={11}
          tick={{ fill: "#9ca3af" }}
        />
        <YAxis
          stroke="#6b7280"
          fontSize={11}
          tickFormatter={(v) => formatCurrency(v)}
          tick={{ fill: "#9ca3af" }}
        />
        <Tooltip
          content={({ active, payload, label }) => {
            if (!active || !payload?.length) return null;
            const d = payload[0].payload;
            return (
              <div className="rounded-lg border border-border bg-card px-3 py-2 text-xs shadow-lg">
                <p className="mb-1 font-medium text-foreground">{label}</p>
                <p
                  className="font-mono"
                  style={{ color: d.pnl >= 0 ? "#22c55e" : "#ef4444" }}
                >
                  P&L: {formatCurrency(d.pnl)}
                </p>
                <p className="font-mono text-muted-foreground">
                  {d.trades} trade{d.trades !== 1 ? "s" : ""} ({d.wins}W /{" "}
                  {d.losses}L)
                </p>
              </div>
            );
          }}
        />
        <Bar dataKey="pnl" radius={[4, 4, 0, 0]} maxBarSize={48}>
          {monthlyData.map((entry, i) => (
            <Cell
              key={i}
              fill={entry.pnl >= 0 ? "#22c55e" : "#ef4444"}
              fillOpacity={0.8}
            />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

// ─── Main Page ──────────────────────────────────────────────────────────────

export default function AnalyticsPage() {
  const [timeRange, setTimeRange] = useState<number>(90);

  const equityCurve = useQuery({
    queryKey: ["analytics", "equity-curve", timeRange],
    queryFn: async () => {
      const res = await api.analytics.equityCurve({ days: timeRange });
      return res.data;
    },
  });

  const drawdown = useQuery({
    queryKey: ["analytics", "drawdown", timeRange],
    queryFn: async () => {
      const res = await api.analytics.drawdown({ days: timeRange });
      return (res as any).data as DrawdownPoint[];
    },
  });

  const pairPerf = useQuery({
    queryKey: ["analytics", "pairs"],
    queryFn: async () => {
      const res = await api.analytics.pairPerformance();
      return res.data;
    },
  });

  const sessionPerf = useQuery({
    queryKey: ["analytics", "sessions"],
    queryFn: async () => {
      const res = await api.analytics.sessionPerformance();
      return res.data;
    },
  });

  const rDist = useQuery({
    queryKey: ["analytics", "r-distribution"],
    queryFn: async () => {
      const res = await api.analytics.rDistribution();
      return res.data;
    },
  });

  const isLoading =
    equityCurve.isLoading ||
    drawdown.isLoading ||
    pairPerf.isLoading ||
    sessionPerf.isLoading ||
    rDist.isLoading;

  const isEmpty =
    !isLoading &&
    !equityCurve.data?.length &&
    !pairPerf.data?.length &&
    !sessionPerf.data?.length;

  return (
    <div className="animate-fade-in space-y-6">
      {/* ── Header ── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Analytics</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Deep dive into your trading performance metrics.
          </p>
        </div>
        <div className="flex gap-1 rounded-lg bg-secondary p-1">
          {TIME_RANGES.map((range) => (
            <button
              key={range.days}
              onClick={() => setTimeRange(range.days)}
              className={cn(
                "rounded-md px-3 py-1.5 text-xs font-medium transition-all",
                timeRange === range.days
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {range.label}
            </button>
          ))}
        </div>
      </div>

      {isEmpty ? (
        <EmptyState />
      ) : (
        <>
          {/* ── Equity Curve ── */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-profit" />
                Equity Curve
              </CardTitle>
              {equityCurve.data && equityCurve.data.length > 0 && (
                <Badge variant="secondary" className="font-mono text-xs">
                  {equityCurve.data.length} trades
                </Badge>
              )}
            </CardHeader>
            <CardContent>
              {equityCurve.isLoading ? (
                <Skeleton className="h-[340px] w-full" />
              ) : (
                <EquityCurveChart data={equityCurve.data} />
              )}
            </CardContent>
          </Card>

          {/* ── Drawdown ── */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingDown className="h-4 w-4 text-loss" />
                Drawdown
              </CardTitle>
            </CardHeader>
            <CardContent>
              {drawdown.isLoading ? (
                <Skeleton className="h-[240px] w-full" />
              ) : (
                <DrawdownChart data={drawdown.data} />
              )}
            </CardContent>
          </Card>

          {/* ── Pair + Session (2-col) ── */}
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Pair Performance */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="h-4 w-4 text-primary" />
                  Pair Performance
                </CardTitle>
              </CardHeader>
              <CardContent>
                {pairPerf.isLoading ? (
                  <Skeleton className="h-[380px] w-full" />
                ) : !pairPerf.data?.length ? (
                  <div className="flex h-[380px] items-center justify-center text-sm text-muted-foreground">
                    No pair data yet
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height={380}>
                    <BarChart
                      data={pairPerf.data}
                      layout="vertical"
                      margin={{ top: 5, right: 30, left: 10, bottom: 5 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="rgba(255,255,255,0.04)"
                        horizontal={false}
                      />
                      <XAxis
                        type="number"
                        stroke="#6b7280"
                        fontSize={11}
                        tickFormatter={(v) =>
                          v >= 1000
                            ? `$${(v / 1000).toFixed(1)}k`
                            : `$${v.toFixed(0)}`
                        }
                        tick={{ fill: "#9ca3af" }}
                      />
                      <YAxis
                        type="category"
                        dataKey="pair"
                        stroke="#6b7280"
                        fontSize={12}
                        tick={{ fill: "#9ca3af" }}
                        width={64}
                      />
                      <Tooltip
                        content={({ active, payload, label }) => {
                          if (!active || !payload?.length) return null;
                          const d = payload[0].payload as PairPerformance;
                          return (
                            <div className="rounded-lg border border-border bg-card px-3 py-2 text-xs shadow-lg">
                              <p className="mb-1 font-semibold text-foreground">
                                {label}
                              </p>
                              <p
                                className="font-mono"
                                style={{
                                  color:
                                    d.totalPnL >= 0 ? "#22c55e" : "#ef4444",
                                }}
                              >
                                P&L: {formatCurrency(d.totalPnL)}
                              </p>
                              <p className="font-mono text-muted-foreground">
                                Win Rate: {d.winRate != null ? `${d.winRate.toFixed(1)}%` : "—"}
                              </p>
                              <p className="font-mono text-muted-foreground">
                                Trades: {d.totalTrades}
                              </p>
                              <p className="font-mono text-muted-foreground">
                                Avg RR: {d.avgRR != null ? `${d.avgRR.toFixed(2)}R` : "—"}
                              </p>
                              <p className="font-mono text-muted-foreground">
                                PF: {d.profitFactor != null ? d.profitFactor.toFixed(2) : "—"}
                              </p>
                            </div>
                          );
                        }}
                      />
                      <Bar
                        dataKey="totalPnL"
                        radius={[0, 4, 4, 0]}
                        maxBarSize={28}
                      >
                        {pairPerf.data.map((entry, i) => (
                          <Cell
                            key={i}
                            fill={
                              entry.totalPnL >= 0 ? "#22c55e" : "#ef4444"
                            }
                            fillOpacity={0.8}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            {/* Session Performance */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <PieChart className="h-4 w-4 text-amber-400" />
                  Session Performance
                </CardTitle>
              </CardHeader>
              <CardContent>
                {sessionPerf.isLoading ? (
                  <div className="space-y-4">
                    {[1, 2, 3, 4].map((i) => (
                      <Skeleton key={i} className="h-[82px] w-full" />
                    ))}
                  </div>
                ) : !sessionPerf.data?.length ? (
                  <div className="flex h-[380px] items-center justify-center text-sm text-muted-foreground">
                    No session data yet
                  </div>
                ) : (
                  <div className="space-y-3">
                    {sessionPerf.data.map((session) => {
                      const sessionKey =
                        (session.session || "").toLowerCase();
                      const config = SESSION_CONFIG[sessionKey] ?? {
                        label: session.session || "Unknown",
                        color: "#6b7280",
                        icon: "📊",
                      };
                      return (
                        <div
                          key={session.session}
                          className="group rounded-lg border border-border bg-card/50 p-4 transition-colors hover:border-primary/30"
                        >
                          <div className="mb-3 flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className="text-lg">{config.icon}</span>
                              <span className="text-sm font-medium">
                                {config.label}
                              </span>
                            </div>
                            <Badge
                              variant="outline"
                              className={cn(
                                "font-mono text-xs",
                                session.totalPnL >= 0
                                  ? "border-profit/30 text-profit"
                                  : "border-loss/30 text-loss"
                              )}
                            >
                              {formatCurrency(session.totalPnL)}
                            </Badge>
                          </div>
                          <div className="grid grid-cols-3 gap-3">
                            <div>
                              <p className="mb-0.5 text-[10px] uppercase tracking-wider text-muted-foreground">
                                Trades
                              </p>
                              <p className="font-mono text-sm font-semibold">
                                {session.totalTrades}
                              </p>
                            </div>
                            <div>
                              <p className="mb-0.5 text-[10px] uppercase tracking-wider text-muted-foreground">
                                Win Rate
                              </p>
                              <p
                                className={cn(
                                  "font-mono text-sm font-semibold",
                                  session.winRate >= 50
                                    ? "text-profit"
                                    : "text-loss"
                                )}
                              >
                                {session.winRate.toFixed(1)}%
                              </p>
                            </div>
                            <div>
                              <p className="mb-0.5 text-[10px] uppercase tracking-wider text-muted-foreground">
                                Avg R
                              </p>
                              <p
                                className={cn(
                                  "font-mono text-sm font-semibold",
                                  (session.avgRR || 0) >= 0
                                    ? "text-profit"
                                    : "text-loss"
                                )}
                              >
                                {(session.avgRR || 0).toFixed(2)}R
                              </p>
                            </div>
                          </div>
                          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                            <div
                              className="h-full rounded-full bg-profit transition-all duration-500"
                              style={{
                                width: `${Math.min(session.winRate, 100)}%`,
                              }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* ── R Distribution ── */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-4 w-4 text-purple-400" />
                R Multiple Distribution
              </CardTitle>
            </CardHeader>
            <CardContent>
              {rDist.isLoading ? (
                <Skeleton className="h-[280px] w-full" />
              ) : !rDist.data?.length ? (
                <div className="flex h-[280px] items-center justify-center text-sm text-muted-foreground">
                  No R distribution data yet
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart
                    data={rDist.data}
                    margin={{ top: 5, right: 20, left: 5, bottom: 5 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="rgba(255,255,255,0.04)"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="label"
                      stroke="#6b7280"
                      fontSize={10}
                      tick={{ fill: "#9ca3af" }}
                      interval={0}
                      angle={-20}
                      textAnchor="end"
                      height={50}
                    />
                    <YAxis
                      stroke="#6b7280"
                      fontSize={11}
                      allowDecimals={false}
                      tick={{ fill: "#9ca3af" }}
                    />
                    <Tooltip
                      content={({ active, payload, label }) => {
                        if (!active || !payload?.length) return null;
                        const count = payload[0].value as number;
                        return (
                          <div className="rounded-lg border border-border bg-card px-3 py-2 text-xs shadow-lg">
                            <p className="mb-0.5 font-medium text-foreground">
                              {label}
                            </p>
                            <p className="font-mono text-muted-foreground">
                              {count} trade{count !== 1 ? "s" : ""}
                            </p>
                          </div>
                        );
                      }}
                    />
                    <Bar
                      dataKey="count"
                      radius={[4, 4, 0, 0]}
                      maxBarSize={56}
                    >
                      {rDist.data?.map((entry, i) => (
                        <Cell
                          key={i}
                          fill={
                            R_BUCKET_COLORS[i % R_BUCKET_COLORS.length]
                          }
                          fillOpacity={0.85}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          {/* ── Monthly P&L ── */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-blue-400" />
                Monthly P&L
              </CardTitle>
            </CardHeader>
            <CardContent>
              {equityCurve.isLoading ? (
                <Skeleton className="h-[280px] w-full" />
              ) : (
                <MonthlyPnLChart equityData={equityCurve.data} />
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

// ─── Empty State ────────────────────────────────────────────────────────────

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-24">
      <BarChart3 className="mb-4 h-16 w-16 text-muted-foreground/25" />
      <h3 className="text-lg font-medium text-muted-foreground">
        No Analytics Data Yet
      </h3>
      <p className="mt-1 max-w-md text-center text-sm text-muted-foreground/70">
        Start logging your trades to unlock powerful analytics. Track your
        equity curve, drawdown, pair performance, and R multiple distribution.
      </p>
    </div>
  );
}