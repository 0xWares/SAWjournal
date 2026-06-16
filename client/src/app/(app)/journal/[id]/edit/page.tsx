"use client";

import { useQuery } from "@tanstack/react-query";
import { useParams } from "next/navigation";
import { Skeleton } from "@/components/ui/Skeleton";
import api from "@/lib/api";
import JournalForm from "@/components/journal/JournalForm";
import type { JournalFormValues } from "@/components/journal/JournalForm";

export default function EditJournalPage() {
  const params = useParams();
  const id = params.id as string;

  const { data: entry, isLoading, error } = useQuery({
    queryKey: ["journal", id],
    queryFn: async () => {
      const res = await api.journal.getById(id);
      return res.data;
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Skeleton className="h-8 w-8 rounded-md" />
          <Skeleton className="h-8 w-64" />
        </div>
        <Skeleton className="h-[400px] w-full" />
        <Skeleton className="h-[200px] w-full" />
      </div>
    );
  }

  if (error || !entry) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <h3 className="text-lg font-medium text-muted-foreground">
          Journal entry not found
        </h3>
      </div>
    );
  }

  const defaultValues: Partial<JournalFormValues> = {
    date: new Date(entry.date).toISOString().split("T")[0],
    trader: entry.trader ?? "",
    pair: entry.pair ?? "",
    sessionTime: entry.sessionTime ?? "",
    stateOfMind: entry.stateOfMind ?? "",
    energyLevel: entry.energyLevel ?? 3,
    sleptWell: entry.sleptWell ?? false,
    physicalState: entry.physicalState ?? "",
    premarketChecklist: entry.premarketChecklist ?? "",
    amAdgCycle: entry.amAdgCycle ?? "",
    goal: entry.goal ?? "",
    narrativeExpectedSetup: entry.narrativeExpectedSetup ?? "",
    worstCaseScenario: entry.worstCaseScenario ?? "",
    whyTakeThisTrade: entry.whyTakeThisTrade ?? "",
    executionRating: entry.executionRating ?? 3,
    forcedOrWaited: entry.forcedOrWaited ?? "",
    rmpTimeframe: entry.rmpTimeframe ?? "",
    rmpDirection: entry.rmpDirection ?? "",
    rmpWaitConfirm: entry.rmpWaitConfirm ?? "",
    mentalCapitalRisk: entry.mentalCapitalRisk ?? undefined,
    mentalCapitalComfortable: entry.mentalCapitalComfortable ?? false,
    feelingRelaxed: entry.feelingRelaxed ?? false,
    feelingScared: entry.feelingScared ?? false,
    feelingRevenge: entry.feelingRevenge ?? false,
    feelingStressed: entry.feelingStressed ?? false,
    feelingExcited: entry.feelingExcited ?? false,
    feelingGood: entry.feelingGood ?? false,
    feelingConfident: entry.feelingConfident ?? false,
    feelingBored: entry.feelingBored ?? false,
    feelingFomo: entry.feelingFomo ?? false,
    feelingYolo: entry.feelingYolo ?? false,
    feelingFurious: entry.feelingFurious ?? false,
    expectedRR: entry.expectedRR ?? undefined,
    expectedRRisk: entry.expectedRRisk ?? undefined,
    achievedRR: entry.achievedRR ?? undefined,
    achievedRRisk: entry.achievedRRisk ?? undefined,
    exitSLTP: entry.exitSLTP ?? "",
    exitBEPartial: entry.exitBEPartial ?? "",
    exitTrigger: entry.exitTrigger ?? "",
    exitRMTF: entry.exitRMTF ?? "",
    exitRVP: entry.exitRVP ?? "",
    exitSignalTriggered: entry.exitSignalTriggered ?? false,
    partialExit: entry.partialExit ?? false,
    tookProfit: entry.tookProfit ?? false,
    optimumExit: entry.optimumExit ?? false,
    ratingNarrative: entry.ratingNarrative ?? undefined,
    ratingRMP: entry.ratingRMP ?? undefined,
    ratingChecklist: entry.ratingChecklist ?? undefined,
    ratingExit: entry.ratingExit ?? undefined,
    ratingAdherence: entry.ratingAdherence ?? undefined,
    postTradeFeelings: entry.postTradeFeelings ?? "",
    notes: entry.notes ?? "",
    observations: entry.observations ?? "",
    whatYouDidBest: entry.whatYouDidBest ?? "",
    pcsNotes: entry.pcsNotes ?? "",
    fearGreed: entry.fearGreed ?? "",
    abundance: entry.abundance ?? "",
    doubtOverconfidence: entry.doubtOverconfidence ?? "",
  };

  return (
    <JournalForm defaultValues={defaultValues} isEditing entryId={id} />
  );
}