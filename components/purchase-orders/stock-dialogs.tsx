"use client";

import * as React from "react";
import { useMutation } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { getErrorMessage } from "@/lib/error";
import { formatCurrency } from "@/lib/format";
import type { PurchaseOrder } from "@/lib/types";
import { purchaseOrderService } from "@/services/purchase-order.service";
import { lineAmounts, roundMoney } from "./order-lines";
import { Field, OrderButton, OrderDialog, OrderInput, OrderSelect } from "./order-ui";

type Props = {
  po: PurchaseOrder;
  token: string;
  currency: string;
  onClose: () => void;
  onSaved: () => void;
};

function PaymentMethod() {
  return (
    <Field label="Payment method">
      <OrderSelect name="paymentMethod" aria-label="Payment method" defaultValue="cash">
        <option value="cash">Cash</option>
        <option value="upi">UPI</option>
        <option value="bank_transfer">Bank transfer</option>
        <option value="cheque">Cheque</option>
      </OrderSelect>
    </Field>
  );
}

function Actions({
  form,
  label,
  pending,
  onClose,
}: {
  form: string;
  label: string;
  pending: boolean;
  onClose: () => void;
}) {
  return (
    <div className="flex justify-end gap-2">
      <OrderButton variant="outline" onClick={onClose} disabled={pending}>
        Cancel
      </OrderButton>
      <OrderButton type="submit" form={form} disabled={pending}>
        {pending ? "Saving…" : label}
      </OrderButton>
    </div>
  );
}

export function PaymentDialog({ po, token, currency, onClose, onSaved }: Props) {
  const pay = useMutation({
    mutationFn: (form: FormData) =>
      purchaseOrderService.recordPayment(
        po._id,
        {
          amount: Number(form.get("amount")),
          paymentMethod: form.get("paymentMethod"),
          referenceNumber: form.get("reference") || undefined,
          note: form.get("note") || undefined,
        },
        token,
      ),
    onSuccess: () => {
      toast.success("Payment recorded");
      onSaved();
    },
    onError: (error) => toast.error(getErrorMessage(error, "Couldn’t record the payment")),
  });

  return (
    <OrderDialog
      open
      title="Record payment"
      description={`${po.poNumber} · ${formatCurrency(po.amountDue, currency)} due`}
      onClose={onClose}
      footer={<Actions form="record-payment" label="Record payment" pending={pay.isPending} onClose={onClose} />}
    >
      <form
        id="record-payment"
        className="space-y-3"
        onSubmit={(event) => {
          event.preventDefault();
          pay.mutate(new FormData(event.currentTarget));
        }}
      >
        <Field label="Amount">
          <OrderInput
            name="amount"
            type="number"
            required
            min="0.01"
            max={po.amountDue}
            step="0.01"
            defaultValue={po.amountDue}
          />
        </Field>
        <PaymentMethod />
        <Field label="Reference or UTR (optional)">
          <OrderInput name="reference" />
        </Field>
        <Field label="Note (optional)">
          <OrderInput name="note" />
        </Field>
      </form>
    </OrderDialog>
  );
}

