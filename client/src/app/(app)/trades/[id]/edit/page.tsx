"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter, useParams } from "next/navigation";
import { toast } from "sonner";
import api from "@/lib/api";
import TradeForm, { type TradeFormValues } from "@/components/trade/TradeForm";
import { Skeleton } from "@/components/ui/Skeleton";

export default function EditTradePage() {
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

  const updateMutation = useMutation({
    mutationFn: (values: TradeFormValues) =>
      api.trades.update(id, values as Parameters<typeof api.trades.update>[1]),
    onSuccess: (data) => {
      toast.success("Trade updated successfully");
      queryClient.invalidateQueries({ queryKey: ["trades"] });
      queryClient.invalidateQueries({ queryKey: ["trade", id] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      router.push(`/trades/${data.data._id}`);
    },
    onError: (error: Error) => {
      toast.error(error.message || "Failed to update trade");
    },
  });

  const handleSubmit = async (values: TradeFormValues) => {
    await updateMutation.mutateAsync(values);
  };

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-64" />
        <Skeleton className="h-64" />
        <Skeleton className="h-64" />
      </div>
    );
  }

  if (error || !tradeData?.data) {
    return (
      <div className="max-w-4xl mx-auto text-center py-20">
        <h2 className="text-xl font-semibold mb-2">Trade Not Found</h2>
        <p className="text-muted-foreground">
          This trade doesn't exist or has been deleted.
        </p>
      </div>
    );
  }

  const trade = tradeData.data;

  // Transform trade to form values
  const defaultValues = {
    strategyId: trade.strategyId || null,
    tradeType: trade.tradeType,
    pair: trade.pair,
    assetClass: trade.assetClass,
    direction: trade.direction,
    status: trade.status,
    entryPrice: trade.entryPrice,
    exitPrice: trade.exitPrice ?? null,
    stopLoss: trade.stopLoss ?? null,
    takeProfit: trade.takeProfit ?? null,
    lotSize: trade.lotSize,
    riskPercent: trade.riskPercent ?? null,
    riskAmount: trade.riskAmount ?? null,
    rewardAmount: trade.rewardAmount ?? null,
    RR: trade.RR ?? null,
    RMultiple: trade.RMultiple ?? null,
    grossPnL: trade.grossPnL ?? null,
    netPnL: trade.netPnL ?? null,
    pnlPercent: trade.pnlPercent ?? null,
    pnlPips: trade.pnlPips ?? null,
    spread: trade.spread ?? null,
    commission: trade.commission ?? null,
    slippage: trade.slippage ?? null,
    swapFee: trade.swapFee ?? null,
    session: trade.session,
    tradeDuration: trade.tradeDuration ?? null,
    openTime: trade.openTime as string,
    closeTime: (trade.closeTime as string) ?? null,
    trendDirection: trade.trendDirection ?? null,
    marketCondition: trade.marketCondition ?? null,
    HTFBias: trade.HTFBias ?? null,
    liquidityContext: trade.liquidityContext ?? undefined,
    marketStructure: trade.marketStructure ?? undefined,
    confidenceScore: trade.confidenceScore ?? null,
    disciplineScore: trade.disciplineScore ?? null,
    fatigueLevel: trade.fatigueLevel ?? null,
    emotionalStatePre: trade.emotionalStatePre ?? null,
    emotionalStatePost: trade.emotionalStatePost ?? null,
    revengeTrade: trade.revengeTrade ?? false,
    FOMOTrade: trade.FOMOTrade ?? false,
    hesitationTrade: trade.hesitationTrade ?? false,
    followedPlan: trade.followedPlan ?? null,
    strategyTags: trade.strategyTags || [],
    setupTags: trade.setupTags || [],
    mistakeTags: trade.mistakeTags || [],
    psychologyTags: trade.psychologyTags || [],
    executionNotes: trade.executionNotes ?? undefined,
    reflectionNotes: trade.reflectionNotes ?? undefined,
    lessonsLearned: trade.lessonsLearned ?? undefined,
    screenshots: (trade.screenshots || []).map((ss) => ({
      type: ss.type,
      title: ss.title,
      url: ss.url,
      notes: ss.notes || "",
    })),
  };

  return (
    <div className="max-w-4xl mx-auto">
      <TradeForm
        defaultValues={defaultValues}
        isEditing
        onSubmit={handleSubmit}
        isSubmitting={updateMutation.isPending}
      />
    </div>
  );
}