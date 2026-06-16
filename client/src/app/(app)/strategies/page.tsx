"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Plus,
  Target,
  ChevronRight,
  Tag,
  CheckCircle,
  ImageIcon,
  ToggleRight,
  ToggleLeft,
  Trash2,
} from "lucide-react";
import api from "@/lib/api";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { Badge } from "@/components/ui/Badge";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import type { Strategy } from "@/types";

function StrategyCard({ strategy }: { strategy: Strategy }) {
  const queryClient = useQueryClient();
  const router = useRouter();

  const toggleMutation = useMutation({
    mutationFn: () =>
      api.strategies.update(strategy._id, { isActive: !strategy.isActive }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["strategies"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: () => api.strategies.delete(strategy._id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["strategies"] });
      toast.success("Strategy deleted");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  function handleDelete(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (window.confirm("Delete this strategy? This action cannot be undone.")) {
      deleteMutation.mutate();
    }
  }

  const checklistCount = strategy.checklist?.length || 0;
  const screenshotCount = strategy.screenshots?.length || 0;

  return (
    <Link href={`/strategies/${strategy._id}`}>
      <Card className="group cursor-pointer transition-all hover:border-primary/40 hover:shadow-lg">
        <CardContent className="p-5">
          <div className="flex items-start justify-between">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <div
                  className={cn(
                    "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg",
                    strategy.isActive
                      ? "bg-profit/10 text-profit"
                      : "bg-muted text-muted-foreground"
                  )}
                >
                  <Target className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="truncate text-sm font-semibold">
                    {strategy.name}
                  </h3>
                  {strategy.description && (
                    <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
                      {strategy.description}
                    </p>
                  )}
                </div>
              </div>

              {/* Stats row */}
              <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                {checklistCount > 0 && (
                  <span className="inline-flex items-center gap-1">
                    <CheckCircle className="h-3 w-3" />
                    {checklistCount} checks
                  </span>
                )}
                {screenshotCount > 0 && (
                  <span className="inline-flex items-center gap-1">
                    <ImageIcon className="h-3 w-3" />
                    {screenshotCount} screenshots
                  </span>
                )}
                {strategy.totalTrades !== undefined && (
                  <span>{strategy.totalTrades} trades</span>
                )}
                {strategy.winRate !== undefined && strategy.totalTrades ? (
                  <span
                    className={cn(
                      "font-mono",
                      strategy.winRate >= 50 ? "text-profit" : "text-loss"
                    )}
                  >
                    {strategy.winRate.toFixed(0)}% WR
                  </span>
                ) : null}
                {strategy.avgRR !== undefined && strategy.totalTrades ? (
                  <span className="font-mono">
                    {strategy.avgRR.toFixed(1)}R avg
                  </span>
                ) : null}
              </div>

              {/* Tags */}
              {strategy.tags && strategy.tags.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1">
                  {strategy.tags.slice(0, 4).map((tag) => (
                    <Badge
                      key={tag}
                      variant="outline"
                      className="border-transparent bg-secondary/50 px-1.5 py-0 text-[10px]"
                    >
                      {tag}
                    </Badge>
                  ))}
                  {strategy.tags.length > 4 && (
                    <Badge
                      variant="outline"
                      className="border-transparent bg-secondary/50 px-1.5 py-0 text-[10px]"
                    >
                      +{strategy.tags.length - 4}
                    </Badge>
                  )}
                </div>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  toggleMutation.mutate();
                }}
                title={
                  strategy.isActive ? "Deactivate strategy" : "Activate strategy"
                }
                className={cn(
                  "rounded p-1 transition-colors hover:bg-accent",
                  strategy.isActive ? "text-profit" : "text-muted-foreground"
                )}
              >
                {strategy.isActive ? (
                  <ToggleRight className="h-5 w-5" />
                ) : (
                  <ToggleLeft className="h-5 w-5" />
                )}
              </button>
              <button
                type="button"
                onClick={handleDelete}
                title="Delete strategy"
                className="rounded p-1 text-muted-foreground/50 transition-colors hover:bg-accent hover:text-loss"
              >
                <Trash2 className="h-4 w-4" />
              </button>
              <ChevronRight className="h-4 w-4 text-muted-foreground/40 transition-colors group-hover:text-foreground" />
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

export default function StrategiesPage() {
  const { data, isLoading, error } = useQuery({
    queryKey: ["strategies"],
    queryFn: async () => {
      const res = await api.strategies.list();
      return res.data;
    },
  });

  if (isLoading) {
    return (
      <div className="animate-fade-in space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <Skeleton className="h-8 w-48" />
            <Skeleton className="mt-1 h-4 w-64" />
          </div>
          <Skeleton className="h-9 w-36" />
        </div>
        {[1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-[100px] w-full" />
        ))}
      </div>
    );
  }

  const strategies: Strategy[] = Array.isArray(data) ? data : [];
  const activeCount = strategies.filter((s) => s.isActive).length;

  return (
    <div className="animate-fade-in space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Strategy Vault
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {strategies.length > 0
              ? `${strategies.length} strategies · ${activeCount} active`
              : "Document and refine your trading strategies"}
          </p>
        </div>
        <Button asChild>
          <Link href="/strategies/new">
            <Plus className="mr-1.5 h-4 w-4" />
            New Strategy
          </Link>
        </Button>
      </div>

      {/* Error state */}
      {error ? (
        <div className="flex flex-col items-center justify-center py-20">
          <Target className="mb-4 h-12 w-12 text-muted-foreground/50" />
          <h3 className="text-lg font-medium text-muted-foreground">
            Failed to load strategies
          </h3>
          <p className="mt-1 text-sm text-muted-foreground/70">
            {(error as Error).message}
          </p>
        </div>
      ) : strategies.length === 0 ? (
        /* Empty state */
        <div className="flex flex-col items-center justify-center py-20">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-muted/50">
            <Target className="h-8 w-8 text-muted-foreground/40" />
          </div>
          <h3 className="text-lg font-medium text-muted-foreground">
            No Strategies Yet
          </h3>
          <p className="mt-1 max-w-sm text-center text-sm text-muted-foreground/70">
            Create your first strategy to document your edge and track
            performance over time.
          </p>
          <Button className="mt-4" asChild>
            <Link href="/strategies/new">
              <Plus className="mr-1.5 h-4 w-4" />
              Create Strategy
            </Link>
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {strategies.map((strategy) => (
            <StrategyCard key={strategy._id} strategy={strategy} />
          ))}
        </div>
      )}
    </div>
  );
}