"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import api from "@/lib/api";
import TradeForm, { type TradeFormValues } from "@/components/trade/TradeForm";

export default function NewTradePage() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const createMutation = useMutation({
    mutationFn: (values: TradeFormValues) =>
      api.trades.create(values as Parameters<typeof api.trades.create>[0]),
    onSuccess: (data) => {
      toast.success("Trade created successfully");
      queryClient.invalidateQueries({ queryKey: ["trades"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      router.push(`/trades/${data.data._id}`);
    },
    onError: (error: Error) => {
      toast.error(error.message || "Failed to create trade");
    },
  });

  const handleSubmit = async (values: TradeFormValues) => {
    await createMutation.mutateAsync(values);
  };

  return (
    <div className="max-w-4xl mx-auto">
      <TradeForm
        onSubmit={handleSubmit}
        isSubmitting={createMutation.isPending}
      />
    </div>
  );
}