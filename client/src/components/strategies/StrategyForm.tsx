"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import {
  ArrowLeft,
  Save,
  Trash2,
  Plus,
  ChevronDown,
  ChevronUp,
  X,
  Target,
  Eye,
  TrendingUp,
  LogOut,
  FileText,
  ImageIcon,
  Tag,
  ToggleLeft,
  ToggleRight,
  CheckCircle,
} from "lucide-react";
import api from "@/lib/api";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { Textarea } from "@/components/ui/Textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Skeleton } from "@/components/ui/Skeleton";
import { cn } from "@/lib/utils";
import type { Strategy, StrategyChecklistItem, Screenshot } from "@/types";

// ─── Schema ─────────────────────────────────────────────────────────────────

const strategyFormSchema = z.object({
  name: z.string().min(1, "Strategy name is required").max(100),
  description: z.string().optional(),
  setupRules: z.string().optional(),
  entryRules: z.string().optional(),
  exitRules: z.string().optional(),
  checklist: z
    .array(
      z.object({
        key: z.string().min(1, "Key is required"),
        label: z.string().min(1, "Label is required"),
      })
    )
    .optional(),
  screenshots: z
    .array(
      z.object({
        type: z.enum(["before", "after", "analysis"]),
        title: z.string().min(1, "Title is required"),
        url: z.string().min(1, "URL is required"),
        notes: z.string().optional(),
      })
    )
    .optional(),
  notes: z.string().optional(),
  tags: z.array(z.string()).optional(),
  isActive: z.boolean(),
});

type StrategyFormValues = z.infer<typeof strategyFormSchema>;

// ─── Section Header ─────────────────────────────────────────────────────────

function SectionHeader({
  title,
  icon,
  isOpen,
  onToggle,
  count,
}: {
  title: string;
  icon: React.ReactNode;
  isOpen: boolean;
  onToggle: () => void;
  count?: number;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className="flex w-full items-center justify-between rounded-lg border border-border bg-card/50 px-4 py-3 text-left transition-colors hover:bg-accent/50"
    >
      <div className="flex items-center gap-3">
        <span className="text-muted-foreground">{icon}</span>
        <span className="text-sm font-medium">{title}</span>
        {count !== undefined && count > 0 && (
          <Badge variant="secondary" className="text-[10px]">
            {count}
          </Badge>
        )}
      </div>
      {isOpen ? (
        <ChevronUp className="h-4 w-4 text-muted-foreground" />
      ) : (
        <ChevronDown className="h-4 w-4 text-muted-foreground" />
      )}
    </button>
  );
}

// ─── Tag Input ──────────────────────────────────────────────────────────────

