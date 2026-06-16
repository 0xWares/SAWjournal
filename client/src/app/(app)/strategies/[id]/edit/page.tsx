"use client";

import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import api from "@/lib/api";
import StrategyForm from "@/components/strategies/StrategyForm";
import type { Strategy } from "@/types";

export default function EditStrategyPage() {
  const { id } = useParams<{ id: string }>();

  const {
    data: strategy,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["strategy", id],
    queryFn: async () => {
      const res = await api.strategies.getById(id);
      return res.data as Strategy;
    },
  });

  if (isLoading || error) {
    return (
      <StrategyForm
        key="loading"
        isEditing
        strategyId={id}
        isLoading={isLoading}
      />
    );
  }

  return (
    <StrategyForm
      key="loaded"
      isEditing
      strategyId={id}
      defaultValues={{
        name: strategy?.name || "",
        description: strategy?.description || "",
        setupRules: strategy?.setupRules || "",
        entryRules: strategy?.entryRules || "",
        exitRules: strategy?.exitRules || "",
        checklist: strategy?.checklist?.map((item) => ({
          key: item.key,
          label: item.label,
        })) || [],
        screenshots: strategy?.screenshots?.map((ss) => ({
          type: ss.type,
          title: ss.title,
          url: ss.url,
          notes: ss.notes || "",
        })) || [],
        notes: strategy?.notes || "",
        tags: strategy?.tags || [],
        isActive: strategy?.isActive ?? true,
      }}
    />
  );
}