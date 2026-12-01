"use client";

import * as React from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/components/auth/auth-provider";
import { adminService } from "@/services/admin.service";
import { unwrapApiData } from "@/lib/api-client";
import { getErrorMessage } from "@/lib/error";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "react-hot-toast";
import {
  Server,
  HardDrive,
  Cpu,
  Activity,
  Database,
  Trash2,
  RefreshCw,
  ShieldCheck,
  Zap,
  FolderOpen,
  Container,
  Copy,
  Check,
  Loader2,
  Sparkles,
} from "lucide-react";

type CleanupAction =
  | "clear_redis_cache"
  | "clear_app_caches"
  | "purge_expired_auth"
  | "purge_old_notifications"
  | "purge_old_audit_logs"
  | "cleanup_orphan_uploads"
  | "cleanup_docker_unused"
  | "optimize_all_safe";

function formatBytes(bytes: number | undefined | null) {
  const b = Number(bytes || 0);
  if (b <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const idx = Math.min(Math.floor(Math.log(b) / Math.log(1024)), units.length - 1);
  return `${(b / Math.pow(1024, idx)).toFixed(idx === 0 ? 0 : 2)} ${units[idx]}`;
}

function formatDuration(seconds: number | undefined | null) {
  const s = Math.floor(Number(seconds || 0));
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (d > 0) return `${d}d ${h}h ${m}m`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m ${s % 60}s`;
}

function UsageBar({ percent, tone = "primary" }: { percent: number; tone?: "primary" | "warn" | "danger" }) {
  const clamped = Math.max(0, Math.min(100, percent || 0));
  const barColor =
    clamped >= 85 || tone === "danger"
      ? "bg-destructive"
      : clamped >= 70 || tone === "warn"
        ? "bg-amber-500"
        : "bg-primary";

  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
      <div
        className={`h-full transition-all duration-300 ${barColor}`}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}

const SAFE_SSH_COMMANDS = [
  {
    label: "Remove ONLY stopped stock-inventory containers",
    cmd: `docker container prune -f --filter "label=com.docker.compose.project=stock-inventory"`,
  },
  {
    label: "Remove ONLY untagged dangling (<none>) images (keeps denshe & account-management safe)",
    cmd: `docker image prune -f`,
  },
];

export default function AdminServerPage() {
  const { token, user } = useAuth();
  const qc = useQueryClient();
  const [autoRefresh, setAutoRefresh] = React.useState(false);
  const [runningAction, setRunningAction] = React.useState<CleanupAction | null>(null);
  const [copiedCmd, setCopiedCmd] = React.useState<string | null>(null);

  const isRestrictedAdmin =
    user?.role === "superadmin" &&
    Array.isArray(user?.customPermissions) &&
    user.customPermissions.length > 0;

  const { data, isLoading, isFetching, refetch, error } = useQuery({
    queryKey: ["admin-server-status"],
    queryFn: () => adminService.getServerStatus(token),
    enabled: Boolean(token) && !isRestrictedAdmin,
    refetchInterval: autoRefresh ? 10000 : false,
  });

  const handleCleanup = async (action: CleanupAction, confirmText?: string) => {
    if (!token || runningAction) return;
    if (confirmText && !window.confirm(confirmText)) return;

    setRunningAction(action);
    try {
      const res = await adminService.runServerCleanup(action, token);
      if ("queued" in res) return;
      const payload = unwrapApiData<{ outcome?: { summary?: string }; diagnostics?: any }>(res);
      toast.success(payload?.outcome?.summary || "Cleanup completed");
      if (payload?.diagnostics) {
        qc.setQueryData(["admin-server-status"], payload.diagnostics);
      } else {
        refetch();
      }
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setRunningAction(null);
    }
  };

  const handleCopy = async (cmd: string) => {
    try {
      await navigator.clipboard.writeText(cmd);
      setCopiedCmd(cmd);
      toast.success("Command copied");
      setTimeout(() => setCopiedCmd(null), 1500);
    } catch {
      // ignore clipboard errors
    }
  };

  if (isRestrictedAdmin) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center p-6">
        <div className="max-w-md rounded-2xl border border-border bg-card p-6 text-center space-y-2">
          <ShieldCheck className="mx-auto h-10 w-10 text-amber-600" />
          <h1 className="text-base font-bold text-foreground">Full Super Admin Required</h1>
          <p className="text-xs text-muted-foreground">
            Server diagnostics and cleanup controls are restricted to full super administrators.
          </p>
        </div>
      </div>
    );
  }

  const sys = data?.system;
  const disk = data?.disk;
  const uploads = data?.uploads;
  const redis = data?.redis;
  const db = data?.database;
  const docker = data?.docker;

  const heapPercent = sys?.process?.heapTotalBytes
    ? Math.round((sys.process.heapUsedBytes / sys.process.heapTotalBytes) * 1000) / 10
    : 0;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground flex items-center gap-2">
            <Server className="h-5 w-5 text-primary" />
            Server Performance & Storage Cleanup
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Live OS, Node.js, Disk, Redis, MongoDB & project-isolated Docker maintenance
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant={autoRefresh ? "default" : "outline"}
            size="sm"
            onClick={() => setAutoRefresh((v) => !v)}
            className="h-8 text-xs gap-1.5"
          >
            <Activity className={`h-3.5 w-3.5 ${autoRefresh ? "animate-pulse" : ""}`} />
            {autoRefresh ? "Live 10s ON" : "Auto-Refresh"}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={isFetching}
            className="h-8 text-xs gap-1.5"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={Boolean(runningAction) || isLoading}
            onClick={() =>
              handleCleanup(
                "optimize_all_safe",
                "Run safe one-click optimization? This clears Mini Hisab route cache, in-memory caches, expired sessions/OTPs, read notifications (>30d), and orphaned upload files. Running apps and sibling projects are untouched."
              )
            }
            className="h-8 text-xs gap-1.5"
          >
            {runningAction === "optimize_all_safe" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Zap className="h-3.5 w-3.5" />
            )}
            One-Click Safe Optimize
          </Button>
        </div>
      </div>

      {/* Multi-Project Safety Guarantee Banner */}
      <div className="flex items-start gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3.5 text-xs">
        <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600 mt-0.5" />
        <div className="space-y-0.5">
          <p className="font-bold text-foreground">
            Multi-Project VPS Safety Active
          </p>
          <p className="text-muted-foreground">
            Every cleanup tool is strictly scoped to <span className="font-semibold text-foreground">stock-inventory (Mini Hisab)</span> only (
            <code>cache:*</code> Redis keys, <code>stock-*</code> containers, dangling <code>&lt;none&gt;</code> images, and Mini Hisab uploads/collections). Sibling projects (<strong>denshe</strong> and <strong>account management</strong>) and database volumes are never altered.
          </p>
        </div>
      </div>

      {error ? (
        <div className="rounded-xl border border-destructive/40 bg-destructive/5 p-4 text-xs text-destructive">
          Failed to load server metrics: {getErrorMessage(error)}
        </div>
      ) : null}

      {isLoading ? (
        <div className="flex items-center justify-center py-16 text-sm text-muted-foreground gap-2">
          <Loader2 className="h-5 w-5 animate-spin" /> Inspecting server health...
        </div>
      ) : data ? (
        <>
          {/* Top KPI Grid: CPU, System RAM, Node Runtime, Disk */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-xl border border-border bg-card p-4 space-y-2.5 shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
                  <Cpu className="h-4 w-4 text-primary" /> CPU & Load Avg
                </span>
                <Badge variant="outline" className="text-[10px]">
                  {sys?.cpuCount || 0} vCPU
                </Badge>
              </div>
              <p className="text-2xl font-bold text-foreground">
                {sys?.loadAvg?.oneMin ?? 0}{" "}
                <span className="text-xs font-normal text-muted-foreground">
                  / {sys?.loadAvg?.fiveMin ?? 0} / {sys?.loadAvg?.fifteenMin ?? 0}
                </span>
              </p>
              <p className="text-[11px] text-muted-foreground truncate" title={sys?.cpuModel}>
                {sys?.hostname} • {sys?.platform}
              </p>
            </div>

            <div className="rounded-xl border border-border bg-card p-4 space-y-2.5 shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
                  <Activity className="h-4 w-4 text-primary" /> System RAM
                </span>
                <Badge variant="outline" className="text-[10px]">
                  {sys?.memory?.usedPercent ?? 0}%
                </Badge>
              </div>
              <p className="text-2xl font-bold text-foreground">
                {formatBytes(sys?.memory?.usedBytes)}{" "}
                <span className="text-xs font-normal text-muted-foreground">
                  / {formatBytes(sys?.memory?.totalBytes)}
                </span>
              </p>
              <UsageBar percent={sys?.memory?.usedPercent ?? 0} />
            </div>

            <div className="rounded-xl border border-border bg-card p-4 space-y-2.5 shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
                  <Sparkles className="h-4 w-4 text-primary" /> Node Runtime
                </span>
                <Badge variant="outline" className="text-[10px]">
                  Lag {sys?.process?.eventLoopLagMs ?? 0} ms
                </Badge>
              </div>
              <p className="text-2xl font-bold text-foreground">
                {formatBytes(sys?.process?.rssBytes)}{" "}
                <span className="text-xs font-normal text-muted-foreground">RSS</span>
              </p>
              <div className="space-y-1">
                <UsageBar percent={heapPercent} />
                <p className="text-[11px] text-muted-foreground">
                  Heap {formatBytes(sys?.process?.heapUsedBytes)} / {formatBytes(sys?.process?.heapTotalBytes)} • Up {formatDuration(sys?.process?.uptimeSeconds)}
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-border bg-card p-4 space-y-2.5 shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
                  <HardDrive className="h-4 w-4 text-primary" /> Disk Storage
                </span>
                <Badge variant="outline" className="text-[10px]">
                  {disk?.usedPercent ?? 0}%
                </Badge>
              </div>
              <p className="text-2xl font-bold text-foreground">
                {formatBytes(disk?.freeBytes)}{" "}
                <span className="text-xs font-normal text-muted-foreground">free</span>
              </p>
              <div className="space-y-1">
                <UsageBar percent={disk?.usedPercent ?? 0} />
                <p className="text-[11px] text-muted-foreground">
                  {formatBytes(disk?.usedBytes)} used of {formatBytes(disk?.totalBytes)}
                </p>
              </div>
            </div>
          </div>

          {/* Row 2: Caches & Uploads Storage */}
          <div className="grid gap-4 lg:grid-cols-2">
            {/* Redis & Application Caches */}
            <div className="rounded-xl border border-border bg-card p-4 space-y-4 shadow-2xs">
              <div className="flex items-center justify-between border-b border-border/80 pb-2.5">
                <div className="flex items-center gap-2">
                  <Zap className="h-4 w-4 text-primary" />
                  <h2 className="text-sm font-bold text-foreground">Redis & Application Caches</h2>
                </div>
                <Badge
                  className={
                    redis?.connected
                      ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20 text-[10px]"
                      : "bg-amber-500/10 text-amber-600 border-amber-500/20 text-[10px]"
                  }
                >
                  {redis?.connected ? "Redis Connected" : "Redis Offline"}
                </Badge>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-lg border border-border/70 bg-muted/20 p-3">
                  <p className="text-muted-foreground">Redis Memory Used</p>
                  <p className="mt-1 text-base font-bold text-foreground">
                    {redis?.usedMemoryHuman || "0 B"}
                  </p>
                </div>
                <div className="rounded-lg border border-border/70 bg-muted/20 p-3">
                  <p className="text-muted-foreground">API Route Cache Keys</p>
                  <p className="mt-1 text-base font-bold text-foreground">
                    {redis?.routeCacheKeys ?? 0} <span className="text-[11px] font-normal text-muted-foreground">(rate: {redis?.rateLimitKeys ?? 0})</span>
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={!redis?.connected || Boolean(runningAction)}
                  onClick={() => handleCleanup("clear_redis_cache")}
                  className="h-8 text-xs gap-1.5"
                >
                  {runningAction === "clear_redis_cache" ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Trash2 className="h-3.5 w-3.5" />
                  )}
                  Clear Route Cache (cache:*)
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={Boolean(runningAction)}
                  onClick={() => handleCleanup("clear_app_caches")}
                  className="h-8 text-xs gap-1.5"
                >
                  {runningAction === "clear_app_caches" ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <RefreshCw className="h-3.5 w-3.5" />
                  )}
                  Flush App & Hisab AI Caches
                </Button>
              </div>
            </div>

            {/* File Uploads & Orphaned Media */}
            <div className="rounded-xl border border-border bg-card p-4 space-y-4 shadow-2xs">
              <div className="flex items-center justify-between border-b border-border/80 pb-2.5">
                <div className="flex items-center gap-2">
                  <FolderOpen className="h-4 w-4 text-primary" />
                  <h2 className="text-sm font-bold text-foreground">Uploads & Orphan Files</h2>
                </div>
                <Badge variant="outline" className="text-[10px]">
                  {uploads?.totalFiles ?? 0} files ({formatBytes(uploads?.totalBytes)})
                </Badge>
              </div>

              <div className="space-y-2 text-xs">
                {(uploads?.folders || []).map((f: any) => (
                  <div
                    key={f.key}
                    className="flex items-center justify-between rounded-lg border border-border/60 bg-muted/20 px-3 py-2"
                  >
                    <div>
                      <p className="font-semibold text-foreground">{f.label}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {f.fileCount} files • {formatBytes(f.totalBytes)}
                      </p>
                    </div>
                    <Badge
                      variant="outline"
                      className={
                        f.orphanCount > 0
                          ? "border-amber-500/40 bg-amber-500/10 text-amber-600 text-[10px]"
                          : "text-[10px]"
                      }
                    >
                      {f.orphanCount} orphan ({formatBytes(f.orphanBytes)})
                    </Badge>
                  </div>
                ))}
              </div>

              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={(uploads?.orphanCount ?? 0) === 0 || Boolean(runningAction)}
                onClick={() =>
                  handleCleanup(
                    "cleanup_orphan_uploads",
                    `Delete ${uploads?.orphanCount ?? 0} unreferenced upload files (${formatBytes(uploads?.orphanBytes)})? Referenced blog images and manual payment screenshots will be kept.`
                  )
                }
                className="h-8 text-xs gap-1.5"
              >
                {runningAction === "cleanup_orphan_uploads" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Trash2 className="h-3.5 w-3.5" />
                )}
                Clean {uploads?.orphanCount ?? 0} Orphan Files
              </Button>
            </div>
          </div>

          {/* Row 3: MongoDB Health + Project-Scoped Docker */}
          <div className="grid gap-4 lg:grid-cols-2">
            {/* MongoDB Storage & Stale Document Pruning */}
            <div className="rounded-xl border border-border bg-card p-4 space-y-4 shadow-2xs">
              <div className="flex items-center justify-between border-b border-border/80 pb-2.5">
                <div className="flex items-center gap-2">
                  <Database className="h-4 w-4 text-primary" />
                  <h2 className="text-sm font-bold text-foreground">MongoDB Storage & Retention</h2>
                </div>
                <Badge variant="outline" className="text-[10px]">
                  Data {formatBytes(db?.dataSize)} • Index {formatBytes(db?.indexSize)}
                </Badge>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="flex items-center justify-between rounded-lg border border-border/60 bg-muted/20 p-2.5">
                  <div>
                    <p className="font-semibold text-foreground">Expired Sessions & OTPs</p>
                    <p className="text-[11px] text-muted-foreground">
                      {(db?.reclaimable?.expiredSessions ?? 0) + (db?.reclaimable?.staleOtps ?? 0)} stale records
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={
                      (db?.reclaimable?.expiredSessions ?? 0) + (db?.reclaimable?.staleOtps ?? 0) === 0 ||
                      Boolean(runningAction)
                    }
                    onClick={() => handleCleanup("purge_expired_auth")}
                    className="h-7 px-2 text-[11px]"
                  >
                    Purge
                  </Button>
                </div>

                <div className="flex items-center justify-between rounded-lg border border-border/60 bg-muted/20 p-2.5">
                  <div>
                    <p className="font-semibold text-foreground">Read Alerts (&gt;30d)</p>
                    <p className="text-[11px] text-muted-foreground">
                      {db?.reclaimable?.oldReadNotifications ?? 0} notifications
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={(db?.reclaimable?.oldReadNotifications ?? 0) === 0 || Boolean(runningAction)}
                    onClick={() => handleCleanup("purge_old_notifications")}
                    className="h-7 px-2 text-[11px]"
                  >
                    Purge
                  </Button>
                </div>
              </div>

              <div className="flex items-center justify-between rounded-lg border border-border/60 bg-muted/20 p-2.5 text-xs">
                <div>
                  <p className="font-semibold text-foreground">Audit Logs Older Than 90 Days</p>
                  <p className="text-[11px] text-muted-foreground">
                    {db?.reclaimable?.oldAuditLogs ?? 0} historical entries
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={(db?.reclaimable?.oldAuditLogs ?? 0) === 0 || Boolean(runningAction)}
                  onClick={() =>
                    handleCleanup(
                      "purge_old_audit_logs",
                      `Delete ${db?.reclaimable?.oldAuditLogs ?? 0} AuditLog entries older than 90 days?`
                    )
                  }
                  className="h-7 px-2.5 text-[11px]"
                >
                  Purge &gt;90d
                </Button>
              </div>

              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold text-muted-foreground">Top Collections</p>
                <div className="flex flex-wrap gap-1.5">
                  {(db?.topCollections || []).map((c: any) => (
                    <Badge key={c.name} variant="outline" className="text-[10px] font-mono">
                      {c.name}: {c.count}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>

            {/* Project-Scoped Docker Containers & Safe Cleanup */}
            <div className="rounded-xl border border-border bg-card p-4 space-y-4 shadow-2xs">
              <div className="flex items-center justify-between border-b border-border/80 pb-2.5">
                <div className="flex items-center gap-2">
                  <Container className="h-4 w-4 text-primary" />
                  <h2 className="text-sm font-bold text-foreground">
                    Docker (stock-inventory Only)
                  </h2>
                </div>
                <Badge variant="outline" className="text-[10px]">
                  {docker?.available
                    ? `${docker.otherProjectsProtectedCount} sibling containers protected`
                    : "Socket Isolated"}
                </Badge>
              </div>

              {docker?.available ? (
                <div className="space-y-3 text-xs">
                  <div className="max-h-40 space-y-1.5 overflow-y-auto">
                    {(docker.stockContainers || []).map((c: any) => (
                      <div
                        key={c.id}
                        className="flex items-center justify-between rounded-lg border border-border/60 bg-muted/20 px-3 py-1.5"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-foreground">{c.name}</p>
                          <p className="truncate text-[10px] text-muted-foreground">{c.image}</p>
                        </div>
                        <Badge
                          className={
                            c.state === "running"
                              ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20 text-[10px]"
                              : "bg-amber-500/10 text-amber-600 border-amber-500/20 text-[10px]"
                          }
                        >
                          {c.state}
                        </Badge>
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center justify-between rounded-lg border border-border/60 bg-muted/20 p-2.5">
                    <div>
                      <p className="font-semibold text-foreground">
                        {docker.stoppedStockCount} stopped stock containers • {docker.danglingImagesCount} dangling (&lt;none&gt;) images
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        Reclaimable dangling layers: {formatBytes(docker.danglingImagesBytes)}
                      </p>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={
                        (docker.stoppedStockCount === 0 && docker.danglingImagesCount === 0) ||
                        Boolean(runningAction)
                      }
                      onClick={() =>
                        handleCleanup(
                          "cleanup_docker_unused",
                          "Remove stopped stock-inventory containers and dangling (<none>) images? Running services, volumes, and sibling projects (denshe, account management) will NOT be touched."
                        )
                      }
                      className="h-8 text-xs gap-1.5"
                    >
                      {runningAction === "cleanup_docker_unused" ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="h-3.5 w-3.5" />
                      )}
                      Clean Unused
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3 text-xs">
                  <p className="text-muted-foreground leading-relaxed">
                    {docker?.reason || "Docker socket is isolated."} Because <strong>denshe</strong> and{" "}
                    <strong>account management</strong> share this VPS, avoid running <code>docker system prune -a</code>. Use these project-safe commands over SSH:
                  </p>
                  <div className="space-y-2">
                    {SAFE_SSH_COMMANDS.map((item) => (
                      <div
                        key={item.cmd}
                        className="rounded-lg border border-border/70 bg-muted/30 p-2.5 space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-semibold text-foreground">{item.label}</span>
                          <button
                            type="button"
                            onClick={() => handleCopy(item.cmd)}
                            className="cursor-pointer rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                            title="Copy command"
                          >
                            {copiedCmd === item.cmd ? (
                              <Check className="h-3.5 w-3.5 text-emerald-500" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                        <code className="block break-all text-[10px] text-muted-foreground font-mono">
                          {item.cmd}
                        </code>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
