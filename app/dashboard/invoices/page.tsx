"use client";
import { RecordHeader, RecordSummary } from "@/components/ui/record-header";
import { DatePeriod } from "@/components/ui/date-period";

import * as React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { FileText, Printer, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { DataTable } from "@/components/ui/data-table";
import { useAuth } from "@/components/auth/auth-provider";
import { useFeature } from "@/hooks/useFeature";
import { getJson } from "@/lib/api-client";
import { formatCurrency, formatDateTime } from "@/lib/format";
import { GstInvoicePrint, printGstInvoice } from "@/components/invoices/gst-invoice-print";
import type { Order, Customer } from "@/lib/types";
import { APP_ROUTES } from "@/lib/routes";
import { useQueryStates, parseAsString, parseAsInteger } from "nuqs";
import { cn } from "@/lib/utils";

type InvoicePayload = {
  order: Order & { customerId?: Customer | null };
  business?: { name?: string; gstNumber?: string; address?: string; phone?: string };
  outlet?: { name?: string; address?: string; phone?: string };
};

export default function InvoicesPage() {
  const { user, token, outletId, hasPermission } = useAuth();
  const currency = user?.currency || "INR";
  const hasGstInvoices = useFeature("gst_invoices");
  const canReadInvoices = hasPermission("invoices", "read");
  const canPrintInvoices = hasPermission("invoices", "print");

  const [query, setQuery] = useQueryStates({
    page: parseAsInteger.withDefault(1),
    limit: parseAsInteger.withDefault(10),
    search: parseAsString.withDefault(""),
    from: parseAsString.withDefault(""),
    to: parseAsString.withDefault(""),
  });

  const [printId, setPrintId] = React.useState<string | null>(null);
  const printRef = React.useRef<HTMLDivElement>(null);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["invoices", outletId, query.page, query.limit, query.from, query.to],
    queryFn: () =>
      getJson<{ invoices: Order[]; total: number }>("/invoices", token, {
        outletId: outletId ?? undefined,
        page: query.page,
        limit: query.limit,
        from: query.from || undefined,
        to: query.to || undefined,
      }),
    enabled: Boolean(token) && hasGstInvoices && canReadInvoices,
  });

  const { data: printData } = useQuery({
    queryKey: ["invoice", printId],
    queryFn: () => getJson<InvoicePayload>(`/invoices/${printId}`, token),
    enabled: Boolean(token && printId && canReadInvoices),
  });

  const invoices = React.useMemo(() => {
    const raw = data?.invoices ?? [];
    if (!query.search.trim()) return raw;
    const q = query.search.toLowerCase();
    return raw.filter(
      (inv) =>
        inv.invoiceNumber?.toLowerCase().includes(q) ||
        inv.orderNumber?.toLowerCase().includes(q) ||
        inv.customerName?.toLowerCase().includes(q),
    );
  }, [data?.invoices, query.search]);

  const totalInvoicesCount = data?.total ?? invoices.length;

  const totalTaxCollected = React.useMemo(() => {
    return invoices.reduce((acc, inv) => acc + (inv.tax || 0), 0);
  }, [invoices]);

  const totalGrossValue = React.useMemo(() => {
    return invoices.reduce((acc, inv) => acc + (inv.total || 0), 0);
  }, [invoices]);

  const distinctCustomersCount = React.useMemo(() => {
    return new Set(invoices.map((inv) => inv.customerName || "Walk-in")).size;
  }, [invoices]);

  if (!hasGstInvoices) {
    return (
      <div className="rounded-2xl border border-border/70 bg-card p-10 text-center max-w-lg mx-auto my-12 shadow-sm">
        <div className="h-14 w-14 rounded-2xl bg-primary/10 text-primary mx-auto flex items-center justify-center border border-primary/20 mb-4">
          <FileText className="h-7 w-7" />
        </div>
        <h1 className="text-xl font-bold text-foreground">GST Invoicing</h1>
        <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
          GST tax invoicing is not enabled on your current subscription plan.
        </p>
      </div>
    );
  }

  if (!canReadInvoices) {
    return (
      <div className="rounded-2xl border border-border/70 bg-card p-10 text-center max-w-lg mx-auto my-12 shadow-sm">
        <div className="h-14 w-14 rounded-2xl bg-primary/10 text-primary mx-auto flex items-center justify-center border border-primary/20 mb-4">
          <FileText className="h-7 w-7" />
        </div>
        <h1 className="text-xl font-bold text-foreground">GST Tax Invoices</h1>
        <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
          You do not have permission to view GST tax invoices. Contact your store owner or administrator.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <RecordHeader title="GST invoices" count={data && totalInvoicesCount}>
        <DatePeriod
          label="Invoice dates"
          from={query.from}
          to={query.to}
          onChange={(from, to) => setQuery({ from, to, page: 1 })}
        />
      </RecordHeader>
      {!!invoices.length && (
        <RecordSummary
          scope="On this page"
          items={[
            ["Invoice value", formatCurrency(totalGrossValue, currency)],
            ["GST", formatCurrency(totalTaxCollected, currency)],
            ["Customers", distinctCustomersCount],
          ]}
        />
      )}
      <DataTable
        isLoading={isLoading}
        error={isError}
        data={invoices}
        keyExtractor={(inv) => inv._id}
        totalItems={totalInvoicesCount}
        page={query.page}
        limit={query.limit}
        onPageChange={(p) => setQuery({ page: p })}
        onLimitChange={(l) => setQuery({ limit: l, page: 1 })}
        searchQuery={query.search}
        onSearchChange={(s) => setQuery({ search: s, page: 1 })}
        onRefetch={() => refetch()}
        placeholderText="Search invoices on this page"
        emptyStateText={query.search ? "No matching invoices on this page." : "No GST invoices for these dates."}
        columns={[
          {
            key: "invoiceNumber",
            header: "Invoice #",
            render: (inv: Order) => (
              <div>
                <span className="font-mono text-xs font-bold text-primary block">{inv.invoiceNumber}</span>
                <span className="font-mono text-[11px] text-muted-foreground">Bill: {inv.orderNumber}</span>
              </div>
            ),
          },
          {
            key: "date",
            header: "Date",
            mobile: "details",
            render: (inv: Order) => (
              <div className="text-xs">
                <span className="font-semibold text-foreground block">
                  {formatDateTime(inv.invoiceGeneratedAt || inv.createdAt).split(",")[0]}
                </span>
                <span className="text-[10px] text-muted-foreground font-mono">
                  {formatDateTime(inv.invoiceGeneratedAt || inv.createdAt).split(",")[1] || ""}
                </span>
              </div>
            ),
          },
          {
            key: "customer",
            header: "Customer",
            render: (inv: Order) => (
              <div className="min-w-0">
                <p className="text-xs font-semibold text-foreground truncate">
                  {inv.customerName || "Walk-in Retail Customer"}
                </p>
                {inv.customerPhone && (
                  <span className="text-[10px] font-mono text-muted-foreground block">{inv.customerPhone}</span>
                )}
              </div>
            ),
          },
          {
            key: "tax",
            header: "GST",
            render: (inv: Order) => (
              <span className="font-mono text-xs font-bold text-foreground">
                {formatCurrency(inv.tax, currency)}
              </span>
            ),
          },
          {
            key: "total",
            header: "Total",
            mobile: "summary",
            render: (inv: Order) => (
              <span className="font-mono text-sm font-black text-foreground">
                {formatCurrency(inv.total, currency)}
              </span>
            ),
          },
          {
            key: "status",
            header: "Status",
            render: (inv: Order) => (
              <Badge
                variant={inv.status === "completed" ? "soft" : "warning"}
                className={cn(
                  "text-[10px] font-bold px-2 py-0.5 capitalize",
                  inv.status === "completed"
                    ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20"
                    : "bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20",
                )}
              >
                {inv.status}
              </Badge>
            ),
          },
          {
            key: "actions",
            header: "",
            className: "text-right",
            render: (inv: Order) => (
              <div className="flex items-center gap-1.5 justify-end">
                {canPrintInvoices && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 px-2.5 text-xs font-semibold gap-1 cursor-pointer"
                    onClick={() => setPrintId(inv._id)}
                  >
                    <Printer className="h-3 w-3" />
                    <span>Print</span>
                  </Button>
                )}
                <Link href={APP_ROUTES.invoiceDetail(inv._id)}>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 px-2.5 text-xs font-semibold gap-1 cursor-pointer"
                  >
                    <span>View</span>
                    <ArrowRight className="h-3 w-3" />
                  </Button>
                </Link>
              </div>
            ),
          },
        ]}
      />

      {/* Print Preview Modal */}
      <Modal
        open={Boolean(printId && printData)}
        onClose={() => setPrintId(null)}
        title="Official GST Tax Invoice Preview"
        size="lg"
      >
        {printData && (
          <div className="space-y-4">
            <div className="rounded-xl border border-border/80 bg-white p-2 overflow-x-auto shadow-sm">
              <GstInvoicePrint
                printRef={printRef}
                order={printData.order as InvoicePayload["order"]}
                business={printData.business}
                outlet={printData.outlet}
              />
            </div>
            <div className="flex items-center gap-3 no-print pt-2 border-t border-border/60">
              <Button variant="outline" className="flex-1 h-10 font-semibold" onClick={() => setPrintId(null)}>
                Close Preview
              </Button>
              {canPrintInvoices && (
                <Button
                  className="flex-1 h-10 font-bold gap-2 shadow-xs cursor-pointer"
                  onClick={() => printGstInvoice()}
                >
                  <Printer className="h-4 w-4" />
                  <span>Print Official Invoice</span>
                </Button>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}