"use client";
import { OptionGroup } from "@/components/ui/option-group";
import { RecordHeader, RecordSummary } from "@/components/ui/record-header";
import { DatePeriod } from "@/components/ui/date-period";

import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ClipboardList,
  AlertTriangle,
  ShieldCheck,
  Clock,
  Layers,
  Package,
  ShoppingCart,
  Award,
  Users,
  Settings,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { DataTable } from "@/components/ui/data-table";
import { Avatar } from "@/components/ui/avatar";
import { useAuth } from "@/components/auth/auth-provider";
import { adminService } from "@/services/admin.service";
import type { AuditLog } from "@/lib/types";
import { useQueryStates, parseAsString, parseAsInteger } from "nuqs";

const ACTION_CONFIG: Record<
  string,
  { label: string; variant: "soft" | "warning" | "danger" | "secondary" | "outline" }
> = {
  create: { label: "Created", variant: "soft" },
  update: { label: "Updated", variant: "warning" },
  delete: { label: "Deleted", variant: "danger" },
  refund: { label: "Refunded", variant: "danger" },
  login: { label: "User Login", variant: "secondary" },
  register: { label: "User Registered", variant: "soft" },
  impersonate_start: { label: "Impersonation Began", variant: "danger" },
  impersonate_end: { label: "Impersonation Ended", variant: "warning" },
};

const MODULE_ICONS: Record<string, any> = {
  orders: ShoppingCart,
  products: Package,
  categories: Layers,
  brands: Award,
  customers: Users,
  auth: ShieldCheck,
  settings: Settings,
  business: Settings,
  outlets: StoreIcon,
};

function StoreIcon(props: any) {
  return <Settings {...props} />;
}

export default function AuditLogsPage() {
  const { token, hasPermission } = useAuth();
  const canReadAuditLogs = hasPermission("audit_logs", "read");

  const [query, setQuery] = useQueryStates({
    page: parseAsInteger.withDefault(1),
    limit: parseAsInteger.withDefault(10),
    from: parseAsString.withDefault(""),
    to: parseAsString.withDefault(""),
  });

  const [moduleFilter, setModuleFilter] = React.useState<string>("all");

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["audit-logs", query.page, query.limit, query.from, query.to],
    queryFn: () =>
      adminService.getAuditLogs(token, {
        page: query.page,
        limit: query.limit,
        from: query.from || undefined,
        to: query.to || undefined,
      }),
    enabled: Boolean(token) && canReadAuditLogs,
  });

  const logs: AuditLog[] = React.useMemo(() => {
    return data?.data ?? (data as any)?.logs ?? (Array.isArray(data) ? data : []);
  }, [data]);

  const filteredLogs = React.useMemo(() => {
    if (moduleFilter === "all") return logs;
    return logs.filter((l) => (l.module || "").toLowerCase() === moduleFilter.toLowerCase());
  }, [logs, moduleFilter]);

  const totalLogsCount = data?.meta?.pagination?.total ?? logs.length;

  const criticalActionsCount = React.useMemo(() => {
    return logs.filter((l) => l.action === "delete" || l.action === "refund" || l.action?.includes("impersonate"))
      .length;
  }, [logs]);

  const uniqueActorsCount = React.useMemo(() => {
    return new Set(logs.map((l) => l.actorName || "System")).size;
  }, [logs]);

  return (
    <div className="space-y-4">
      <RecordHeader title="Activity log" count={data && totalLogsCount}>
        <DatePeriod
          label="Activity dates"
          from={query.from}
          to={query.to}
          onChange={(from, to) => setQuery({ from, to, page: 1 })}
        />
      </RecordHeader>
      {!!logs.length && (
        <RecordSummary
          scope="On this page"
          items={[
            ["Actions", logs.length],
            ["People", uniqueActorsCount],
            ["Sensitive actions", criticalActionsCount],
          ]}
        />
      )}
      <DataTable
        isLoading={isLoading}
        error={isError}
        data={filteredLogs}
        keyExtractor={(l) => l._id}
        totalItems={totalLogsCount}
        page={query.page}
        limit={query.limit}
        onPageChange={(p) => setQuery({ page: p })}
        onLimitChange={(l) => setQuery({ limit: l, page: 1 })}
        onRefetch={() => refetch()}
        emptyStateIcon={<ClipboardList className="h-12 w-12 text-muted/30" />}
        emptyStateText="No audit logs recorded for the selected date range."
        hasActiveFilters={moduleFilter !== "all"}
        onClearFilters={() => setModuleFilter("all")}
        filters={
          <OptionGroup
            label="Activity type"
            value={moduleFilter}
            onChange={setModuleFilter}
            options={[
              ["all", "All"],
              ["orders", "Orders"],
              ["products", "Products"],
              ["categories", "Categories"],
            ]}
          />
        }
        columns={[
          {
            key: "actor",
            header: "Operator / Actor",
            render: (l: AuditLog) => (
              <div className="flex items-center gap-2.5">
                <Avatar name={l.actorName ?? "System"} size="sm" />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-foreground truncate">{l.actorName || "System Automation"}</p>
                  {l.impersonatorName ? (
                    <p className="text-[10px] text-destructive font-semibold flex items-center gap-1 mt-0.5">
                      <AlertTriangle className="h-3 w-3" />
                      <span>via {l.impersonatorName}</span>
                    </p>
                  ) : (
                    <span className="text-[10px] text-muted-foreground font-mono">User Verified</span>
                  )}
                </div>
              </div>
            ),
          },
          {
            key: "module",
            header: "Target Module",
            render: (l: AuditLog) => {
              const Icon = MODULE_ICONS[(l.module || "").toLowerCase()] || Layers;
              return (
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-muted/60 text-foreground border border-border/60 capitalize">
                  <Icon className="h-3.5 w-3.5 text-primary" />
                  <span>{l.module || "General"}</span>
                </div>
              );
            },
          },
          {
            key: "action",
            header: "Action Taken",
            render: (l: AuditLog) => {
              const cfg = ACTION_CONFIG[l.action] || {
                label: l.action.replace(/_/g, " "),
                variant: "secondary" as const,
              };
              return (
                <Badge variant={cfg.variant} className="capitalize text-[11px] font-bold px-2 py-0.5">
                  {cfg.label}
                </Badge>
              );
            },
          },
          {
            key: "details",
            header: "Operation Details",
            render: (l: AuditLog) => (
              <div className="min-w-0 max-w-sm">
                <p className="text-xs font-medium text-foreground truncate">
                  {l.message || l.targetName || "System event logged"}
                </p>
                {l.targetType && (
                  <span className="text-[10px] font-mono text-muted-foreground block mt-0.5">
                    Target: {l.targetType} {l.targetName ? `(${l.targetName})` : ""}
                  </span>
                )}
              </div>
            ),
          },
          {
            key: "ip",
            header: "IP Origin",
            render: (l: AuditLog) => (
              <span className="text-xs font-mono text-muted-foreground bg-muted/40 px-2 py-0.5 rounded border border-border/40">
                {l.ip || "Localhost"}
              </span>
            ),
          },
          {
            key: "time",
            header: "Timestamp",
            render: (l: AuditLog) => (
              <div className="text-xs font-mono text-muted-foreground whitespace-nowrap flex items-center gap-1">
                <Clock className="h-3 w-3 text-muted-foreground" />
                <span>{new Date(l.createdAt).toLocaleString("en-IN")}</span>
              </div>
            ),
          },
        ]}
      />
    </div>
  );
}