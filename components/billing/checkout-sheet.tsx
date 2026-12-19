"use client";

import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { BillingCartPanel } from "@/components/billing/billing-cart-panel";
import type { ComponentProps } from "react";

type CheckoutSheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
} & Omit<ComponentProps<typeof BillingCartPanel>, "variant" | "onClose">;

export function CheckoutSheet({ open, onOpenChange, ...cartProps }: CheckoutSheetProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        showCloseButton={false}
        aria-describedby={undefined}
        className="flex max-h-[96dvh] flex-col gap-0 rounded-t-xl border-t p-0 pb-[env(safe-area-inset-bottom)] data-[side=bottom]:h-[96dvh] sm:max-w-none"
      >
        <SheetTitle className="sr-only">Review bill</SheetTitle>
        <BillingCartPanel variant="sheet" onClose={() => onOpenChange(false)} {...cartProps} />
      </SheetContent>
    </Sheet>
  );
}
