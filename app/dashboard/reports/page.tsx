"use client";
import { RecordHeader, RecordSummary } from "@/components/ui/record-header";
import { DatePeriod } from "@/components/ui/date-period";

import { useQuery } from "@tanstack/react-query";
import { Printer, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-table";
import { useAuth } from "@/components/auth/auth-provider";
import { useFeature } from "@/hooks/useFeature";
import { getJson } from "@/lib/api-client";
import { formatCurrency, formatNumber, formatDate } from "@/lib/format";
import { useQueryStates, parseAsString } from "nuqs";

type ReportData = {
  totalSales: number;
  totalOrders: number;
  paymentSummary: {
    cash: number;
    online: number;
    upi: number;
    card: number;
    split: number;
    wallet?: number;
    credit?: number;
  };
  bestSelling: { name: string; qty: number; total: number }[];
  remainingStock: { name: string; onHandQty: number; lowStockThreshold: number; unit: string }[];
  staffSales: { name: string; revenue: number; orders: number }[];
  gstCollected?: number;
  wholesaleSales?: number;
  creditIssued?: number;
  invoicesGenerated?: number;
  igstCollected?: number;
  cgstCollected?: number;
  sgstCollected?: number;
};

export default function ReportsPage() {
  const { user, token, outletId, hasPermission } = useAuth();
  const canReadReports = hasPermission("reports", "read");
  const canPrintReports = hasPermission("reports", "print");
  const currency = user?.currency || "INR";
  const hasCreditKhata = useFeature("credit_khata");
  const hasGstInvoices = useFeature("gst_invoices");
  const hasWholesale = useFeature("wholesale_billing");

  const [query, setQuery] = useQueryStates({
    from: parseAsString.withDefault(""),
    to: parseAsString.withDefault(""),
  });

  const { data, isLoading, isFetching, isError, refetch } = useQuery({
    queryKey: ["reports-daily", outletId, query.from, query.to],
    queryFn: () =>
      getJson<ReportData>("/reports/daily", token, {
        outletId: outletId ?? undefined,
        from: query.from || undefined,
        to: query.to || undefined,
      }),
    enabled: Boolean(token && outletId && canReadReports),
  });

  const report = data;

  const handlePrint = () => {
    window.print();
  };

  const totalSales = report?.totalSales || 0;
  const totalOrders = report?.totalOrders || 0;
  const avgOrderValue = totalOrders > 0 ? totalSales / totalOrders : 0;

  const cashAmount = report?.paymentSummary?.cash || 0;
  const upiAmount = (report?.paymentSummary?.upi || 0) + (report?.paymentSummary?.online || 0);
  const cardAmount = report?.paymentSummary?.card || 0;
  const splitAmount = report?.paymentSummary?.split || 0;
  const walletAmount = report?.paymentSummary?.wallet ?? 0;
  const channels: [string, number][] = [
    ["Cash", cashAmount],
    ["UPI and online", upiAmount],
    ["Card", cardAmount],
    ["Wallet", walletAmount],
    ["Split payments", splitAmount],
    ...(hasCreditKhata ? [["Khata", report?.paymentSummary?.credit ?? 0] as [string, number]] : []),
  ];
  if (!canReadReports) return <p>You don’t have access to reports.</p>;
  if (!outletId) return <p>Choose an outlet to view sales reports.</p>;
  return (
    <div className="sales-report space-y-4 print:space-y-2">
      <div className="print:hidden">
        <RecordHeader title="Sales report">
          <DatePeriod
            report
            label="Report dates"
            from={query.from}
            to={query.to}
            onChange={(from, to) => setQuery({ from, to })}
          />
          <Button
            variant="outline"
            size="icon"
            aria-label="Refresh sales report"
            disabled={isFetching}
            onClick={() => refetch()}
          >
            <RefreshCw />
          </Button>
          {canPrintReports && (
            <Button disabled={!report} onClick={handlePrint}>
              <Printer />
              Print
            </Button>
          )}
        </RecordHeader>
      </div>
      <div className="hidden print:block">
        <h1 className="text-xl font-semibold">Sales report</h1>
        <p>
          {user?.outlets?.find((item) => item._id === outletId)?.name} ·{" "}
          {query.from && query.to ? formatDate(query.from) + " to " + formatDate(query.to) : formatDate(new Date())}
        </p>
      </div>
      {isLoading ? (
        <p role="status">Loading sales report…</p>
      ) : isError || !report ? (
        <p role="alert">Could not load this report. Refresh to try again.</p>
      ) : (
        <>
          <RecordSummary
            items={[
              ["Total sales", formatCurrency(totalSales, currency)],
              ["Completed bills", formatNumber(totalOrders)],
              ["Average bill", formatCurrency(avgOrderValue, currency)],
              ["Cash payments", formatCurrency(cashAmount, currency)],
            ]}
          />
          <div className="grid items-start gap-4 lg:grid-cols-2 print:grid-cols-2 print:gap-2 print:[&>div]:col-span-full">
            <section className="rounded-xl border bg-card p-4 print:py-2">
              <h2 className="font-semibold">Payments by method</h2>
              <dl className="mt-3 space-y-3 text-sm print:space-y-1">
                {channels.map(([name, amount]) => {
                  const share = totalSales > 0 ? (amount * 100) / totalSales : 0;
                  return (
                    <div key={name} className="relative flex flex-wrap justify-between gap-1 pb-2.5">
                      <dt>
                        {name} <span className="ml-1 text-xs text-muted-foreground">{share.toFixed(0)}%</span>
                      </dt>
                      <dd className="font-medium tabular-nums">
                        {formatCurrency(amount, currency)}
                        <div aria-hidden className="absolute inset-x-0 bottom-0 h-1.5 overflow-hidden rounded bg-muted">
                          <div
                            className="h-full rounded bg-primary"
                            style={{ width: Math.max(0, Math.min(100, share)) + "%" }}
                          />
                        </div>
                      </dd>
                    </div>
                  );
                })}
              </dl>
            </section>
            {(hasGstInvoices || hasCreditKhata || hasWholesale) && (
              <section className="rounded-xl border bg-card p-4 print:py-2">
                <h2 className="font-semibold">Sales breakdown</h2>
                <dl className="mt-2 divide-y text-sm tabular-nums [&>div]:flex [&>div]:justify-between [&>div]:gap-3 [&>div]:py-2 print:[&>div]:py-1 [&_dd]:font-medium">
                  {hasGstInvoices && (
                    <>
                      <div>
                        <dt>GST collected</dt>
                        <dd>{formatCurrency(report.gstCollected ?? 0, currency)}</dd>
                      </div>
                      <div>
                        <dt>IGST</dt>
                        <dd>{formatCurrency(report.igstCollected ?? 0, currency)}</dd>
                      </div>
                      <div>
                        <dt>CGST</dt>
                        <dd>{formatCurrency(report.cgstCollected ?? 0, currency)}</dd>
                      </div>
                      <div>
                        <dt>SGST</dt>
                        <dd>{formatCurrency(report.sgstCollected ?? 0, currency)}</dd>
                      </div>
                      <div>
                        <dt>GST invoices</dt>
                        <dd>{formatNumber(report.invoicesGenerated ?? 0)}</dd>
                      </div>
                    </>
                  )}
                  {hasWholesale && (
                    <div>
                      <dt>Wholesale sales</dt>
                      <dd>{formatCurrency(report.wholesaleSales ?? 0, currency)}</dd>
                    </div>
                  )}
                  {hasCreditKhata && (
                    <div>
                      <dt>Credit given</dt>
                      <dd>{formatCurrency(report.creditIssued ?? 0, currency)}</dd>
                    </div>
                  )}
                </dl>
              </section>
            )}
            <DataTable
              title="Best sellers by quantity"
              data={report.bestSelling ?? []}
              keyExtractor={(p) => p.name}
              emptyStateText="No items sold for these dates."
              columns={[
                { header: "Product", key: "name" },
                { header: "Sold", key: "qty", render: (p) => formatNumber(p.qty) },
                {
                  header: "Sales",
                  key: "total",
                  className: "text-right",
                  render: (p) => formatCurrency(p.total, currency),
                },
              ]}
            />
            <DataTable
              title="Sales by cashier"
              data={report.staffSales ?? []}
              emptyStateText="No staff sales for these dates."
              columns={[
                { header: "Cashier", key: "name" },
                { header: "Bills", key: "orders" },
                {
                  header: "Sales",
                  key: "revenue",
                  className: "text-right",
                  render: (p) => formatCurrency(p.revenue, currency),
                },
              ]}
            />
            {report.remainingStock && (
              <DataTable
                title="Current stock"
                data={report.remainingStock}
                columns={[
                  { header: "Product", key: "name" },
                  {
                    header: "Available",
                    key: "onHandQty",
                    render: (p) => (
                      <span className={p.onHandQty <= p.lowStockThreshold ? "text-warning" : ""}>
                        {p.onHandQty} {p.unit}
                      </span>
                    ),
                  },
                  { header: "Alert at", key: "lowStockThreshold" },
                ]}
              />
            )}
          </div>
        </>
      )}
    </div>
  );
}
