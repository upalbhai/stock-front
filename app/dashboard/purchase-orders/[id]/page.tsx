"use client";

import * as React from "react";
import { useParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronDown, PackageCheck } from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { OrderActions } from "@/components/purchase-orders/order-actions";
import { BackToOrders, OrderButton, OrderMessage, OrderStatus } from "@/components/purchase-orders/order-ui";
import { PaymentDialog, ReceiveDialog } from "@/components/purchase-orders/stock-dialogs";
import { PurchaseOrderPrint } from "@/components/purchase-orders/purchase-order-print";
import { useFeature } from "@/hooks/useFeature";
import { formatCurrency, formatDate, formatDateTime } from "@/lib/format";
import type { PurchaseOrder } from "@/lib/types";
import { cn } from "@/lib/utils";
import { purchaseOrderService } from "@/services/purchase-order.service";

type OrderProps = {
  po: PurchaseOrder;
  pricing: boolean;
  currency: string;
};

function Products({ po, pricing, currency }: OrderProps) {
  const columns = pricing
    ? "@xl/items:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)]"
    : "@xl/items:grid-cols-2";
  return (
    <section className="@container/items min-w-0 rounded-xl border bg-card">
      <h2 className="px-4 py-4 font-semibold">
        Products <span className="text-muted-foreground">({po.items.length})</span>
      </h2>
      <div
        aria-hidden
        className={cn("hidden gap-3 bg-muted px-4 py-2 text-right text-xs font-medium @xl/items:grid", columns)}
      >
        <span className="text-left">Product</span>
        <span>Received / ordered</span>
        {pricing && (
          <>
            <span>Unit cost</span>
            <span>Line total</span>
          </>
        )}
      </div>
      <ul className="divide-y border-t">
        {po.items.map((item, index) => (
          <li
            key={`${item.productId}-${index}`}
            className={cn(
              "grid items-center gap-x-3 gap-y-1 px-4 py-3 text-sm tabular-nums @xl/items:text-right",
              pricing ? "grid-cols-[minmax(0,1fr)_minmax(0,auto)]" : "grid-cols-1",
              columns,
            )}
          >
            <div className="text-left font-medium">
              {item.name}
              {item.sku && <span className="block text-xs font-normal text-muted-foreground">{item.sku}</span>}
            </div>
            <span className="col-start-1 row-start-2 text-xs @xl/items:col-auto @xl/items:row-auto @xl/items:text-sm">
              <span className="text-muted-foreground @xl/items:sr-only">Received </span>
              {item.receivedQty || 0} of {item.orderedQty} {item.unit}
            </span>
            {pricing && (
              <>
                <span className="col-start-2 row-start-2 text-right text-xs text-muted-foreground @xl/items:col-auto @xl/items:row-auto @xl/items:text-sm">
                  {formatCurrency(item.unitCost, currency)}
                  <span className="@xl/items:sr-only"> / {item.unit}</span>
                </span>
                <span className="col-start-2 row-start-1 text-right font-semibold @xl/items:col-auto @xl/items:row-auto">
                  {formatCurrency(item.lineTotal, currency)}
                </span>
              </>
            )}
          </li>
        ))}
      </ul>
      {po.notes && (
        <div className="border-t p-4 text-sm">
          <h3 className="mb-1 font-medium">Notes</h3>
          <p className="whitespace-pre-wrap text-muted-foreground">{po.notes}</p>
        </div>
      )}
    </section>
  );
}

