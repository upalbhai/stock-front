"use client";

import { Button } from "@/components/ui/button";

type BillingSaleModeTabsProps = {
  showSaleModeTabs: boolean;
  wholesaleOnly: boolean;
  isWholesale: boolean;
  taxEnabled: boolean;
  taxMode: "exclusive" | "inclusive";
  onSaleModeChange: (mode: "retail" | "wholesale") => void;
};

export function BillingSaleModeTabs({
  showSaleModeTabs,
  wholesaleOnly,
  isWholesale,
  taxEnabled,
  taxMode,
  onSaleModeChange,
}: BillingSaleModeTabsProps) {
  return (
    <div className="flex shrink-0 flex-wrap items-center justify-between gap-1 px-1 text-sm">
      {showSaleModeTabs ? (
        <div role="group" aria-label="Bill type" className="flex gap-1 rounded-lg border bg-card p-1">
          {(["retail", "wholesale"] as const).map((mode) => (
            <Button
              key={mode}
              type="button"
              variant="ghost"
              size="sm"
              aria-pressed={isWholesale === (mode === "wholesale")}
              className="h-8 px-3 capitalize aria-pressed:bg-accent aria-pressed:text-primary"
              onClick={() => onSaleModeChange(mode)}
            >
              {mode}
            </Button>
          ))}
        </div>
      ) : (
        <h1 className="py-1.5 font-semibold">{wholesaleOnly ? "Wholesale bill" : "New bill"}</h1>
      )}
      <span className="text-xs text-muted-foreground">
        {taxEnabled ? (taxMode === "inclusive" ? "GST included" : "GST added") : "No GST"}
      </span>
      <div className="ml-auto hidden items-center gap-4 text-xs text-muted-foreground lg:flex">
        <span>
          <kbd>F2</kbd> Search
        </span>
        <span>
          <kbd>F4</kbd> Scan
        </span>
        <span>
          <kbd>F8</kbd> Payment
        </span>
      </div>
    </div>
  );
}
