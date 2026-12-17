"use client";

import * as React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ChevronRight, Plus, RefreshCw } from "lucide-react";
import { parseAsInteger, parseAsString, useQueryStates } from "nuqs";
import { useAuth } from "@/components/auth/auth-provider";
import {
  OrderButton,
  OrderMessage,
  OrderPages,
  OrderSearch,
  OrderSelect,
  OrderStatus,
  statusLabels,
  useDebouncedSearch,
} from "@/components/purchase-orders/order-ui";
import { useFeature } from "@/hooks/useFeature";
import { formatCurrency, formatDate } from "@/lib/format";
import { APP_ROUTES } from "@/lib/routes";
import type { PurchaseOrder } from "@/lib/types";
import { cn } from "@/lib/utils";
import { purchaseOrderService } from "@/services/purchase-order.service";

type OrderList = {
  purchaseOrders: PurchaseOrder[];
  pages: number;
  summary: { totalOrders: number; openOrders: number; receivedOrders: number; totalDue: number };
};

export default function PurchaseOrdersPage() {
  const { user, token, outletId, hasPermission } = useAuth();
  const currency = user?.currency || "INR";
  const enabled = useFeature("purchase_orders");
  const pricing = useFeature("po_pricing");
  const canRead = hasPermission("purchase_orders", "read");
  const canCreate = hasPermission("purchase_orders", "create");

  const [query, setQuery] = useQueryStates({
    page: parseAsInteger.withDefault(1),
    limit: parseAsInteger.withDefault(15),
    search: parseAsString.withDefault(""),
    status: parseAsString.withDefault("all"),
  });
  const { page, limit, status } = query;
  const search = useDebouncedSearch(query.search);
  const { data, isLoading, isFetching, isError, refetch } = useQuery<OrderList>({
    queryKey: ["purchase-orders", outletId, page, limit, search, status],
    queryFn: () =>
      purchaseOrderService.getPurchaseOrders(token, {
        page,
        limit,
        search,
        status: status === "all" ? undefined : status,
        outletId,
      }),
    enabled: Boolean(token && enabled && canRead),
    placeholderData: (previous, previousQuery) => (previousQuery?.queryKey[1] === outletId ? previous : undefined),
  });

  const filtered = Boolean(search || status !== "all");
  const summary = data?.summary;
  const results = React.useRef<HTMLDivElement>(null);
  const columns = pricing
    ? "@2xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_9rem_minmax(0,1fr)_1rem]"
    : "@2xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_9rem_1rem]";

  if (!enabled) return <OrderMessage>Your plan doesn’t include purchase orders.</OrderMessage>;
  if (!canRead) return <OrderMessage>You don’t have permission to view purchase orders.</OrderMessage>;

  return (
    <div className="@container mx-auto max-w-7xl space-y-5 [overflow-wrap:anywhere]">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-xl font-bold tracking-tight @md:text-2xl">Purchase orders</h1>
          {canCreate && (
            <OrderButton asChild>
              <Link href={APP_ROUTES.PURCHASE_ORDER_NEW}>
                <Plus aria-hidden /> New order
              </Link>
            </OrderButton>
          )}
        </div>
        <div className="mt-1 flex min-h-5 flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground tabular-nums">
          {summary && (
            <>
              <span>
                <strong className="text-foreground">{summary.totalOrders}</strong> total
              </span>
              <span>
                <strong className="text-foreground">{summary.openOrders}</strong> open
              </span>
              <span>
                <strong className="text-foreground">{summary.receivedOrders}</strong> received
              </span>
              {pricing && (
                <span>
                  <strong className="text-foreground">{formatCurrency(summary.totalDue, currency)}</strong> due
                </span>
              )}
            </>
          )}
        </div>
      </div>

      <div ref={results} className="scroll-mt-4 rounded-xl border bg-card">
        <div className="flex flex-wrap items-center gap-2 p-3 @xl:p-4">
          <div className="basis-full @md:min-w-0 @md:flex-1">
            <OrderSearch
              label="Search purchase orders"
              placeholder="Order #, dealer or invoice"
              value={query.search}
              onChange={(search) => setQuery({ search, page: 1 })}
            />
          </div>
          <OrderSelect
            aria-label="Order status"
            className="flex-1 @md:w-48 @md:flex-none"
            value={status}
            onChange={(event) => setQuery({ status: event.target.value, page: 1 })}
          >
            <option value="all">All statuses</option>
            {Object.entries(statusLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </OrderSelect>
          <OrderButton
            variant="outline"
            aria-label="Refresh orders"
            disabled={isFetching}
            onClick={() => refetch()}
          >
            <RefreshCw aria-hidden className={isFetching ? "motion-safe:animate-spin" : ""} />
            <span className="@md:hidden @3xl:inline">Refresh</span>
          </OrderButton>
        </div>

        {isError ? (
          <OrderMessage retry={refetch}>Couldn’t load purchase orders.</OrderMessage>
        ) : isLoading ? (
          <OrderMessage>Loading purchase orders…</OrderMessage>
        ) : !data?.purchaseOrders.length ? (
          <div className="border-t px-4 py-10 text-center">
            <h2 className="font-semibold">
              {page > 1 ? "No orders on this page" : filtered ? "No matching orders" : "No purchase orders yet"}
            </h2>
            {filtered || page > 1 ? (
              <OrderButton
                className="mt-3"
                variant="outline"
                onClick={() => setQuery({ search: "", status: "all", page: 1 })}
              >
                Show all orders
              </OrderButton>
            ) : (
              <p className="mt-1 text-sm text-muted-foreground">
                {canCreate
                  ? "Choose New order to start ordering stock from a dealer."
                  : "Orders for this outlet will appear here."}
              </p>
            )}
          </div>
        ) : (
          <>
            <div
              aria-hidden
              className={cn("hidden items-center gap-4 bg-muted px-4 py-2 text-xs font-medium @2xl:grid", columns)}
            >
              <span>Dealer</span>
              <span>Order</span>
              <span>Status</span>
              {pricing && <span className="text-right">Order total</span>}
            </div>
            <ul className="divide-y border-t">
              {data.purchaseOrders.map((po) => {
                const dealer = typeof po.dealerId === "object" ? po.dealerId : null;
                return (
                  <li key={po._id}>
                    <Link
                      href={APP_ROUTES.purchaseOrderDetail(po._id)}
                      className={cn(
                        "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-1 p-3 text-sm hover:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring active:bg-accent @md:p-4 @2xl:gap-4",
                        columns,
                      )}
                    >
                      <span className="font-semibold">{dealer?.name || "Dealer unavailable"}</span>
                      <span className="col-start-1 row-start-2 text-xs text-muted-foreground @2xl:col-auto @2xl:row-auto">
                        <span className="mr-2 @2xl:block @2xl:text-sm @2xl:font-medium @2xl:text-foreground">
                          {po.poNumber}
                        </span>
                        <span className="inline-block">{formatDate(po.createdAt)}</span>
                      </span>
                      <span className="col-start-2 row-start-1 text-right @2xl:col-auto @2xl:row-auto @2xl:text-left">
                        <OrderStatus status={po.status} />
                      </span>
                      {pricing && (
                        <span className="text-right font-medium tabular-nums">
                          {formatCurrency(po.total, currency)}
                          {po.amountDue > 0 && (
                            <span className="block text-xs text-amber-900 dark:text-amber-200">
                              {formatCurrency(po.amountDue, currency)} due
                            </span>
                          )}
                        </span>
                      )}
                      <ChevronRight aria-hidden className="hidden size-4 text-muted-foreground @2xl:block" />
                    </Link>
                  </li>
                );
              })}
            </ul>
            <OrderPages
              page={page}
              pages={data.pages}
              onChange={(page) => {
                setQuery({ page });
                results.current?.scrollIntoView({ block: "start" });
              }}
            />
          </>
        )}
      </div>
    </div>
  );
}
