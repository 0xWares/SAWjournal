"use client";

import { memo } from "react";
import { useRouter } from "next/navigation";
import {
  Download, Copy, Archive, Edit3, Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { formatCurrency, formatRR, formatDate, cn } from "@/lib/utils";
import type { Trade } from "@/types";

const SESSION_LABELS: Record<string, string> = {
  asian: "Asian", london: "London", new_york: "New York",
  london_ny_overlap: "London/NY Overlap", asian_london_overlap: "Asian/London Overlap", other: "Other",
};

interface TradeTableRowProps {
  trade: Trade;
  isSelected: boolean;
  onToggleSelect: (id: string) => void;
  onDownloadPdf: (trade: Trade) => void;
  onDuplicate: (id: string) => void;
  onArchive: (id: string) => void;
  onDelete: (id: string) => void;
}

function TradeTableRowInner(props: TradeTableRowProps) {
  const { trade, isSelected, onToggleSelect, onDownloadPdf, onDuplicate, onArchive, onDelete } = props;
  const router = useRouter();
  const pxDec = trade.assetClass === "forex" ? 5 : 2;
  const allTags = [
    ...(trade.strategyTags || []), ...(trade.setupTags || []),
    ...(trade.mistakeTags || []), ...(trade.psychologyTags || []),
  ];

  return (
    <tr
      className="border-b border-border/50 transition-colors hover:bg-accent/50 cursor-pointer"
      onClick={() => router.push(`/trades/${trade._id}`)}
    >
      <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
        <input type="checkbox" checked={isSelected} onChange={() => onToggleSelect(trade._id)} className="h-4 w-4 cursor-pointer accent-primary" />
      </td>
      <td className="px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold font-mono">{trade.pair}</span>
          {trade.assetClass && <span className="text-[10px] text-muted-foreground uppercase">{trade.assetClass}</span>}
        </div>
        {allTags.length > 0 && (
          <div className="mt-1 flex flex-wrap gap-1">
            {allTags.slice(0, 2).map((tag) => (
              <Badge key={tag} variant="secondary" className="text-[10px] px-1.5 py-0">{tag}</Badge>
            ))}
            {allTags.length > 2 && <span className="text-[10px] text-muted-foreground">+{allTags.length - 2}</span>}
          </div>
        )}
      </td>
      <td className="px-4 py-3">
        <Badge className={trade.direction === "long" ? "text-profit border-profit/30 bg-profit/10" : "text-loss border-loss/30 bg-loss/10"}>
          {trade.direction.toUpperCase()}
        </Badge>
      </td>
      <td className="px-4 py-3"><span className="text-sm font-mono tabular-nums">{trade.entryPrice.toFixed(pxDec)}</span></td>
      <td className="px-4 py-3"><span className="text-sm font-mono tabular-nums">{trade.exitPrice ? trade.exitPrice.toFixed(pxDec) : "—"}</span></td>
      <td className="px-4 py-3"><span className="text-sm font-mono tabular-nums text-muted-foreground">{trade.stopLoss ? trade.stopLoss.toFixed(pxDec) : "—"}</span></td>
      <td className="px-4 py-3"><span className="text-sm font-mono tabular-nums text-muted-foreground">{trade.takeProfit ? trade.takeProfit.toFixed(pxDec) : "—"}</span></td>
      <td className="px-4 py-3">
        <span className={cn("text-sm font-semibold font-mono tabular-nums", (trade.netPnL || 0) > 0 ? "text-profit" : (trade.netPnL || 0) < 0 ? "text-loss" : "text-muted-foreground")}>
          {trade.netPnL !== undefined ? formatCurrency(trade.netPnL) : "—"}
        </span>
      </td>
      <td className="px-4 py-3">
        <span className={cn("text-sm font-medium font-mono tabular-nums", (trade.RMultiple || 0) > 0 ? "text-profit" : (trade.RMultiple || 0) < 0 ? "text-loss" : "text-muted-foreground")}>
          {formatRR(trade.RMultiple || 0)}
        </span>
      </td>
      <td className="px-4 py-3"><span className="text-xs text-muted-foreground">{SESSION_LABELS[trade.session] || trade.session}</span></td>
      <td className="px-4 py-3"><span className="text-xs text-muted-foreground whitespace-nowrap">{formatDate(trade.openTime)}</span></td>
      <td className="px-4 py-3">
        <div className="flex items-center gap-1">
          <button onClick={async (e) => { e.stopPropagation(); await onDownloadPdf(trade); }} className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground transition-colors" title="Download PDF"><Download className="h-3.5 w-3.5" /></button>
          <button onClick={(e) => { e.stopPropagation(); onDuplicate(trade._id); }} className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground transition-colors" title="Duplicate"><Copy className="h-3.5 w-3.5" /></button>
          <button onClick={(e) => { e.stopPropagation(); onArchive(trade._id); }} className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground transition-colors" title={trade.isArchived ? "Unarchive" : "Archive"}><Archive className="h-3.5 w-3.5" /></button>
          <button onClick={(e) => { e.stopPropagation(); router.push(`/trades/${trade._id}/edit`); }} className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground transition-colors" title="Edit"><Edit3 className="h-3.5 w-3.5" /></button>
          <button onClick={(e) => { e.stopPropagation(); if (!confirm("Delete this trade? This cannot be undone.")) return; onDelete(trade._id); }} className="rounded p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors" title="Delete"><Trash2 className="h-3.5 w-3.5" /></button>
        </div>
      </td>
    </tr>
  );
}

export const TradeTableRow = memo(TradeTableRowInner);
