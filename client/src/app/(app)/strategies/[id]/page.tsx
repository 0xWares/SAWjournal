"use client";

import { useParams, useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import {
  ArrowLeft,
  Edit3,
  Target,
  Eye,
  TrendingUp,
  LogOut,
  FileText,
  ImageIcon,
  CheckCircle,
  Tag,
  ToggleRight,
  ToggleLeft,
  Calendar,
  Trash2,
} from "lucide-react";
import api from "@/lib/api";
import { Button } from "@/components/ui/Button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Skeleton } from "@/components/ui/Skeleton";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import type { Strategy } from "@/types";

function SectionCard({
  title,
  icon,
  content,
}: {
  title: string;
  icon: React.ReactNode;
  content?: string;
}) {
  if (!content) return null;
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-sm">
          {icon}
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
          {content}
        </p>
      </CardContent>
    </Card>
  );
}

export default function StrategyDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();

  const { data: strategy, isLoading, error } = useQuery({
    queryKey: ["strategy", id],
    queryFn: async () => {
      const res = await api.strategies.getById(id);
      return res.data as Strategy;
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => api.strategies.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["strategies"] });
      toast.success("Strategy deleted");
      router.push("/strategies");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  function handleDelete() {
    if (window.confirm("Delete this strategy? This action cannot be undone.")) {
      deleteMutation.mutate();
    }
  }

  if (isLoading) {
    return (
      <div className="animate-fade-in space-y-6">
        <div className="flex items-center gap-4">
          <Skeleton className="h-8 w-8 rounded-full" />
          <Skeleton className="h-8 w-64" />
        </div>
        {[1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-32 w-full" />
        ))}
      </div>
    );
  }

  if (error || !strategy) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <Target className="mb-4 h-12 w-12 text-muted-foreground/50" />
        <h3 className="text-lg font-medium text-muted-foreground">
          Strategy Not Found
        </h3>
        <p className="mt-1 text-sm text-muted-foreground/70">
          The strategy you're looking for doesn't exist or has been
          deleted.
        </p>
        <Button className="mt-4" variant="outline" asChild>
          <Link href="/strategies">
            <ArrowLeft className="mr-1.5 h-4 w-4" />
            Back to Strategies
          </Link>
        </Button>
      </div>
    );
  }

  const hasAnyContent =
    strategy.description ||
    strategy.setupRules ||
    strategy.entryRules ||
    strategy.exitRules ||
    strategy.checklist?.length ||
    strategy.screenshots?.length ||
    strategy.notes;

  return (
    <div className="animate-fade-in space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-start gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => router.back()}
            className="h-8 w-8"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <div className="flex items-center gap-3">
              <div
                className={cn(
                  "flex h-10 w-10 items-center justify-center rounded-lg",
                  strategy.isActive
                    ? "bg-profit/10 text-profit"
                    : "bg-muted text-muted-foreground"
                )}
              >
                <Target className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-xl font-bold tracking-tight">
                  {strategy.name}
                </h1>
                <div className="mt-1 flex items-center gap-2">
                  <Badge
                    variant="outline"
                    className={cn(
                      "gap-1 border-transparent text-xs",
                      strategy.isActive
                        ? "bg-profit/10 text-profit"
                        : "bg-muted text-muted-foreground"
                    )}
                  >
                    {strategy.isActive ? (
                      <ToggleRight className="h-3.5 w-3.5" />
                    ) : (
                      <ToggleLeft className="h-3.5 w-3.5" />
                    )}
                    {strategy.isActive ? "Active" : "Inactive"}
                  </Badge>
                  {strategy.totalTrades !== undefined && (
                    <Badge variant="outline" className="gap-1 border-transparent bg-secondary/50 text-xs">
                      {strategy.totalTrades} trade{strategy.totalTrades !== 1 ? "s" : ""}
                    </Badge>
                  )}
                  {strategy.winRate !== undefined && strategy.totalTrades ? (
                    <Badge
                      variant="outline"
                      className={cn(
                        "gap-1 border-transparent text-xs font-mono",
                        strategy.winRate >= 50
                          ? "bg-profit/10 text-profit"
                          : "bg-loss/10 text-loss"
                      )}
                    >
                      {strategy.winRate.toFixed(0)}% WR
                    </Badge>
                  ) : null}
                  {strategy.avgRR !== undefined && strategy.totalTrades ? (
                    <Badge variant="outline" className="gap-1 border-transparent bg-secondary/50 text-xs font-mono">
                      {strategy.avgRR.toFixed(1)}R avg
                    </Badge>
                  ) : null}
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={handleDelete}
            disabled={deleteMutation.isPending}
          >
            <Trash2 className="mr-1.5 h-4 w-4" />
            Delete
          </Button>
          <Button
            size="sm"
            onClick={() => router.push(`/strategies/${strategy._id}/edit`)}
          >
            <Edit3 className="mr-1.5 h-4 w-4" />
            Edit
          </Button>
        </div>
      </div>

      {/* Description */}
      {strategy.description && (
        <Card>
          <CardContent className="p-4">
            <p className="text-sm leading-relaxed text-muted-foreground">
              {strategy.description}
            </p>
          </CardContent>
        </Card>
      )}

      {/* Setup Rules */}
      <SectionCard
        title="Setup Rules"
        icon={<Target className="h-4 w-4" />}
        content={strategy.setupRules}
      />

      {/* Entry Rules */}
      <SectionCard
        title="Entry Rules"
        icon={<Eye className="h-4 w-4" />}
        content={strategy.entryRules}
      />

      {/* Exit Rules */}
      <SectionCard
        title="Exit Rules"
        icon={<LogOut className="h-4 w-4" />}
        content={strategy.exitRules}
      />

      {/* Checklist */}
      {strategy.checklist && strategy.checklist.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm">
              <CheckCircle className="h-4 w-4" />
              Pre-Trade Checklist
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {strategy.checklist.map((item, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2 text-sm text-muted-foreground"
                >
                  <CheckCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground/50" />
                  <span>
                    <span className="font-mono text-xs text-muted-foreground/70">
                      {item.key}
                    </span>
                    {item.label && (
                      <>
                        <span className="mx-1.5 text-muted-foreground/30">
                          —
                        </span>
                        {item.label}
                      </>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {/* Screenshots */}
      {strategy.screenshots && strategy.screenshots.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm">
              <ImageIcon className="h-4 w-4" />
              Screenshots ({strategy.screenshots.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {strategy.screenshots.map((ss, idx) => (
                <div
                  key={idx}
                  className="overflow-hidden rounded-lg border border-border bg-background/50"
                >
                  <div className="aspect-video bg-muted/30 flex items-center justify-center">
                    <ImageIcon className="h-8 w-8 text-muted-foreground/40" />
                  </div>
                  <div className="p-3">
                    <div className="flex items-center gap-2">
                      <Badge
                        variant="outline"
                        className="border-transparent bg-secondary/50 px-1.5 py-0 text-[10px] capitalize"
                      >
                        {ss.type}
                      </Badge>
                      <p className="text-sm font-medium">{ss.title}</p>
                    </div>
                    {ss.notes && (
                      <p className="mt-1 text-xs text-muted-foreground">
                        {ss.notes}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Notes */}
      <SectionCard
        title="Additional Notes"
        icon={<FileText className="h-4 w-4" />}
        content={strategy.notes}
      />

      {/* Tags */}
      {strategy.tags && strategy.tags.length > 0 && (
        <Card>
          <CardContent className="p-4">
            <div className="flex flex-wrap gap-1.5">
              <Tag className="h-4 w-4 text-muted-foreground" />
              {strategy.tags.map((tag) => (
                <Badge
                  key={tag}
                  variant="secondary"
                  className="text-xs"
                >
                  {tag}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* No content state */}
      {!hasAnyContent && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-8">
            <FileText className="mb-2 h-8 w-8 text-muted-foreground/40" />
            <p className="text-sm text-muted-foreground">
              This strategy is empty. Add setup rules, entry/exit criteria, and
              screenshots to document your edge.
            </p>
            <Button className="mt-4" size="sm" asChild>
              <Link href={`/strategies/${strategy._id}/edit`}>
                <Edit3 className="mr-1.5 h-4 w-4" />
                Fill In Strategy
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Timestamps */}
      <div className="flex items-center gap-4 text-xs text-muted-foreground/60">
        <span className="flex items-center gap-1">
          <Calendar className="h-3 w-3" />
          Created {new Date(strategy.createdAt).toLocaleDateString()}
        </span>
        <span>
          Updated {new Date(strategy.updatedAt).toLocaleDateString()}
        </span>
      </div>
    </div>
  );
}