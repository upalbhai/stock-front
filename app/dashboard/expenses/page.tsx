"use client";
import { OptionGroup } from "@/components/ui/option-group";
import { RecordHeader, RecordSummary } from "@/components/ui/record-header";
import { DatePeriod } from "@/components/ui/date-period";

import * as React from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Ban } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { Select } from "@/components/ui/select";
import { DataTable } from "@/components/ui/data-table";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/components/auth/auth-provider";
import { expenseService } from "@/services/expense.service";
import { formatCurrency, formatDateTime } from "@/lib/format";
import type { Expense } from "@/lib/types";
import toast from "react-hot-toast";
import { getErrorMessage } from "@/lib/error";
import { useQueryStates, parseAsString, parseAsInteger, parseAsStringEnum } from "nuqs";
import { cn } from "@/lib/utils";

const CATEGORIES = [
  { value: "rent", label: "Rent & Lease", icon: "🏢" },
  { value: "salary", label: "Payroll & Salaries", icon: "💼" },
  { value: "utilities", label: "Electricity & Utilities", icon: "⚡" },
  { value: "supplies", label: "Store Supplies & Packing", icon: "📦" },
  { value: "marketing", label: "Promotions & Marketing", icon: "📢" },
  { value: "maintenance", label: "Equipment Maintenance", icon: "🔧" },
  { value: "other", label: "Other Overheads", icon: "🏷️" },
];

const catOptions = [{ value: "", label: "All Categories" }, ...CATEGORIES];

const catBadgeStyles: Record<string, string> = {
  rent: "bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/20",
  salary: "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20",
  utilities: "bg-sky-500/10 text-sky-700 dark:text-sky-400 border-sky-500/20",
  supplies: "bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 border-indigo-500/20",
  marketing: "bg-purple-500/10 text-purple-700 dark:text-purple-400 border-purple-500/20",
  maintenance: "bg-orange-500/10 text-orange-700 dark:text-orange-400 border-orange-500/20",
  other: "bg-muted text-muted-foreground border-border/60",
};

const VOID_REASON_PRESETS = [
  "Entered wrong amount",
  "Duplicate expense entry",
  "Incorrect category classification",
  "Vendor payment cancelled",
];

type RecordFilter = "active" | "voided" | "all";