function TagInput({
  tags,
  onChange,
  label,
  placeholder = "Add tag...",
}: {
  tags: string[];
  onChange: (tags: string[]) => void;
  label: string;
  placeholder?: string;
}) {
  const [input, setInput] = useState("");

  const addTag = () => {
    const trimmed = input.trim();
    if (trimmed && !tags.includes(trimmed)) {
      onChange([...tags, trimmed]);
      setInput("");
    }
  };

  const removeTag = (tag: string) => {
    onChange(tags.filter((t) => t !== tag));
  };

  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      <div className="flex gap-2">
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              addTag();
            }
          }}
          placeholder={placeholder}
          className="h-9 flex-1 text-sm"
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={addTag}
          className="h-9"
        >
          <Plus className="h-3.5 w-3.5" />
        </Button>
      </div>
      {tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-1">
          {tags.map((tag) => (
            <Badge
              key={tag}
              variant="secondary"
              className="cursor-pointer gap-1 pr-1 text-xs"
              onClick={() => removeTag(tag)}
            >
              {tag}
              <X className="h-3 w-3 hover:text-destructive" />
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Main Form Component ────────────────────────────────────────────────────

interface StrategyFormProps {
  isEditing?: boolean;
  strategyId?: string;
  defaultValues?: Partial<StrategyFormValues>;
  isLoading?: boolean;
}

export default function StrategyForm({
  isEditing = false,
  strategyId,
  defaultValues,
  isLoading: isFetching,
}: StrategyFormProps) {
  const router = useRouter();

  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    description: true,
    setup: false,
    entry: false,
    exit: false,
    checklist: false,
    screenshots: false,
    notes: false,
  });

  const toggleSection = (key: string) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const form = useForm<StrategyFormValues>({
    resolver: zodResolver(strategyFormSchema),
    defaultValues: {
      name: "",
      description: "",
      setupRules: "",
      entryRules: "",
      exitRules: "",
      checklist: [],
      screenshots: [],
      notes: "",
      tags: [],
      isActive: true,
      ...defaultValues,
    },
  });

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
    reset,
  } = form;

  const tags = watch("tags") || [];
  const checklist = watch("checklist") || [];
  const screenshots = watch("screenshots") || [];
  const isActive = watch("isActive");

  // ─── Mutations ────────────────────────────────────────────────────────

  const createMutation = useMutation({
    mutationFn: (data: StrategyFormValues) =>
      api.strategies.create(data as Partial<Strategy>),
    onSuccess: (res) => {
      router.push(`/strategies/${(res.data as Strategy)._id}`);
    },
    onError: (err: Error) => {
      alert(err.message || "Failed to create strategy");
    },
  });

  const updateMutation = useMutation({
    mutationFn: (data: StrategyFormValues) =>
      api.strategies.update(strategyId!, data as Partial<Strategy>),
    onSuccess: () => {
      router.push(`/strategies/${strategyId}`);
    },
    onError: (err: Error) => {
      alert(err.message || "Failed to update strategy");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => api.strategies.delete(strategyId!),
    onSuccess: () => {
      router.push("/strategies");
    },
    onError: (err: Error) => {
      alert(err.message || "Failed to delete strategy");
    },
  });

  const onSubmit = (data: StrategyFormValues) => {
    if (isEditing) {
      updateMutation.mutate(data);
    } else {
      createMutation.mutate(data);
    }
  };

  const handleDelete = () => {
    if (confirm("Are you sure you want to delete this strategy?")) {
      deleteMutation.mutate();
    }
  };

  // ─── Checklist Helpers ────────────────────────────────────────────────

  const addChecklistItem = () => {
    setValue("checklist", [...checklist, { key: "", label: "" }]);
  };

  const updateChecklistItem = (
    idx: number,
    field: "key" | "label",
    value: string
  ) => {
    const updated = [...checklist];
    updated[idx] = { ...updated[idx], [field]: value };
    setValue("checklist", updated);
  };

  const removeChecklistItem = (idx: number) => {
    setValue(
      "checklist",
      checklist.filter((_, i) => i !== idx)
    );
  };

  // ─── Screenshot Helpers ───────────────────────────────────────────────

  const addScreenshot = () => {
    setValue("screenshots", [
      ...screenshots,
      { type: "before" as const, title: "", url: "", notes: "" },
    ]);
  };

  const updateScreenshot = (
    idx: number,
    field: keyof Screenshot,
    value: string
  ) => {
    const updated = [...screenshots];
    updated[idx] = { ...updated[idx], [field]: value } as Screenshot;
    setValue("screenshots", updated);
  };

  const removeScreenshot = (idx: number) => {
    setValue(
      "screenshots",
      screenshots.filter((_, i) => i !== idx)
    );
  };

  // ─── Loading State ────────────────────────────────────────────────────

  if (isFetching) {
    return (
      <div className="animate-fade-in space-y-6">
        <div className="flex items-center gap-4">
          <Skeleton className="h-8 w-8 rounded-full" />
          <Skeleton className="h-8 w-64" />
        </div>
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-32 w-full" />
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-14 w-full" />
        ))}
      </div>
    );
  }

  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  return (
    <div className="animate-fade-in space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => router.back()}
            className="h-8 w-8"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-xl font-bold tracking-tight">
              {isEditing ? "Edit Strategy" : "New Strategy"}
            </h1>
            <p className="text-sm text-muted-foreground">
              {isEditing
                ? "Update your trading strategy"
                : "Define a new trading strategy"}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          {isEditing && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleDelete}
              disabled={deleteMutation.isPending}
            >
              <Trash2 className="mr-1.5 h-4 w-4 text-destructive" />
              Delete
            </Button>
          )}
          <Button
            size="sm"
            onClick={handleSubmit(onSubmit)}
            disabled={isSubmitting}
          >
            <Save className="mr-1.5 h-4 w-4" />
            {isEditing ? "Save Changes" : "Create Strategy"}
          </Button>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Name & Active toggle */}
        <Card>
          <CardContent className="p-4">
            <div className="flex items-end gap-4">
              <div className="flex-1 space-y-1.5">
                <Label htmlFor="name">Strategy Name *</Label>
                <Input
                  id="name"
                  placeholder="e.g., London Breakout, Supply & Demand Reversal"
                  {...register("name")}
                  className={cn(errors.name && "border-destructive")}
                />
                {errors.name && (
                  <p className="text-xs text-destructive">
                    {errors.name.message}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setValue("isActive", !isActive)}
                className={cn(
                  "flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition-colors",
                  isActive
                    ? "border-profit/40 bg-profit/10 text-profit"
                    : "border-muted bg-muted/30 text-muted-foreground"
                )}
              >
                {isActive ? (
                  <ToggleRight className="h-5 w-5" />
                ) : (
                  <ToggleLeft className="h-5 w-5" />
                )}
                {isActive ? "Active" : "Inactive"}
              </button>
            </div>
          </CardContent>
        </Card>

        {/* Description */}
        <Card>
          <SectionHeader
            title="Description"
            icon={<FileText className="h-4 w-4" />}
            isOpen={openSections.description}
            onToggle={() => toggleSection("description")}
          />
          {openSections.description && (
            <CardContent className="border-t border-border p-4">
              <Textarea
                placeholder="Describe your strategy, key concepts, and when it works best..."
                {...register("description")}
                className="min-h-[100px]"
              />
            </CardContent>
          )}
        </Card>

        {/* Setup Rules */}
        <Card>
          <SectionHeader
            title="Setup Rules"
            icon={<Target className="h-4 w-4" />}
            isOpen={openSections.setup}
            onToggle={() => toggleSection("setup")}
          />
          {openSections.setup && (
            <CardContent className="border-t border-border p-4">
              <Textarea
                placeholder="What conditions must be met before considering this setup? e.g., HTF trend direction, key S/R levels, session overlap..."
                {...register("setupRules")}
                className="min-h-[120px]"
              />
            </CardContent>
          )}
        </Card>

        {/* Entry Rules */}
        <Card>
          <SectionHeader
            title="Entry Rules"
            icon={<Eye className="h-4 w-4" />}
            isOpen={openSections.entry}
            onToggle={() => toggleSection("entry")}
          />
          {openSections.entry && (
            <CardContent className="border-t border-border p-4">
              <Textarea
                placeholder="What confirms the entry? e.g., candlestick pattern, indicator confluence, order block reaction..."
                {...register("entryRules")}
                className="min-h-[120px]"
              />
            </CardContent>
          )}
        </Card>

        {/* Exit Rules */}
        <Card>
          <SectionHeader
            title="Exit Rules"
            icon={<LogOut className="h-4 w-4" />}
            isOpen={openSections.exit}
            onToggle={() => toggleSection("exit")}
          />
          {openSections.exit && (
            <CardContent className="border-t border-border p-4">
              <Textarea
                placeholder="How do you manage exits? e.g., TP placement, trailing stop rules, invalidation criteria..."
                {...register("exitRules")}
                className="min-h-[120px]"
              />
            </CardContent>
          )}
        </Card>

        {/* Checklist */}
        <Card>
          <SectionHeader
            title="Pre-Trade Checklist"
            icon={<CheckCircle className="h-4 w-4" />}
            isOpen={openSections.checklist}
            onToggle={() => toggleSection("checklist")}
            count={checklist.length}
          />
          {openSections.checklist && (
            <CardContent className="space-y-3 border-t border-border p-4">
              {checklist.length === 0 && (
                <p className="text-sm text-muted-foreground">
                  No checklist items yet. Add items to verify before each trade.
                </p>
              )}
              {checklist.map((item, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-2 rounded-lg border border-border bg-background/50 p-3"
                >
                  <div className="flex-1 space-y-2">
                    <Input
                      value={item.key}
                      onChange={(e) =>
                        updateChecklistItem(idx, "key", e.target.value)
                      }
                      placeholder="Key (e.g., htf_trend, sr_level)"
                      className="h-8 text-xs font-mono"
                    />
                    <Input
                      value={item.label}
                      onChange={(e) =>
                        updateChecklistItem(idx, "label", e.target.value)
                      }
                      placeholder="Label (e.g., HTF trend aligned with entry direction)"
                      className="h-8 text-sm"
                    />
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => removeChecklistItem(idx)}
                    className="mt-1 h-8 w-8 shrink-0 text-muted-foreground hover:text-destructive"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addChecklistItem}
                className="w-full"
              >
                <Plus className="mr-1.5 h-3.5 w-3.5" />
                Add Checklist Item
              </Button>
            </CardContent>
          )}
        </Card>

        {/* Screenshots */}
        <Card>
          <SectionHeader
            title="Screenshots"
            icon={<ImageIcon className="h-4 w-4" />}
            isOpen={openSections.screenshots}
            onToggle={() => toggleSection("screenshots")}
            count={screenshots.length}
          />
          {openSections.screenshots && (
            <CardContent className="space-y-3 border-t border-border p-4">
              {screenshots.length === 0 && (
                <p className="text-sm text-muted-foreground">
                  No screenshots yet. Add chart examples for reference.
                </p>
              )}
              {screenshots.map((ss, idx) => (
                <div
                  key={idx}
                  className="space-y-2 rounded-lg border border-border bg-background/50 p-3"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex gap-2">
                      {(["before", "after", "analysis"] as const).map(
                        (type) => (
                          <button
                            key={type}
                            type="button"
                            onClick={() =>
                              updateScreenshot(idx, "type", type)
                            }
                            className={cn(
                              "rounded-md px-2.5 py-1 text-xs font-medium capitalize transition-colors",
                              ss.type === type
                                ? "bg-primary text-primary-foreground"
                                : "bg-muted text-muted-foreground hover:bg-muted/80"
                            )}
                          >
                            {type}
                          </button>
                        )
                      )}
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => removeScreenshot(idx)}
                      className="h-7 w-7 text-muted-foreground hover:text-destructive"
                    >
                      <X className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                  <Input
                    value={ss.title}
                    onChange={(e) =>
                      updateScreenshot(idx, "title", e.target.value)
                    }
                    placeholder="Screenshot title..."
                    className="h-8 text-sm"
                  />
                  <Input
                    value={ss.url}
                    onChange={(e) =>
                      updateScreenshot(idx, "url", e.target.value)
                    }
                    placeholder="Image URL..."
                    className="h-8 text-sm"
                  />
                  <Input
                    value={ss.notes || ""}
                    onChange={(e) =>
                      updateScreenshot(idx, "notes", e.target.value)
                    }
                    placeholder="Notes (optional)..."
                    className="h-8 text-sm"
                  />
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addScreenshot}
                className="w-full"
              >
                <Plus className="mr-1.5 h-3.5 w-3.5" />
                Add Screenshot
              </Button>
            </CardContent>
          )}
        </Card>

        {/* Tags */}
        <Card>
          <CardContent className="p-4">
            <TagInput
              tags={tags}
              onChange={(val) => setValue("tags", val)}
              label="Tags"
              placeholder="Add tag (e.g., breakout, reversal, scalping)..."
            />
          </CardContent>
        </Card>

        {/* Notes */}
        <Card>
          <SectionHeader
            title="Additional Notes"
            icon={<FileText className="h-4 w-4" />}
            isOpen={openSections.notes}
            onToggle={() => toggleSection("notes")}
          />
          {openSections.notes && (
            <CardContent className="border-t border-border p-4">
              <Textarea
                placeholder="Any additional thoughts, observations, or reminders about this strategy..."
                {...register("notes")}
                className="min-h-[100px]"
              />
            </CardContent>
          )}
        </Card>
      </form>

      {/* Error display */}
      {(createMutation.error || updateMutation.error) && (
        <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-4">
          <p className="text-sm text-destructive">
            {createMutation.error?.message ||
              updateMutation.error?.message}
          </p>
        </div>
      )}
    </div>
  );
}

// ─── Re-export TagInput ──────────────────────────────────────────────────

export { TagInput };