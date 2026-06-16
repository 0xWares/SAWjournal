"use client";

import { memo } from "react";
import { useRouter } from "next/navigation";
import { Download, Copy, Archive, Edit3, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Card, CardContent } from "@/components/ui/Card";
import { formatCurrency, formatRR, formatDate, cn } from "@/lib/utils";
import type { Trade } from "@/types";

const SESSION_LABELS: Record<string, string> = {
  asian: "Asian", london: "London", new_york: "New York",
  london_ny_overlap: "London/NY Overlap", asian_london_overlap: "Asian/London Overlap", other: "Other",
};

interface TradeMobileCardProps {
  trade: Trade;
  isSelected: boolean;
  onToggleSelect: (id: string) => void;
  onDownloadPdf: (trade: Trade) => void;
  onDuplicate: (id: string) => void;
  onArchive: (id: string) => void;
  onDelete: (id: string) => void;
}

function TradeMobileCardInner(props: TradeMobileCardProps) {
  const { trade, isSelected, onToggleSelect, onDownloadPdf, onDuplicate, onArchive, onDelete } = props;
  const router = useRouter();

  return (
    <Card
      className={cn("cursor-pointer transition-colors hover:border-primary/30", isSelected && "border-primary/50 bg-primary/[0.02]")}
      onClick={() => router.push(`/trades/${trade._id}`)}
    >
      <CardContent className="p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <div onClick={(e) => e.stopPropagation()}>
              <input type="checkbox" checked={isSelected} onChange={() => onToggleSelect(trade._id)} className="h-4 w-4 cursor-pointer accent-primary" />
            </div>
            <span className="text-sm font-bold font-mono">{trade.pair}</span>
            <Badge className={trade.direction === "long" ? "text-profit border-profit/30 bg-profit/10" : "text-loss border-loss/30 bg-loss/10"}>
              {trade.direction.toUpperCase()}
            </Badge>
          </div>
          <span className="text-xs text-muted-foreground">{formatDate(trade.openTime)}</span>
        </div>

        <div className="grid grid-cols-3 gap-2 text-xs">
          <div><span className="text-muted-foreground">Entry</span><p className="font-mono font-medium">{trade.entryPrice}</p></div>
          <div><span className="text-muted-foreground">Exit</span><p className="font-mono font-medium">{trade.exitPrice || "—"}</p></div>
          <div>
            <span className="text-muted-foreground">P&L</span>
            <p className={cn("font-mono font-semibold", (trade.netPnL || 0) > 0 ? "text-profit" : (trade.netPnL || 0) < 0 ? "text-loss" : "text-muted-foreground")}>
              {trade.netPnL !== undefined ? formatCurrency(trade.netPnL) : "—"}
            </p>
          </div>
        </div>

        <div className="mt-2 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span>{formatRR(trade.RMultiple || 0)}</span>
            <span>·</span>
            <span>{SESSION_LABELS[trade.session] || trade.session}</span>
          </div>
          <div className="flex gap-1">
            <button onClick={async (e) => { e.stopPropagation(); await onDownloadPdf(trade); }} className="rounded p-1.5 text-muted-foreground hover:bg-accent" title="Download PDF"><Download className="h-3.5 w-3.5" /></button>
            <button onClick={(e) => { e.stopPropagation(); onDuplicate(trade._id); }} className="rounded p-1.5 text-muted-foreground hover:bg-accent"><Copy className="h-3.5 w-3.5" /></button>
            <button onClick={(e) => { e.stopPropagation(); onArchive(trade._id); }} className="rounded p-1.5 text-muted-foreground hover:bg-accent"><Archive className="h-3.5 w-3.5" /></button>
            <button onClick={(e) => { e.stopPropagation(); router.push(`/trades/${trade._id}/edit`); }} className="rounded p-1.5 text-muted-foreground hover:bg-accent"><Edit3 className="h-3.5 w-3.5" /></button>
            <button onClick={(e) => { e.stopPropagation(); if (!confirm("Delete this trade? This cannot be undone.")) return; onDelete(trade._id); }} className="rounded p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive" title="Delete"><Trash2 className="h-3.5 w-3.5" /></button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export const TradeMobileCard = memo(TradeMobileCardInner);