export default function ExpensesPage() {
  const { token, outletId, user, hasPermission } = useAuth();
  const currency = user?.currency || "INR";
  const qc = useQueryClient();
  const canReadExpenses = hasPermission("expenses", "read");
  const canCreateExpense = hasPermission("expenses", "create");
  const canVoid = hasPermission("expenses", "void");

  const [query, setQuery] = useQueryStates({
    page: parseAsInteger.withDefault(1),
    limit: parseAsInteger.withDefault(10),
    category: parseAsString.withDefault(""),
    status: parseAsStringEnum<RecordFilter>(["active", "voided", "all"]).withDefault("active"),
    from: parseAsString.withDefault(""),
    to: parseAsString.withDefault(""),
  });

  const [showModal, setShowModal] = React.useState(false);
  const [voidTarget, setVoidTarget] = React.useState<Expense | null>(null);
  const [voidReason, setVoidReason] = React.useState("");

  const [form, setForm] = React.useState({
    category: "rent",
    amount: "",
    note: "",
    date: new Date().toISOString().split("T")[0],
    outletId: outletId ?? "",
  });

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["expenses", outletId, query.category, query.status, query.page, query.limit, query.from, query.to],
    queryFn: () =>
      expenseService.getExpenses(token, {
        outletId: outletId ?? undefined,
        category: query.category || undefined,
        recordStatus: query.status,
        page: query.page,
        limit: query.limit,
        from: query.from || undefined,
        to: query.to || undefined,
      }),
    enabled: Boolean(token) && canReadExpenses,
  });

  const saveMutation = useMutation({
    mutationFn: (body: unknown) => expenseService.createExpense(body, token),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["expenses"] });
      setShowModal(false);
      setForm({
        category: "rent",
        amount: "",
        note: "",
        date: new Date().toISOString().split("T")[0],
        outletId: outletId ?? "",
      });
      toast.success("Expense recorded successfully");
    },
    onError: (err) => toast.error(getErrorMessage(err, "Failed to record expense")),
  });

  const voidMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) => expenseService.voidExpense(id, reason, token),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["expenses"] });
      setVoidTarget(null);
      setVoidReason("");
      toast.success("Expense record voided");
    },
    onError: (err) => toast.error(getErrorMessage(err, "Failed to void expense")),
  });

  const expenses = React.useMemo(() => data?.expenses ?? [], [data?.expenses]);
  const totalAmount = data?.totalAmount ?? 0;

  const activeExpenses = React.useMemo(() => expenses.filter((e) => e.status !== "voided"), [expenses]);
  const voidedExpenses = React.useMemo(() => expenses.filter((e) => e.status === "voided"), [expenses]);

  const categoryTotals = React.useMemo(() => {
    return activeExpenses.reduce(
      (acc, e) => {
        acc[e.category] = (acc[e.category] ?? 0) + e.amount;
        return acc;
      },
      {} as Record<string, number>,
    );
  }, [activeExpenses]);

  const topCategory = React.useMemo(() => {
    const entries = Object.entries(categoryTotals);
    if (entries.length === 0) return null;
    entries.sort((a, b) => b[1] - a[1]);
    return entries[0];
  }, [categoryTotals]);

  return (
    <div className="space-y-4">
      <RecordHeader title="Expenses" count={data?.total}>
        <DatePeriod
          label="Expense dates"
          from={query.from}
          to={query.to}
          onChange={(from, to) => setQuery({ from, to, page: 1 })}
        />
        {canCreateExpense && (
          <Button id="add-expense-btn" onClick={() => setShowModal(true)}>
            <Plus />
            Add expense
          </Button>
        )}
      </RecordHeader>
      {data && (
        <RecordSummary
          items={[
            ["Total expenses", formatCurrency(totalAmount, currency)],
            ["Active on page", activeExpenses.length],
            ["Voided on page", voidedExpenses.length],
            [
              "Top category on page",
              topCategory ? topCategory[0] + " · " + formatCurrency(topCategory[1], currency) : "None",
            ],
          ]}
        />
      )}
      <DataTable
        isLoading={isLoading}
        error={isError}
        data={expenses}
        keyExtractor={(e) => e._id}
        totalItems={data?.total ?? expenses.length}
        page={query.page}
        limit={query.limit}
        onPageChange={(p) => setQuery({ page: p })}
        onLimitChange={(size) => setQuery({ limit: size, page: 1 })}
        onRefetch={() => refetch()}
        emptyStateText="No expenses recorded yet in this date range."
        hasActiveFilters={query.status !== "active" || Boolean(query.category)}
        onClearFilters={() => setQuery({ category: "", status: "active", page: 1 })}
        filters={
          <>
            <OptionGroup
              label="Expense status"
              value={query.status}
              onChange={(v) => setQuery({ status: v as RecordFilter, page: 1 })}
              options={[
                ["active", "Active"],
                ["voided", "Voided"],
                ["all", "All"],
              ]}
            />
            <Select
              aria-label="Expense category"
              value={query.category}
              onValueChange={(category) => setQuery({ category, page: 1 })}
              options={catOptions}
            />
          </>
        }
        columns={[
          {
            key: "date",
            header: "Date",
            render: (e: Expense) => (
              <div className="text-xs">
                <span
                  className={cn(
                    "font-semibold block",
                    e.status === "voided" ? "text-muted-foreground line-through" : "text-foreground",
                  )}
                >
                  {new Date(e.date).toLocaleDateString("en-IN", {
                    year: "numeric",
                    month: "short",
                    day: "numeric",
                  })}
                </span>
                <span className="text-[10px] text-muted-foreground font-mono">
                  {e.createdAt ? formatDateTime(e.createdAt).split(",")[1] || "" : ""}
                </span>
              </div>
            ),
          },
          {
            key: "category",
            header: "Category",
            render: (e: Expense) => {
              const catDef = CATEGORIES.find((c) => c.value === e.category);
              return (
                <div
                  className={cn(
                    "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border",
                    catBadgeStyles[e.category] ?? catBadgeStyles.other,
                  )}
                >
                  <span>{catDef?.icon || "🏷️"}</span>
                  <span className="capitalize">{catDef?.label || e.category}</span>
                </div>
              );
            },
          },
          {
            key: "note",
            header: "Note",
            mobile: "details",
            render: (e: Expense) => (
              <div className="min-w-0 max-w-sm">
                <p
                  className={cn(
                    "text-xs truncate",
                    e.status === "voided" ? "text-muted-foreground line-through" : "text-foreground font-medium",
                  )}
                >
                  {e.note || "No note recorded"}
                </p>
                {e.voidReason && (
                  <p className="text-[10px] text-rose-600 dark:text-rose-400 font-semibold mt-0.5 flex items-center gap-1">
                    <Ban className="h-3 w-3" />
                    <span>Void Reason: {e.voidReason}</span>
                  </p>
                )}
              </div>
            ),
          },
          {
            key: "amount",
            header: "Amount",
            mobile: "summary",
            render: (e: Expense) => (
              <span
                className={cn(
                  "font-mono text-sm font-bold",
                  e.status === "voided" ? "text-muted-foreground line-through opacity-70" : "text-foreground",
                )}
              >
                {formatCurrency(e.amount, currency)}
              </span>
            ),
          },
          {
            key: "status",
            header: "Status",
            render: (e: Expense) => (
              <Badge
                variant={e.status === "voided" ? "danger" : "soft"}
                className={cn(
                  "text-[10px] font-bold px-2 py-0.5",
                  e.status === "voided"
                    ? "bg-rose-500/10 text-rose-700 dark:text-rose-400 border border-rose-500/20"
                    : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20",
                )}
              >
                {e.status === "voided" ? "Voided" : "Active"}
              </Badge>
            ),
          },
          {
            key: "createdBy",
            header: "Added By",
            render: (e: Expense) => (
              <span className="text-xs text-muted-foreground font-medium">{e.createdBy?.name || "System"}</span>
            ),
          },
          ...(canVoid
            ? [
                {
                  key: "actions",
                  header: "",
                  className: "text-right",
                  render: (e: Expense) =>
                    e.status !== "voided" ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 px-2.5 text-xs text-destructive/80 hover:text-destructive hover:bg-destructive/10 cursor-pointer"
                        onClick={() => setVoidTarget(e)}
                      >
                        <Ban className="h-3.5 w-3.5 mr-1" />
                        <span>Void</span>
                      </Button>
                    ) : null,
                },
              ]
            : []),
        ]}
      />

      {/* Add Expense Modal */}
      <Modal
        open={showModal && canCreateExpense}
        onClose={() => setShowModal(false)}
        title="Add expense"
        description="Enter payment details for store overhead, utilities, or vendor settlements."
        size="md"
      >
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            saveMutation.mutate({ ...form, amount: Number(form.amount) });
          }}
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Expense Category *
              </label>
              <Select
                id="exp-cat"
                value={form.category}
                onValueChange={(v) => setForm((f) => ({ ...f, category: v }))}
                options={CATEGORIES.map((c) => ({
                  value: c.value,
                  label: `${c.icon} ${c.label}`,
                }))}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Amount ({currency}) *
              </label>
              <Input
                id="exp-amount"
                type="number"
                min={1}
                required
                value={form.amount}
                onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
                placeholder="0.00"
                className="h-10 text-sm font-mono"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Payment Date
              </label>
              <Input
                id="exp-date"
                type="date"
                value={form.date}
                onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
                className="h-10 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Expense Note / Reference
            </label>
            <Textarea
              id="exp-note"
              rows={2}
              value={form.note}
              onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))}
              placeholder="e.g. October store electricity bill, office stationeries"
              className="text-sm"
            />
          </div>

          <div className="flex items-center gap-3 pt-3 border-t border-border/60">
            <Button
              variant="outline"
              type="button"
              className="flex-1 h-10 font-semibold"
              onClick={() => setShowModal(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="flex-1 h-10 font-semibold shadow-xs"
              disabled={saveMutation.isPending || !form.amount}
            >
              {saveMutation.isPending ? "Recording..." : "Add Expense"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Void Confirmation Modal */}
      <Modal
        open={Boolean(voidTarget)}
        onClose={() => {
          setVoidTarget(null);
          setVoidReason("");
        }}
        title="Void Expense Entry"
        description="This expense record will be marked voided and excluded from store totals. It remains preserved for accounting audit."
        size="sm"
      >
        <div className="space-y-4">
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs">
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground font-medium">Category:</span>
              <span className="font-bold text-foreground capitalize">{voidTarget?.category}</span>
            </div>
            <div className="flex justify-between items-center mt-1">
              <span className="text-muted-foreground font-medium">Amount:</span>
              <span className="font-mono font-bold text-rose-600 dark:text-rose-400">
                {voidTarget ? formatCurrency(voidTarget.amount, currency) : "0"}
              </span>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Reason for Voiding *
            </label>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {VOID_REASON_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setVoidReason(preset)}
                  className={cn(
                    "px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer",
                    voidReason === preset
                      ? "bg-rose-500/15 border-rose-500/40 text-rose-700 dark:text-rose-300 font-semibold"
                      : "bg-muted/40 border-border/60 text-muted-foreground hover:bg-muted",
                  )}
                >
                  {preset}
                </button>
              ))}
            </div>

            <Input
              value={voidReason}
              onChange={(e) => setVoidReason(e.target.value)}
              placeholder="Type specific void explanation..."
              minLength={2}
              required
              className="h-10 text-sm"
            />
          </div>

          <div className="flex items-center gap-3 pt-2">
            <Button
              variant="outline"
              className="flex-1 h-10 font-semibold"
              onClick={() => {
                setVoidTarget(null);
                setVoidReason("");
              }}
            >
              Cancel
            </Button>
            <Button
              className="flex-1 h-10 font-bold bg-rose-600 hover:bg-rose-700 text-white shadow-xs"
              disabled={voidReason.trim().length < 2 || voidMutation.isPending}
              onClick={() => voidTarget && voidMutation.mutate({ id: voidTarget._id, reason: voidReason.trim() })}
            >
              {voidMutation.isPending ? "Voiding..." : "Confirm Void"}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}