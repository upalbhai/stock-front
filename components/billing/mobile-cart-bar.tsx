"use client";

import { ShoppingBag, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/format";
import { useAuth } from "@/components/auth/auth-provider";

type MobileCartBarProps = {
  itemCount: number;
  total: number;
  hidden?: boolean;
  onOpenCheckout: () => void;
};

export function MobileCartBar({ itemCount, total, hidden, onOpenCheckout }: MobileCartBarProps) {
  const { user } = useAuth();
  const currency = user?.currency || "INR";

  if (hidden || !itemCount) return null;
  return (
    <div className="shrink-0 pb-[env(safe-area-inset-bottom)] lg:hidden">
      <Button
        type="button"
        className="h-auto min-h-14 w-full justify-between gap-2 whitespace-normal px-3 py-2"
        onClick={onOpenCheckout}
      >
        <span className="flex min-w-0 items-center gap-2 text-left">
          <ShoppingBag />
          <span aria-live="polite">
            <span className="block text-xs">
              {itemCount} {itemCount === 1 ? "item" : "items"}
            </span>
            <span className="block text-base font-semibold tabular-nums [overflow-wrap:anywhere]">
              {formatCurrency(total, currency)}
            </span>
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-2">
          Review bill <ArrowRight />
        </span>
      </Button>
    </div>
  );
}