function DeliveryHistory({ po, pricing, currency }: OrderProps) {
  if (!po.receipts?.length) return null;
  return (
    <section className="rounded-xl border bg-card">
      <h2 className="p-4 font-semibold">
        Delivery history <span className="text-muted-foreground">({po.receipts.length})</span>
      </h2>
      {po.receipts.map((receipt, index) => (
        <details key={index} className="group border-t px-4 text-sm">
          <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-2 py-2 font-medium hover:underline focus-visible:outline-ring">
            <span>
              Delivery {index + 1}
              <span className="block text-xs font-normal text-muted-foreground">
                {formatDateTime(receipt.receivedAt)}
              </span>
            </span>
            {pricing && (
              <span className="ml-auto tabular-nums">{formatCurrency(receipt.totalAmount, currency)}</span>
            )}
            <ChevronDown aria-hidden className="size-4 shrink-0 group-open:rotate-180" />
          </summary>
          <div className="space-y-1 pb-4">
            {receipt.dealerInvoiceNumber && <p>Dealer invoice #{receipt.dealerInvoiceNumber}</p>}
            {receipt.items.map((item, i) => (
              <div key={i} className="flex justify-between gap-2">
                <span>{item.name}</span>
                <span>
                  {item.qtyReceived} {item.unit}
                </span>
              </div>
            ))}
            {receipt.note && <p className="text-muted-foreground">{receipt.note}</p>}
          </div>
        </details>
      ))}
    </section>
  );
}

function PaymentSummary({ po, currency, onPay }: Omit<OrderProps, "pricing"> & { onPay?: () => void }) {
  const money = (amount: number) => formatCurrency(amount, currency);
  const hasCosts = po.shippingCharge > 0 || po.discount > 0 || po.taxTotal > 0;
  return (
    <section className="min-w-0 rounded-xl border bg-card p-4 text-sm tabular-nums">
      <h2 className="flex flex-wrap items-center justify-between gap-1 text-base font-semibold">
        Order total <span>{money(po.total)}</span>
      </h2>
      {hasCosts && (
        <details className="group">
          <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1 font-medium text-muted-foreground hover:underline focus-visible:outline-ring">
            Cost breakdown <ChevronDown aria-hidden className="size-4 group-open:rotate-180" />
          </summary>
          <div className="space-y-1 pb-3">
            <p className="flex justify-between gap-2">
              Subtotal <span>{money(po.subtotal)}</span>
            </p>
            {po.taxTotal > 0 && (
              <p className="flex justify-between gap-2">
                Tax <span>{money(po.taxTotal)}</span>
              </p>
            )}
            {po.shippingCharge > 0 && (
              <p className="flex justify-between gap-2">
                Shipping <span>{money(po.shippingCharge)}</span>
              </p>
            )}
            {po.discount > 0 && (
              <p className="flex justify-between gap-2">
                Discount <span>-{money(po.discount)}</span>
              </p>
            )}
          </div>
        </details>
      )}
      {(po.status === "partially_received" || po.status === "received") && (
        <div className={cn("space-y-2 border-t pt-3", !hasCosts && "mt-3")}>
          <p className="flex justify-between gap-2">
            Received value <span>{money(po.receivedTotal || 0)}</span>
          </p>
          <p className="flex justify-between gap-2">
            {po.paymentStatus === "paid"
              ? "Paid in full"
              : po.paymentStatus === "partial"
                ? "Partially paid"
                : "Paid"}
            <span>{money(po.amountPaid || 0)}</span>
          </p>
          <p className="flex justify-between gap-2 text-base font-semibold">
            Balance due
            <span>{money(po.amountDue || 0)}</span>
          </p>
          {onPay && (
            <OrderButton variant="outline" className="mt-2 w-full" onClick={onPay}>
              Record payment
            </OrderButton>
          )}
        </div>
      )}
    </section>
  );
}

export default function PurchaseOrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const qc = useQueryClient();
  const { user, token, hasPermission } = useAuth();
  const currency = user?.currency || "INR";
  const enabled = useFeature("purchase_orders");
  const pricing = useFeature("po_pricing");
  const canRead = hasPermission("purchase_orders", "read");
  const [dialog, setDialog] = React.useState<"receive" | "pay" | null>(null);
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["purchase-order", id],
    queryFn: () => purchaseOrderService.getPurchaseOrder(id, token),
    enabled: Boolean(token && id && enabled && canRead),
  });

  if (!enabled) return <OrderMessage>Your plan doesn’t include purchase orders.</OrderMessage>;
  if (!canRead) return <OrderMessage>You don’t have permission to view purchase orders.</OrderMessage>;
  if (isLoading) return <OrderMessage>Loading purchase order…</OrderMessage>;
  const po = data?.purchaseOrder;
  if (isError || !po || !token) {
    return (
      <>
        <BackToOrders />
        <OrderMessage retry={refetch}>
          {isError ? "Couldn’t load this purchase order." : "Purchase order not found."}
        </OrderMessage>
      </>
    );
  }

  const dealer = typeof po.dealerId === "object" ? po.dealerId : null;
  const outlet = typeof po.outletId === "object" ? po.outletId : null;
  const canReceive =
    hasPermission("purchase_orders", "receive") &&
    ["draft", "sent", "partially_received"].includes(po.status) &&
    po.items.some((item) => item.orderedQty > (item.receivedQty || 0));
  const canPay = pricing && hasPermission("dealers", "collect") && po.amountDue > 0;
  const refreshOrder = () => {
    qc.invalidateQueries({ queryKey: ["purchase-order", id] });
    qc.invalidateQueries({ queryKey: ["purchase-orders"] });
    qc.invalidateQueries({ queryKey: ["dealer-pos", dealer?._id] });
  };
  const onSaved = () => {
    refreshOrder();
    qc.invalidateQueries({ queryKey: ["dealers"] });
    qc.invalidateQueries({ queryKey: ["dealer", dealer?._id] });
    qc.invalidateQueries({ queryKey: ["dealer-ledger", dealer?._id] });
    if (dialog === "receive") {
      qc.invalidateQueries({ queryKey: ["products"] });
      qc.invalidateQueries({ queryKey: ["stock-summary"] });
      qc.invalidateQueries({ queryKey: ["stock-history"] });
    }
    setDialog(null);
  };

  const order = { po, currency, pricing };
  return (
    <div className="@container mx-auto max-w-6xl [overflow-wrap:anywhere]">
      <BackToOrders />
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight @md:text-2xl">{po.poNumber}</h1>
            <OrderStatus status={po.status} />
          </div>
          <p className="mt-1.5 text-sm font-medium">
            {dealer?.name || "Dealer unavailable"}
            {outlet?.name && ` · ${outlet.name}`}
          </p>
          <div className="mt-1 flex flex-wrap gap-x-3 text-xs text-muted-foreground">
            <span>Created {formatDateTime(po.createdAt)}</span>
            {po.expectedDeliveryDate && <span>Expected {formatDate(po.expectedDeliveryDate)}</span>}
          </div>
        </div>
        {po.status !== "cancelled" && (
          <div className="flex w-full flex-wrap gap-2 @xl:w-auto">
            {canReceive && (
              <OrderButton className="grow" onClick={() => setDialog("receive")}>
                <PackageCheck aria-hidden /> Receive stock
              </OrderButton>
            )}
            <OrderActions po={po} pricing={pricing} onSaved={refreshOrder} />
          </div>
        )}
      </div>
      <div className={cn("grid items-start gap-4", pricing && "@4xl:grid-cols-[minmax(0,1fr)_17rem]")}>
        {pricing && (
          <div className="@4xl:col-start-2 @4xl:row-start-1">
            <PaymentSummary po={po} currency={currency} onPay={canPay ? () => setDialog("pay") : undefined} />
          </div>
        )}
        <div className="min-w-0 space-y-4">
          <Products {...order} />
          <DeliveryHistory {...order} />
        </div>
      </div>
      {dialog === "receive" && canReceive && (
        <ReceiveDialog {...order} token={token} onClose={() => setDialog(null)} onSaved={onSaved} />
      )}
      {dialog === "pay" && canPay && (
        <PaymentDialog
          po={po}
          token={token}
          currency={currency}
          onClose={() => setDialog(null)}
          onSaved={onSaved}
        />
      )}
      {po.status !== "cancelled" && (
        <PurchaseOrderPrint po={po} currency={currency} showPricing={pricing} businessName={user?.businessName} />
      )}
    </div>
  );
}
