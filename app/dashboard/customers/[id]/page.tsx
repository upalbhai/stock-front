"use client";
import { RecordHeader, RecordSummary } from "@/components/ui/record-header";
import { DatePeriod } from "@/components/ui/date-period";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  IndianRupee,
  FileText,
  Receipt,
  AlertCircle,
  Sparkles,
  Pencil,
  Trash2,
  AlertTriangle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { Select } from "@/components/ui/select";
import { DataTable } from "@/components/ui/data-table";
import { useAuth } from "@/components/auth/auth-provider";
import { useFeature } from "@/hooks/useFeature";
import { customerService } from "@/services/customer.service";
import { formatCurrency, formatDateTime } from "@/lib/format";
import type { CustomerTransaction } from "@/lib/types";
import { toast } from "react-hot-toast";
import { getErrorMessage } from "@/lib/error";
import { APP_ROUTES } from "@/lib/routes";
import { useQueryStates, parseAsString, parseAsInteger } from "nuqs";
import { cn } from "@/lib/utils";

const TX_CONFIG: Record<
  string,
  { label: string; variant: "soft" | "warning" | "danger" | "secondary"; icon: any }
> = {
  sale: { label: "Credit Sale", variant: "warning", icon: Receipt },
  payment: { label: "Payment Received", variant: "soft", icon: IndianRupee },
  credit_note: { label: "Credit Note", variant: "secondary", icon: FileText },
  opening_balance: { label: "Opening Balance", variant: "secondary", icon: Sparkles },
  void_reversal: { label: "Void Reversal", variant: "danger", icon: AlertCircle },
};

