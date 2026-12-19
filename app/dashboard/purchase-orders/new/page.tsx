"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronDown, Plus } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "@/components/auth/auth-provider";
import { DealerDialog } from "@/components/purchase-orders/dealer-dialog";
import { LineEditor } from "@/components/purchase-orders/line-editor";
import {
  lineAmounts,
  newLine,
  roundMoney,
  toOrderItem,
  type OrderLine,
  type Suggestion,
} from "@/components/purchase-orders/order-lines";
import {
  BackToOrders,
  Field,
  OrderButton,
  OrderInput,
  OrderMessage,
  OrderSelect,
} from "@/components/purchase-orders/order-ui";
import { ProductPicker } from "@/components/purchase-orders/product-picker";
import { useFeature } from "@/hooks/useFeature";
import { getErrorMessage } from "@/lib/error";
import { formatCurrency } from "@/lib/format";
import { APP_ROUTES } from "@/lib/routes";
import type { Dealer, Product } from "@/lib/types";
import { dealerService } from "@/services/dealer.service";
import { outletService } from "@/services/outlet.service";
import { productService } from "@/services/product.service";
import { purchaseOrderService } from "@/services/purchase-order.service";

export default function NewPurchaseOrderPage() {
  const router = useRouter();
  const params = useSearchParams();
  const qc = useQueryClient();
  const { user, token, outletId: activeOutletId, hasPermission } = useAuth();
  const currency = user?.currency || "INR";
  const enabled = useFeature("purchase_orders");
  const pricing = useFeature("po_pricing");
  const canCreate = hasPermission("purchase_orders", "create");
  const canCreateDealer = hasPermission("dealers", "create");
  const canRead = hasPermission("purchase_orders", "read");
  const ready = Boolean(token && enabled && canCreate);

  const [chosenOutlet, setChosenOutlet] = React.useState("");
  const [dealerId, setDealerId] = React.useState(params.get("dealerId") || "");
  const [newDealer, setNewDealer] = React.useState<Dealer>();
  const [dealerOpen, setDealerOpen] = React.useState(false);
  const [picker, setPicker] = React.useState<"add" | number | null>(null);
  const [items, setItems] = React.useState<OrderLine[]>([]);
  const [shipping, setShipping] = React.useState("");
  const [discount, setDiscount] = React.useState("");

  const outlets = useQuery({
    queryKey: ["outlets-list"],
    queryFn: () => outletService.getOutlets(token),
    enabled: ready,
  });
  const dealers = useQuery<{ dealers: Dealer[] }>({
    queryKey: ["dealers-select"],
    queryFn: () => dealerService.getDealers(token, { limit: 200 }),
    enabled: ready,
  });

  const outletOptions = outlets.data?.data.outlets ?? user?.outlets ?? [];
  const outletId = chosenOutlet || activeOutletId || outletOptions[0]?._id || "";
  const dealerOptions = dealers.data?.dealers ?? [];
  const initialDealerId = params.get("dealerId");
  const linkedDealer = useQuery({
    queryKey: ["dealer", initialDealerId],
    queryFn: () => dealerService.getDealer(initialDealerId!, token),
    enabled: Boolean(
      ready && initialDealerId && dealers.data && !dealerOptions.some((d) => d._id === initialDealerId),
    ),
  });
  const allDealers = new Map(dealerOptions.map((dealer) => [dealer._id, dealer]));
  if (linkedDealer.data) allDealers.set(linkedDealer.data.dealer._id, linkedDealer.data.dealer);
  if (newDealer) allDealers.set(newDealer._id, newDealer);

  const [addingStock, setAddingStock] = React.useState(false);
  const loadLowStock = React.useCallback(async () => {
    setAddingStock(true);
    try {
      const result = await purchaseOrderService.getReorderSuggestions(token, { outletId });
      const suggestions: Suggestion[] = result.suggestions;
      if (!suggestions.length) return toast("No low-stock products at this outlet.");
      const existing = new Set(items.map((item) => item.productId));
      const missing = suggestions.filter((item) => !existing.has(item.productId));
      if (!missing.length) return toast("All low-stock products are already in this order.");
      // Suggestions contain base units only. Keep pack sizes available for the matching products.
      const catalog = await qc
        .fetchQuery({
          queryKey: ["products", "po-suggestions", outletId],
          queryFn: () => productService.getProductsWithOffset(token!, { outletId, limit: 200 }),
        })
        .catch(() => undefined);
      const products = new Map(catalog?.data.map((p) => [p._id, p]));
      const additions = missing.map((row) => newLine(row, products.get(row.productId)));
      setItems((current) => {
        const ids = new Set(current.map((item) => item.productId));
        return [...current, ...additions.filter((line) => !ids.has(line.productId))];
      });
      toast.success(`Added ${additions.length} low-stock ${additions.length === 1 ? "product" : "products"}`);
    } catch (error) {
      toast.error(getErrorMessage(error, "Couldn’t load low-stock products"));
    } finally {
      setAddingStock(false);
    }
  }, [items, outletId, qc, token]);
  const autoLoaded = React.useRef(false);
  React.useEffect(() => {
    if (ready && canRead && outletId && params.get("lowStock") === "1" && !autoLoaded.current) {
      autoLoaded.current = true;
      loadLowStock();
    }
  }, [ready, canRead, outletId, params, loadLowStock]);

  const create = useMutation({
    mutationFn: ({ form, status }: { form: FormData; status: "draft" | "sent" }) =>
      purchaseOrderService.createPurchaseOrder(
        {
          outletId,
          dealerId,
          status,
          expectedDeliveryDate: form.get("delivery") || undefined,
          notes: form.get("notes") || undefined,
          shippingCharge: Number(shipping),
          discount: Number(discount),
          items: items.map(toOrderItem),
        },
        token,
      ),
    onSuccess: ({ purchaseOrder }) => {
      qc.invalidateQueries({ queryKey: ["purchase-orders"] });
      qc.invalidateQueries({ queryKey: ["dealer-pos", dealerId] });
      toast.success("Purchase order created");
      router.push(canRead ? APP_ROUTES.purchaseOrderDetail(purchaseOrder._id) : APP_ROUTES.PURCHASE_ORDERS);
    },
    onError: (error) => toast.error(getErrorMessage(error, "Couldn’t create the purchase order")),
  });

  if (!enabled) return <OrderMessage>Your plan doesn’t include purchase orders.</OrderMessage>;
  if (!canCreate) return <OrderMessage>You don’t have permission to create purchase orders.</OrderMessage>;

  function chooseProduct(product: Product) {
    if (typeof picker === "number") {
      setItems(
        items.map((item, index) =>
          index === picker ? { ...newLine(product), orderedQty: item.orderedQty } : item,
        ),
      );
      setPicker(null);
      return;
    }
    const current = items.find((item) => item.productId === product._id);
    setItems(
      current
        ? items.map((item) =>
            item === current ? { ...item, orderedQty: String(Number(item.orderedQty) + 1) } : item,
          )
        : [...items, newLine(product)],
    );
  }

  const totals = items.reduce(
    (sums, item) => {
      const line = lineAmounts(Number(item.orderedQty), Number(item.unitCost), Number(item.taxRate));
      return { subtotal: roundMoney(sums.subtotal + line.base), tax: roundMoney(sums.tax + line.tax) };
    },
    { subtotal: 0, tax: 0 },
  );
  const total = roundMoney(Math.max(0, totals.subtotal + totals.tax + Number(shipping) - Number(discount)));
  const saving = create.isPending || create.isSuccess;

  return (
    <div className="@container mx-auto max-w-6xl [overflow-wrap:anywhere]">
      <BackToOrders />
      <h1 className="mb-5 text-xl font-bold tracking-tight @md:text-2xl">New purchase order</h1>
      <form
        className="divide-y rounded-xl border bg-card"
        onSubmit={(event) => {
          event.preventDefault();
          if (saving || addingStock) return;
          if (!outletId) return toast.error("Select an outlet");
          if (!allDealers.has(dealerId)) return toast.error("Select a dealer");
          if (!items.length) return toast.error("Add at least one product");
          const submitter = (event.nativeEvent as SubmitEvent).submitter;
          const status = submitter?.getAttribute("value") === "sent" ? "sent" : "draft";
          create.mutate({ form: new FormData(event.currentTarget), status });
        }}
      >
        <section className="grid items-end gap-3 p-4 @md:grid-cols-2 @3xl:grid-cols-[1.3fr_1fr_1fr] @md:p-5">
          <div className="min-w-0 @md:col-span-2 @3xl:col-span-1">
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label htmlFor="dealer" className="text-sm font-medium">
                Dealer
              </label>
              {canCreateDealer && (
                <OrderButton
                  variant="link"
                  className="-mt-4 -mb-1.5 px-1 dark:text-blue-300"
                  onClick={() => setDealerOpen(true)}
                >
                  <Plus aria-hidden /> New dealer
                </OrderButton>
              )}
            </div>
            <OrderSelect id="dealer" aria-label="Dealer" required value={dealerId} onChange={(e) => setDealerId(e.target.value)}>
              <option value="">{dealers.isLoading ? "Loading dealers…" : "Select a dealer"}</option>
              {Array.from(allDealers.values()).map((dealer) => (
                <option key={dealer._id} value={dealer._id}>
                  {dealer.name}
                </option>
              ))}
            </OrderSelect>
          </div>
          <Field label="Outlet">
            <OrderSelect
              aria-label="Outlet"
              required
              value={outletId}
              disabled={addingStock}
              onChange={(e) => setChosenOutlet(e.target.value)}
            >
              {!outletOptions.length && (
                <option value="">{outlets.isLoading ? "Loading outlets…" : "Select an outlet"}</option>
              )}
              {outletOptions.map((outlet) => (
                <option key={outlet._id} value={outlet._id}>
                  {outlet.name}
                </option>
              ))}
            </OrderSelect>
          </Field>
          <Field label="Expected delivery (optional)">
            <OrderInput name="delivery" type="date" className="dark:scheme-dark" />
          </Field>
          {dealers.isError && <OrderMessage retry={dealers.refetch}>Couldn’t load dealers.</OrderMessage>}
          {outlets.isError && <OrderMessage retry={outlets.refetch}>Couldn’t load outlets.</OrderMessage>}
          {dealers.data && !allDealers.size && (
            <OrderMessage>
              {canCreateDealer ? "Add your first dealer to start an order." : "Ask your manager to add a dealer."}
            </OrderMessage>
          )}
          {outlets.data && !outletOptions.length && <OrderMessage>Add an outlet to start an order.</OrderMessage>}
        </section>

        <section className="p-4 @md:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold">
              Products {items.length > 0 && <span className="text-muted-foreground">({items.length})</span>}
            </h2>
            <div className="flex flex-wrap gap-2">
              <OrderButton
                className="px-2"
                variant="outline"
                disabled={addingStock}
                onClick={() => setPicker("add")}
              >
                <Plus aria-hidden /> Add products
              </OrderButton>
              {canRead && (
                <OrderButton
                  className="px-2"
                  variant="ghost"
                  disabled={!outletId || addingStock}
                  onClick={loadLowStock}
                >
                  {addingStock ? "Checking stock…" : "Add low stock"}
                </OrderButton>
              )}
            </div>
          </div>
          {!items.length ? (
            <p className="py-5 text-center text-sm text-muted-foreground">
              Search by name, SKU or barcode to add products.
            </p>
          ) : (
            <div className="mt-3 divide-y border-t">
              {items.map((line, index) => (
                <LineEditor
                  key={line.productId}
                  line={line}
                  currency={currency}
                  pricing={pricing}
                  onChange={(patch) =>
                    setItems(items.map((item) => (item === line ? { ...item, ...patch } : item)))
                  }
                  onReplace={() => setPicker(index)}
                  onRemove={() => setItems(items.filter((item) => item !== line))}
                />
              ))}
            </div>
          )}
        </section>

        <details className="group px-4 @md:px-5">
          <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-2 text-sm font-medium hover:underline focus-visible:outline-ring">
            {pricing ? "Notes, shipping and discount" : "Delivery notes"}
            <ChevronDown aria-hidden className="size-4 shrink-0 group-open:rotate-180" />
          </summary>
          <div className="grid gap-3 pb-5 @md:grid-cols-2 @2xl:grid-cols-4">
            <Field className="col-span-full @2xl:col-span-2" label="Notes">
              <OrderInput name="notes" placeholder="Delivery instructions" />
            </Field>
            {pricing && (
              <>
                <Field label="Shipping charge">
                  <OrderInput
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="0"
                    value={shipping}
                    onChange={(e) => setShipping(e.target.value)}
                  />
                </Field>
                <Field label="Discount">
                  <OrderInput
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="0"
                    value={discount}
                    onChange={(e) => setDiscount(e.target.value)}
                  />
                </Field>
              </>
            )}
          </div>
        </details>

        <div className="flex flex-wrap items-center justify-between gap-4 p-4 @md:p-5">
          <div className="space-y-1 text-sm tabular-nums" aria-live="polite">
            {pricing ? (
              <>
                <p className="text-muted-foreground">
                  Subtotal {formatCurrency(totals.subtotal, currency)} · Tax {formatCurrency(totals.tax, currency)}
                  {Number(shipping) > 0 && ` · Shipping ${formatCurrency(Number(shipping), currency)}`}
                  {Number(discount) > 0 && ` · Discount ${formatCurrency(Number(discount), currency)}`}
                </p>
                <p className="text-lg font-bold">Total {formatCurrency(total, currency)}</p>
              </>
            ) : (
              <p>
                {items.length} products · Total quantity{" "}
                {items.reduce((sum, line) => sum + Number(line.orderedQty), 0)}
              </p>
            )}
          </div>
          <div className="w-full @2xl:w-auto">
            <div className="flex flex-wrap gap-2 @2xl:justify-end">
              <OrderButton
                type="submit"
                value="draft"
                variant="outline"
                disabled={saving || addingStock}
                className="grow @2xl:grow-0"
              >
                {saving && create.variables?.status === "draft" ? "Saving…" : "Save draft"}
              </OrderButton>
              <OrderButton type="submit" value="sent" disabled={saving || addingStock} className="grow @2xl:grow-0">
                {saving && create.variables?.status === "sent" ? "Creating…" : "Create and mark sent"}
              </OrderButton>
            </div>
            <p className="mt-2 text-xs text-muted-foreground @2xl:text-right">
              Marking an order sent won’t email the dealer.
            </p>
          </div>
        </div>
      </form>
      {picker !== null && token && (
        <ProductPicker
          token={token}
          items={items}
          replacing={typeof picker === "number"}
          onChoose={chooseProduct}
          onClose={() => setPicker(null)}
        />
      )}
      {dealerOpen && token && (
        <DealerDialog
          token={token}
          outletId={outletId}
          onClose={() => setDealerOpen(false)}
          onCreated={(dealer) => {
            setNewDealer(dealer);
            setDealerId(dealer._id);
            setDealerOpen(false);
          }}
        />
      )}
    </div>
  );
}