export function ReceiveDialog({ po, token, currency, pricing, onClose, onSaved }: Props & { pricing: boolean }) {
  const [rows, setRows] = React.useState(() =>
    po.items
      .filter((item) => item.orderedQty > (item.receivedQty || 0))
      .map((item) => {
        const remaining = item.orderedQty - (item.receivedQty || 0);
        return { ...item, remaining, qty: String(remaining), cost: String(item.unitCost), updateCost: false };
      }),
  );
  const [paidNow, setPaidNow] = React.useState("");
  const receiving = rows.filter((row) => Number(row.qty) > 0);
  const value = receiving.reduce(
    (sum, row) => roundMoney(sum + lineAmounts(Number(row.qty), Number(row.cost), row.taxRate || 0).total),
    0,
  );
  const payable = roundMoney((po.amountDue || 0) + value);
  const receive = useMutation({
    mutationFn: (form: FormData) =>
      purchaseOrderService.receiveStock(
        po._id,
        {
          dealerInvoiceNumber: form.get("invoice") || undefined,
          note: form.get("note") || undefined,
          paidNow: Number(paidNow),
          paymentMethod: form.get("paymentMethod") || "cash",
          items: receiving.map((row) => ({
            productId: row.productId,
            qtyReceived: Number(row.qty),
            unitCost: Number(row.cost),
            updateProductCost: row.updateCost,
          })),
        },
        token,
      ),
    onSuccess: () => {
      toast.success("Stock received and inventory updated");
      onSaved();
    },
    onError: (error) => toast.error(getErrorMessage(error, "Couldn’t receive stock")),
  });

  function edit(index: number, patch: Partial<Pick<(typeof rows)[number], "qty" | "cost" | "updateCost">>) {
    setRows(rows.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  }

  return (
    <OrderDialog
      open
      size="xl"
      title="Receive stock"
      description={`${po.poNumber} · Set the quantity to 0 for products that didn’t arrive.`}
      onClose={onClose}
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-semibold tabular-nums" aria-live="polite">
            {receiving.length} of {rows.length} products
            {pricing && ` · ${formatCurrency(value, currency)}`}
          </p>
          <Actions form="receive-stock" label="Add to stock" pending={receive.isPending} onClose={onClose} />
        </div>
      }
    >
      <form
        id="receive-stock"
        onSubmit={(event) => {
          event.preventDefault();
          if (!receiving.length) return toast.error("Enter a quantity for at least one product.");
          receive.mutate(new FormData(event.currentTarget));
        }}
      >
        {rows.length > 1 && (
          <div className="flex justify-end gap-2">
            <OrderButton variant="ghost" onClick={() => setRows(rows.map((row) => ({ ...row, qty: "0" })))}>
              Clear quantities
            </OrderButton>
            <OrderButton
              variant="outline"
              onClick={() => setRows(rows.map((row) => ({ ...row, qty: String(row.remaining) })))}
            >
              Fill remaining
            </OrderButton>
          </div>
        )}
        <div className="divide-y border-b">
          {rows.map((row, index) => (
            <fieldset className="min-w-0 py-3" key={row.productId}>
              <legend className="sr-only">{row.name}</legend>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-x-2">
                <span className="font-semibold">{row.name}</span>
                <span className="text-muted-foreground">
                  {row.remaining} {row.unit} remaining
                </span>
              </div>
              <div className={pricing ? "grid grid-cols-2 gap-3" : ""}>
                <Field label={`Receive (${row.unit})`}>
                  <OrderInput
                    type="number"
                    min={Number(row.qty) > 0 ? 1 : 0}
                    step="any"
                    max={row.remaining}
                    value={row.qty}
                    onChange={(event) => edit(index, { qty: event.target.value })}
                  />
                </Field>
                {pricing && (
                  <Field label="Unit cost">
                    <OrderInput
                      type="number"
                      min="0"
                      step="0.01"
                      required={Number(row.qty) > 0}
                      value={row.cost}
                      onChange={(event) => edit(index, { cost: event.target.value })}
                    />
                  </Field>
                )}
              </div>
              {pricing && (
                <label className="flex min-h-11 cursor-pointer items-center gap-2 hover:underline">
                  <input
                    type="checkbox"
                    className="size-4 cursor-pointer accent-primary"
                    checked={row.updateCost}
                    onChange={(event) => edit(index, { updateCost: event.target.checked })}
                  />
                  Update product cost
                </label>
              )}
            </fieldset>
          ))}
        </div>
        <div className="grid gap-3 pt-4 sm:grid-cols-2">
          <Field label="Dealer invoice or challan no.">
            <OrderInput name="invoice" />
          </Field>
          <Field label="Note (optional)">
            <OrderInput name="note" />
          </Field>
          {pricing && (
            <>
              <Field label="Pay now (optional)">
                <OrderInput
                  type="number"
                  min="0"
                  max={payable}
                  step="0.01"
                  placeholder="0"
                  value={paidNow}
                  onChange={(event) => setPaidNow(event.target.value)}
                />
              </Field>
              {Number(paidNow) > 0 && <PaymentMethod />}
            </>
          )}
        </div>
      </form>
    </OrderDialog>
  );
}