function getCustomerInitials(name: string): string {
  if (!name) return "CU";
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

export default function CustomerDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const { token, outletId, user, hasPermission } = useAuth();
  const currency = user?.currency || "INR";
  const qc = useQueryClient();
  const hasCreditKhata = useFeature("credit_khata");
  const canRead = hasPermission("customers", "read");
  const canUpdate = hasPermission("customers", "update");
  const canDelete = hasPermission("customers", "delete");
  const canCollect = hasCreditKhata && hasPermission("customers", "collect");

  const [query, setQuery] = useQueryStates({
    page: parseAsInteger.withDefault(1),
    limit: parseAsInteger.withDefault(10),
    from: parseAsString.withDefault(""),
    to: parseAsString.withDefault(""),
  });

  const EMPTY_FORM = { amount: "", method: "cash", note: "" };
  const [showPay, setShowPay] = React.useState(false);
  const [payForm, setPayForm] = React.useState(EMPTY_FORM);

  const [showEdit, setShowEdit] = React.useState(false);
  const [editForm, setEditForm] = React.useState({
    name: "",
    phone: "",
    gstin: "",
    address: "",
    creditLimit: "",
    defaultTaxMode: "exclusive" as "exclusive" | "inclusive",
  });

  const [showDelete, setShowDelete] = React.useState(false);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["customer-details", id, query.page, query.limit, query.from, query.to],
    queryFn: () =>
      customerService.getCustomerLedger(id, token, {
        page: query.page,
        limit: query.limit,
        from: query.from || undefined,
        to: query.to || undefined,
      }),
    enabled: Boolean(token && id && canRead),
  });

  const saveMutation = useMutation({
    mutationFn: (body: unknown) => customerService.addPayment(id, body, token),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["customer-details"] });
      qc.invalidateQueries({ queryKey: ["customers"] });
      setShowPay(false);
      setPayForm(EMPTY_FORM);
      toast.success("Payment recorded successfully in khata ledger");
    },
    onError: (err) => toast.error(getErrorMessage(err, "Failed to record payment")),
  });

  const updateMutation = useMutation({
    mutationFn: (body: unknown) => customerService.updateCustomer(id, body, token),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["customer-details", id] });
      qc.invalidateQueries({ queryKey: ["customers"] });
      setShowEdit(false);
      toast.success("Customer profile updated successfully");
    },
    onError: (err) => toast.error(getErrorMessage(err, "Failed to update customer")),
  });

  const deleteMutation = useMutation({
    mutationFn: () => customerService.deleteCustomer(id, token),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["customers"] });
      setShowDelete(false);
      toast.success("Customer account removed successfully");
      router.push(APP_ROUTES.CUSTOMERS);
    },
    onError: (err) => toast.error(getErrorMessage(err, "Failed to delete customer")),
  });

  const customer = data?.customer;
  const transactions: CustomerTransaction[] = data?.transactions ?? [];

  const availableCredit = React.useMemo(() => {
    if (!customer?.creditLimit) return null;
    return Math.max(0, customer.creditLimit - (customer.outstandingBalance || 0));
  }, [customer?.creditLimit, customer?.outstandingBalance]);

  if (isLoading) {
    return (
      <div className="p-8 text-center">
        <p className="text-sm text-muted-foreground animate-pulse">Loading customer ledger...</p>
      </div>
    );
  }

  if (!customer) {
    return (
      <div className="space-y-4 max-w-lg mx-auto my-12 text-center p-8 rounded-2xl border border-border/70 bg-card">
        <Link
          href={APP_ROUTES.CUSTOMERS}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline mb-2"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Customers
        </Link>
        <h2 className="text-lg font-bold text-foreground">Customer Not Found</h2>
        <p className="text-xs text-muted-foreground">
          The requested customer record does not exist or has been removed.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link href={APP_ROUTES.CUSTOMERS} className="inline-flex min-h-11 items-center gap-2 text-sm text-primary">
        <ArrowLeft className="size-4" />
        Customers
      </Link>
      <div className="space-y-2">
        <RecordHeader title={customer.name}>
          {canCollect && customer.outstandingBalance > 0 && (
            <Button
              onClick={() => {
                setPayForm({
                  amount: String(customer.outstandingBalance),
                  method: "cash",
                  note: "",
                });
                setShowPay(true);
              }}
            >
              <IndianRupee className="h-4 w-4" />
              <span>Collect payment</span>
            </Button>
          )}

          {canUpdate && (
            <Button
              variant="outline"
              onClick={() => {
                setEditForm({
                  name: customer.name,
                  phone: customer.phone || "",
                  gstin: customer.gstin || "",
                  address: customer.address || "",
                  creditLimit: customer.creditLimit ? String(customer.creditLimit) : "",
                  defaultTaxMode: customer.defaultTaxMode || "exclusive",
                });
                setShowEdit(true);
              }}
              className="h-10 px-3.5 text-xs font-semibold gap-1.5 cursor-pointer"
            >
              <Pencil className="h-3.5 w-3.5" />
              <span>Edit Profile</span>
            </Button>
          )}

          {canDelete && (
            <Button
              variant="outline"
              onClick={() => setShowDelete(true)}
              className="h-10 px-3 text-xs font-semibold gap-1.5 text-muted-foreground hover:text-destructive hover:border-destructive/30 cursor-pointer"
              title="Delete Customer Account"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Delete</span>
            </Button>
          )}
        </RecordHeader>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground [overflow-wrap:anywhere]">
          {customer.phone && (
            <a className="text-primary hover:underline" href={"tel:" + customer.phone}>
              {customer.phone}
            </a>
          )}
          {customer.gstin && <span>GSTIN {customer.gstin}</span>}
          {customer.address && <span>{customer.address}</span>}
        </div>
      </div>
      <RecordSummary
        items={[
          ["Khata balance", formatCurrency(customer.outstandingBalance, currency)],
          ["Credit limit", customer.creditLimit ? formatCurrency(customer.creditLimit, currency) : "No limit"],
          ["Credit available", availableCredit !== null ? formatCurrency(availableCredit, currency) : "No limit"],
          ["GST", customer.defaultTaxMode === "inclusive" ? "Included" : "Extra"],
        ]}
      />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold">Transactions</h2>
        <DatePeriod
          label="Transaction dates"
          from={query.from}
          to={query.to}
          onChange={(from, to) => setQuery({ from, to, page: 1 })}
        />
      </div>
      <DataTable
        isLoading={isLoading}
        data={transactions}
        keyExtractor={(t) => t._id}
        totalItems={data?.total ?? transactions.length}
        page={query.page}
        limit={query.limit}
        onPageChange={(p) => setQuery({ page: p })}
        onLimitChange={(size) => setQuery({ limit: size, page: 1 })}
        onRefetch={() => refetch()}
        emptyStateText="No transactions found in this date range."
        columns={[
          {
            key: "date",
            header: "Date & Time",
            render: (t) => (
              <div className="text-xs">
                <span className="font-semibold text-foreground block">{formatDateTime(t.createdAt)}</span>
              </div>
            ),
          },
          {
            key: "type",
            header: "Type",
            mobile: "details",
            render: (t) => {
              const cfg = TX_CONFIG[t.type] || {
                label: t.type,
                variant: "secondary",
                icon: FileText,
              };
              const Icon = cfg.icon;
              return (
                <Badge variant={cfg.variant} className="gap-1 text-[11px] font-semibold px-2 py-0.5 capitalize">
                  <Icon className="h-3 w-3" />
                  <span>{cfg.label}</span>
                </Badge>
              );
            },
          },
          {
            key: "order",
            header: "Bill number",
            mobile: "details",
            render: (t) => {
              const order = typeof t.orderId === "object" ? t.orderId : null;
              return order ? (
                <span className="font-mono text-xs font-bold text-primary">{order.orderNumber}</span>
              ) : (
                <span className="text-xs text-muted-foreground font-mono">None</span>
              );
            },
          },
          {
            key: "debit",
            header: "Billed",
            mobile: "summary",
            render: (t) => (
              <span
                className={cn(
                  "font-mono text-xs",
                  t.debit > 0 ? "font-bold text-amber-600 dark:text-amber-400" : "text-muted-foreground",
                )}
              >
                {t.debit > 0 ? `+${formatCurrency(t.debit, currency)}` : "None"}
              </span>
            ),
          },
          {
            key: "credit",
            header: "Paid",
            mobile: "summary",
            render: (t) => (
              <span
                className={cn(
                  "font-mono text-xs",
                  t.credit > 0 ? "font-bold text-emerald-600 dark:text-emerald-400" : "text-muted-foreground",
                )}
              >
                {t.credit > 0 ? `-${formatCurrency(t.credit, currency)}` : "None"}
              </span>
            ),
          },
          {
            key: "balance",
            header: "Balance",
            mobile: "summary",
            render: (t) => (
              <span className="font-mono text-xs font-black text-foreground">
                {formatCurrency(t.balanceAfter, currency)}
              </span>
            ),
          },
          {
            key: "note",
            header: "Settlement Note",
            render: (t) => (
              <span className="text-xs text-muted-foreground max-w-[200px] truncate block">
                {t.note || "No note recorded"}
              </span>
            ),
          },
        ]}
      />

      {/* Receive Payment Modal */}
      <Modal
        open={showPay}
        onClose={() => setShowPay(false)}
        title="Record Khata Payment"
        description="Receive cash, UPI, or card payment towards customer's outstanding balance."
        size="md"
      >
        <div className="rounded-xl border border-border/80 bg-muted/20 p-3.5 mb-4 space-y-1">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground font-medium">Customer:</span>
            <span className="font-bold text-foreground">{customer.name}</span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground font-medium">Current Outstanding:</span>
            <span className="font-mono font-bold text-amber-600 dark:text-amber-400">
              {formatCurrency(customer.outstandingBalance, currency)}
            </span>
          </div>
        </div>

        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            saveMutation.mutate({
              amount: Number(payForm.amount),
              method: payForm.method,
              note: payForm.note || undefined,
              outletId: outletId ?? undefined,
            });
          }}
        >
          {/* Quick Amount Chips */}
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Quick Preset
            </label>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-8 text-xs font-semibold"
                onClick={() => setPayForm((f) => ({ ...f, amount: String(customer.outstandingBalance) }))}
              >
                Full Due ({formatCurrency(customer.outstandingBalance, currency)})
              </Button>
              {customer.outstandingBalance > 500 && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-8 text-xs font-semibold"
                  onClick={() =>
                    setPayForm((f) => ({
                      ...f,
                      amount: String(Math.round(customer.outstandingBalance / 2)),
                    }))
                  }
                >
                  Half Due
                </Button>
              )}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Amount Received ({currency}) *
            </label>
            <Input
              type="number"
              min={1}
              max={customer.outstandingBalance}
              required
              value={payForm.amount}
              onChange={(e) => setPayForm((f) => ({ ...f, amount: e.target.value }))}
              className="h-10 text-sm font-mono"
              placeholder="0.00"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Payment Method
            </label>
            <Select
              value={payForm.method}
              onValueChange={(v) => setPayForm((f) => ({ ...f, method: v }))}
              options={[
                { value: "cash", label: "Cash" },
                { value: "upi", label: "UPI" },
                { value: "card", label: "Card" },
                { value: "bank_transfer", label: "Bank Transfer" },
              ]}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Payment Note (Optional)
            </label>
            <Input
              value={payForm.note}
              onChange={(e) => setPayForm((f) => ({ ...f, note: e.target.value }))}
              placeholder="e.g. UPI ref no, receipt remarks"
              className="h-10 text-sm"
            />
          </div>

          <div className="flex items-center gap-3 pt-3 border-t border-border/60">
            <Button
              variant="outline"
              type="button"
              className="flex-1 h-10 font-semibold"
              onClick={() => setShowPay(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="flex-1 h-10 font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs"
              disabled={saveMutation.isPending || !payForm.amount}
            >
              {saveMutation.isPending ? "Recording..." : "Record Payment"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Edit Customer Profile Modal */}
      <Modal
        open={showEdit}
        onClose={() => setShowEdit(false)}
        title="Edit Customer Profile"
        description="Update customer contact information, GSTIN, and credit terms."
        size="lg"
      >
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            updateMutation.mutate({
              name: editForm.name,
              phone: editForm.phone || undefined,
              gstin: editForm.gstin || undefined,
              address: editForm.address || undefined,
              defaultTaxMode: editForm.defaultTaxMode,
              creditLimit: editForm.creditLimit ? Number(editForm.creditLimit) : 0,
            });
          }}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Customer Name *
              </label>
              <Input
                required
                value={editForm.name}
                onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="e.g. Ramesh Sharma"
                className="h-10 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Contact Phone
              </label>
              <Input
                value={editForm.phone}
                onChange={(e) => setEditForm((f) => ({ ...f, phone: e.target.value }))}
                placeholder="+91 98765 43210"
                className="h-10 text-sm font-mono"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Customer GSTIN
              </label>
              <Input
                value={editForm.gstin}
                onChange={(e) => setEditForm((f) => ({ ...f, gstin: e.target.value.toUpperCase() }))}
                placeholder="24ABCDE1234F1Z5"
                className="h-10 text-sm font-mono uppercase"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Billing Address
              </label>
              <Input
                value={editForm.address}
                onChange={(e) => setEditForm((f) => ({ ...f, address: e.target.value }))}
                placeholder="Street address, City, Pincode"
                className="h-10 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Credit Limit ({currency})
              </label>
              <Input
                type="number"
                min={0}
                value={editForm.creditLimit}
                onChange={(e) => setEditForm((f) => ({ ...f, creditLimit: e.target.value }))}
                placeholder="0 for unlimited"
                className="h-10 text-sm font-mono"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Default GST Mode
              </label>
              <Select
                value={editForm.defaultTaxMode}
                onValueChange={(v) =>
                  setEditForm((f) => ({ ...f, defaultTaxMode: v as "exclusive" | "inclusive" }))
                }
                options={[
                  { value: "exclusive", label: "GST Extra (Exclusive)" },
                  { value: "inclusive", label: "GST Included (Inclusive)" },
                ]}
              />
            </div>
          </div>

          <div className="flex items-center gap-3 pt-3 border-t border-border/60">
            <Button
              variant="outline"
              type="button"
              className="flex-1 h-10 font-semibold cursor-pointer"
              onClick={() => setShowEdit(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="flex-1 h-10 font-semibold shadow-xs cursor-pointer"
              disabled={updateMutation.isPending}
            >
              {updateMutation.isPending ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Customer Confirmation Modal */}
      <Modal
        open={showDelete}
        onClose={() => setShowDelete(false)}
        title="Delete Customer Account"
        description="Permanently archive this customer profile from your active customer directory."
        size="md"
      >
        <div className="space-y-4">
          <div className="p-4 rounded-xl border border-border/70 bg-muted/40 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-foreground">{customer.name}</span>
              {customer.phone && <span className="text-xs text-muted-foreground font-mono">{customer.phone}</span>}
            </div>
            <div className="flex items-center justify-between pt-1 border-t border-border/40 text-xs">
              <span className="text-muted-foreground">Outstanding Balance:</span>
              <span
                className={cn(
                  "font-bold font-mono",
                  (customer.outstandingBalance ?? 0) > 0 ? "text-amber-600" : "text-emerald-600",
                )}
              >
                {formatCurrency(customer.outstandingBalance ?? 0, currency)}
              </span>
            </div>
          </div>

          {(customer.outstandingBalance ?? 0) > 0 ? (
            <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-800 dark:text-amber-300 text-xs flex items-start gap-2.5">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
              <p>
                This customer has an outstanding balance of{" "}
                <strong>{formatCurrency(customer.outstandingBalance, currency)}</strong>. You must settle or clear
                all khata dues before deleting this customer account.
              </p>
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">
              Historical invoices, bills, and ledger records created for this customer will be preserved for
              accounting and audit compliance.
            </p>
          )}

          <div className="flex items-center gap-3 pt-2">
            <Button
              variant="outline"
              type="button"
              className="flex-1 h-10 font-semibold cursor-pointer"
              onClick={() => setShowDelete(false)}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              type="button"
              className="flex-1 h-10 font-semibold shadow-xs cursor-pointer"
              disabled={deleteMutation.isPending || (customer.outstandingBalance ?? 0) > 0}
              onClick={() => deleteMutation.mutate()}
            >
              {deleteMutation.isPending ? "Deleting..." : "Delete Customer"}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}