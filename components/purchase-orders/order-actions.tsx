"use client";

import * as React from "react";
import { useMutation } from "@tanstack/react-query";
import { ChevronDown, Mail, MessageCircle, Printer, XCircle } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "@/components/auth/auth-provider";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { getErrorMessage } from "@/lib/error";
import { formatCurrency } from "@/lib/format";
import type { PurchaseOrder } from "@/lib/types";
import { purchaseOrderService } from "@/services/purchase-order.service";
import { OrderButton, OrderDialog } from "./order-ui";

type Action = "email" | "whatsapp" | "print" | "cancel";

type Props = {
  po: PurchaseOrder;
  pricing: boolean;
  onSaved: () => void;
};

export function OrderActions({ po, pricing, onSaved }: Props) {
  const { token, user, hasPermission } = useAuth();
  const [action, setAction] = React.useState<Action | null>(null);
  const trigger = React.useRef<HTMLButtonElement>(null);
  const dealer = typeof po.dealerId === "object" ? po.dealerId : null;
  const canUpdate = hasPermission("purchase_orders", "update");
  const canCancel = hasPermission("purchase_orders", "void") && ["draft", "sent"].includes(po.status);
  const canMarkSent = canUpdate && po.status === "draft";
  const currency = user?.currency || "INR";

  const save = useMutation({
    mutationFn: (action: Action) => {
      if (action === "email") return purchaseOrderService.sendEmail(po._id, dealer?.email, token);
      if (action === "cancel") return purchaseOrderService.cancelPurchaseOrder(po._id, "Cancelled by user", token);
      return purchaseOrderService.markSent(po._id, action, token);
    },
    onSuccess: (_, action) => {
      setAction(null);
      onSaved();
      toast.success(
        action === "cancel" ? "Order cancelled" : action === "email" ? "Email sent" : "Order marked as sent",
      );
    },
    onError: (error) => toast.error(getErrorMessage(error, "Couldn’t update this order")),
  });

  function shareWhatsApp() {
    const phone = (dealer?.whatsapp || dealer?.phone || "").replace(/\D/g, "");
    const lines = po.items.map((item, index) => {
      const cost = pricing ? ` @ ${formatCurrency(item.unitCost, currency)}` : "";
      return `${index + 1}. ${item.name}, ${item.orderedQty} ${item.unit}${cost}`;
    });
    const text = [
      `Purchase order ${po.poNumber}`,
      `From ${user?.businessName || "Shop"}`,
      "",
      ...lines,
      ...(pricing ? ["", `Total ${formatCurrency(po.total, currency)}`] : []),
    ].join("\n");
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
    if (canMarkSent) setAction("whatsapp");
  }

  const cancelling = action === "cancel";
  const emailing = action === "email";
  const description = cancelling
    ? `This will cancel ${po.poNumber}. You won’t be able to receive stock against it.`
    : emailing
      ? `Send ${po.poNumber} to ${dealer?.email}?`
      : `If you shared ${po.poNumber} ${action === "print" ? "as a printout or PDF" : "on WhatsApp"}, mark it as sent.`;

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <OrderButton ref={trigger} variant="outline" disabled={save.isPending}>
            Actions <ChevronDown aria-hidden />
          </OrderButton>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          className="w-52 space-y-1 [&_[role=menuitem]]:min-h-11 [&_[role=menuitem]]:cursor-pointer dark:[&_[role=menuitem]:focus]:text-foreground"
        >
          <DropdownMenuItem
            onSelect={() => {
              window.print();
              if (canMarkSent) setAction("print");
            }}
          >
            <Printer aria-hidden /> Print or save PDF
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={shareWhatsApp}>
            <MessageCircle aria-hidden /> WhatsApp
          </DropdownMenuItem>
          {canUpdate && dealer?.email && (
            <DropdownMenuItem onSelect={() => setAction("email")}>
              <Mail aria-hidden /> Email dealer
            </DropdownMenuItem>
          )}
          {canCancel && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => setAction("cancel")} className="text-red-800 dark:text-red-300">
                <XCircle aria-hidden /> Cancel order
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      <OrderDialog
        open={action !== null}
        returnFocus={trigger}
        title={cancelling ? "Cancel this order?" : emailing ? "Email dealer" : "Mark as sent?"}
        description={description}
        onClose={() => setAction(null)}
      >
        <div className="flex flex-wrap justify-end gap-2">
          <OrderButton variant="outline" onClick={() => setAction(null)}>
            {cancelling ? "Keep order" : emailing ? "Cancel" : "Keep draft"}
          </OrderButton>
          <OrderButton
            variant={cancelling ? "destructive" : "default"}
            disabled={save.isPending}
            onClick={() => action && save.mutate(action)}
          >
            {save.isPending ? "Working…" : cancelling ? "Cancel order" : emailing ? "Send email" : "Mark as sent"}
          </OrderButton>
        </div>
      </OrderDialog>
    </>
  );
}
