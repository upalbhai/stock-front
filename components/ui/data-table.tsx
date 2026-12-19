"use client";

import React, { useState, useEffect, useRef } from "react";
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, RefreshCw, ChevronDown, SlidersHorizontal, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Pagination } from "./pagination";
import { Skeleton } from "@/components/ui/skeleton";

export interface ColumnDef<T> {
  mobile?: "primary" | "summary" | "details" | "actions";
  header: React.ReactNode | string;
  id?: string;
  key?: string; // Legacy compatibility
  accessorKey?: keyof T;
  render?: (row: T) => React.ReactNode;
  className?: string; // Legacy compatibility
}

export interface DataTableProps<T> {
  columns: ColumnDef<T>[];
  data: T[];

  // Legacy compatibility props
  loading?: boolean;
  keyExtractor?: (row: T) => string;
  emptyMessage?: string;
  className?: string;
  error?: boolean;
  errorMessage?: string;

  // New features props
  isLoading?: boolean;
  totalItems?: number;
  page?: number;
  limit?: number;
  onPageChange?: (page: number) => void;
  searchQuery?: string;
  onSearchChange?: (search: string) => void;
  onLimitChange?: (limit: number) => void;
  onRefetch?: () => void;
  refetchIntervalSeconds?: number;
  placeholderText?: string;
  emptyStateText?: string;
  emptyStateIcon?: string | React.ReactNode;
  hidePagination?: boolean;
  onRowClick?: (row: T) => void;
  filters?: React.ReactNode;
  headerActions?: React.ReactNode;
  renderSubComponent?: (row: T) => React.ReactNode;
  expandable?: boolean;
  title?: string;
  description?: string;
  hasActiveFilters?: boolean;
  onClearFilters?: () => void;
}

export function DataTable<T>({
  columns,
  data = [],
  loading,
  keyExtractor,
  emptyMessage = "No records found.",
  className,
  error,
  errorMessage,

  isLoading: newIsLoading,
  totalItems = data.length,
  page = 1,
  limit = 10,
  onPageChange,
  onLimitChange,
  searchQuery = "",
  onSearchChange,
  onRefetch,
  refetchIntervalSeconds = 15,
  placeholderText = "Search...",
  emptyStateText,
  emptyStateIcon,
  hidePagination: newHidePagination,
  onRowClick,
  filters,
  headerActions,
  renderSubComponent,
  expandable = false,
  title,
  description,
  hasActiveFilters = false,
  onClearFilters,
}: DataTableProps<T>) {
  const busy = newIsLoading ?? loading;
  const rows = Array.isArray(data) ? data : [];
  const [localSearch, setLocalSearch] = useState(searchQuery);
  const [countdown, setCountdown] = useState(0);
  const [showFilters, setShowFilters] = useState(false);
  const [expanded, setExpanded] = useState<Set<React.Key>>(new Set());
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const container = useRef<HTMLDivElement>(null);
  const tableMinWidth = columns.length <= 3 ? 460 : columns.length <= 5 ? 700 : 880;
  const [layout, setLayout] = useState<{
    mode: "phone" | "tablet" | "desktop";
    narrowFields: boolean;
  }>({ mode: "phone", narrowFields: true });

  useEffect(() => {
    const element = container.current;
    if (!element) return;

    const applyWidth = (width: number) => {
      const mode = width >= tableMinWidth ? "desktop" : width >= 560 ? "tablet" : "phone";
      const narrowFields = width < 380;
      setLayout((current) =>
        current.mode === mode && current.narrowFields === narrowFields
          ? current
          : { mode, narrowFields },
      );
    };

    // Measure immediately to avoid flashing cards on desktop, then follow container resizes.
    applyWidth(element.getBoundingClientRect().width);
    const observer = new ResizeObserver(([entry]) => applyWidth(entry.contentRect.width));
    observer.observe(element);
    return () => observer.disconnect();
  }, [tableMinWidth]);

  const compact = layout.mode !== "desktop";
  const isPhone = layout.mode === "phone";
  const isTablet = layout.mode === "tablet";

  useEffect(() => {
    setLocalSearch(searchQuery);
    return () => clearTimeout(timer.current);
  }, [searchQuery]);

  useEffect(() => {
    if (!countdown) return;
    const id = setTimeout(() => setCountdown((value) => value - 1), 1000);
    return () => clearTimeout(id);
  }, [countdown]);

  function search(value: string) {
    clearTimeout(timer.current);
    setLocalSearch(value);
    const apply = () => {
      onSearchChange?.(value);
      onPageChange?.(1);
    };
    if (value) timer.current = setTimeout(apply, 350);
    else apply();
  }

  function toggle(key: React.Key) {
    setExpanded((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  const fields = columns.map((column, index) => {
    const key = column.key ?? column.id ?? column.accessorKey?.toString() ?? String(index);
    const action = key === "actions" || column.header === "Actions" || column.header === "";
    const mobile =
      column.mobile ??
      (action ? "actions" : index === 0 ? "primary" : index <= 2 || columns.length <= 5 ? "summary" : "details");
    const render = (row: T) =>
      column.render ? column.render(row) : String(row[column.accessorKey ?? (key as keyof T)] ?? "");
    return { ...column, key, mobile, render };
  });
  const primary = fields.filter((f) => f.mobile === "primary");
  const summary = fields.filter((f) => f.mobile === "summary");
  const details = fields.filter((f) => f.mobile === "details");
  const actions = fields.filter((f) => f.mobile === "actions");
  const expandableRow = expandable && renderSubComponent;
  const rowKey = (row: T, index: number) =>
    keyExtractor?.(row) ?? (row as { _id?: string })._id ?? `${page}-${index}`;
  const clear = hasActiveFilters && onClearFilters && (
    <Button
      type="button"
      variant="ghost"
      onClick={onClearFilters}
      className={cn("text-primary", isPhone && "min-h-11")}
    >
      Clear filters
    </Button>
  );
  const pages = Math.max(1, Math.ceil(totalItems / Math.max(limit, 1)));
  const first = (page - 1) * limit;
  const changePage = (value: number) => {
    onPageChange?.(value);
    if ((container.current?.getBoundingClientRect().top ?? 0) < 0)
      container.current?.scrollIntoView({ block: "start" });
  };

  return (
    <div
      ref={container}
      aria-busy={busy}
      className={cn("w-full min-w-0 scroll-mt-3 rounded-xl border bg-card text-sm", className)}
    >
      {(title || description || onSearchChange || onRefetch || filters || headerActions) && (
        <div className="space-y-3 border-b p-3 sm:p-4 print:break-after-avoid print:py-1">
          {(title || description) && (
            <div>
              {title && <h2 className="text-base font-semibold">{title}</h2>}
              {description && <p className="text-muted-foreground">{description}</p>}
            </div>
          )}
          <div className="flex flex-wrap items-center gap-2 empty:hidden">
            {onSearchChange && (
              <div className={cn("relative min-w-0", isPhone ? "w-full" : "flex-1 basis-48")}>
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                />
                <Input
                  aria-label={placeholderText}
                  placeholder={isPhone && placeholderText.length > 26 ? "Search..." : placeholderText}
                  value={localSearch}
                  onChange={(e) => search(e.target.value)}
                  className={cn("pl-9", isPhone && "min-h-11", localSearch && "pr-11")}
                />
                {localSearch && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => search("")}
                    className="absolute inset-y-0 right-0 grid w-11 cursor-pointer place-items-center text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-r-lg"
                  >
                    <X aria-hidden="true" className="size-4" />
                  </button>
                )}
              </div>
            )}
            <div className={cn("flex flex-wrap items-center gap-2 empty:hidden", isPhone && "w-full")}>
              {filters && (
                <Button
                  type="button"
                  variant={hasActiveFilters ? "secondary" : "outline"}
                  aria-label={hasActiveFilters ? "Filters applied" : "Filters"}
                  aria-expanded={showFilters}
                  onClick={() => setShowFilters(!showFilters)}
                  className={cn(
                    "gap-2",
                    isPhone && "min-h-11 px-3",
                    hasActiveFilters && "border-primary text-primary",
                  )}
                >
                  <SlidersHorizontal aria-hidden="true" className="size-4" />
                  <span>Filters</span>
                  {hasActiveFilters && <span aria-hidden="true" className="size-2 rounded-full bg-primary" />}
                </Button>
              )}
              {clear}
              {onRefetch && (
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  title="Refresh"
                  aria-label="Refresh"
                  disabled={busy || countdown > 0}
                  onClick={() => {
                    onRefetch();
                    setCountdown(Math.max(0, refetchIntervalSeconds));
                  }}
                  className={cn(isPhone && "min-h-11 min-w-11")}
                >
                  {countdown ? (
                    <span className="text-xs tabular-nums">{countdown}s</span>
                  ) : (
                    <RefreshCw aria-hidden="true" className="size-4" />
                  )}
                </Button>
              )}
              {headerActions && (
                <div className={cn("flex flex-wrap items-center gap-2", isPhone && "ml-auto [&>*]:min-h-11")}>
                  {headerActions}
                </div>
              )}
            </div>
          </div>
          {showFilters && (
            <div
              className={cn(
                "flex gap-3 border-t pt-3 [&>*]:min-w-0 [&>*]:max-w-full",
                isPhone ? "flex-col items-stretch" : "flex-wrap items-end",
              )}
            >
              {filters}
            </div>
          )}
        </div>
      )}
      {error ? (
        <div role="alert" className="space-y-3 px-4 py-10 text-center">
          <p>{errorMessage || "Could not load records."}</p>
          {onRefetch && (
            <Button type="button" variant="outline" onClick={onRefetch} className={cn(isPhone && "min-h-11")}>
              Try again
            </Button>
          )}
        </div>
      ) : busy ? (
        <div
          role="status"
          className={cn(
            "p-3 sm:p-4",
            isTablet ? "grid grid-cols-2 gap-3" : "space-y-3",
          )}
        >
          <span className="sr-only">Loading records</span>
          {[1, 2, 3, ...(isTablet ? [4] : [])].map((i) => (
            <Skeleton key={i} className={compact ? "h-24 rounded-lg" : "h-12"} />
          ))}
        </div>
      ) : !rows.length ? (
        <div
          role="status"
          className="flex flex-col items-center justify-center gap-2 px-4 py-12 text-center text-muted-foreground"
        >
          {typeof emptyStateIcon !== "string" && emptyStateIcon}
          <p className="max-w-sm">{emptyStateText ?? emptyMessage}</p>
          {searchQuery && onSearchChange && (
            <Button
              type="button"
              variant="outline"
              onClick={() => search("")}
              className={cn("mt-1", isPhone && "min-h-11")}
            >
              Clear search
            </Button>
          )}
        </div>
      ) : compact ? (
        <ul
          className={cn(
            isTablet
              ? rows.length === 1
                ? "grid grid-cols-1 gap-3 p-3"
                : "grid grid-cols-2 items-start gap-3 p-3"
              : "divide-y",
          )}
        >
          {rows.map((row, index) => {
            const key = rowKey(row, index);
            const open = expanded.has(key);
            const pairs = (cols: typeof fields) => (
              <dl
                className={cn(
                  "grid gap-x-3 gap-y-2.5",
                  layout.narrowFields ? "grid-cols-1" : "grid-cols-2",
                )}
              >
                {cols.map((field) => (
                  <div key={field.key} className="min-w-0">
                    <dt className="mb-0.5 text-xs font-medium text-muted-foreground">{field.header}</dt>
                    <dd className="min-w-0 break-words [&>*]:max-w-full">{field.render(row)}</dd>
                  </div>
                ))}
              </dl>
            );
            return (
              <li
                key={key}
                tabIndex={onRowClick ? 0 : undefined}
                onKeyDown={
                  onRowClick
                    ? (event) => {
                        if (event.target === event.currentTarget && (event.key === "Enter" || event.key === " ")) {
                          event.preventDefault();
                          onRowClick(row);
                        }
                      }
                    : undefined
                }
                className={cn(
                  "min-w-0 space-y-2.5 p-3 [overflow-wrap:anywhere] sm:p-4",
                  isTablet && "rounded-lg border bg-background",
                  isTablet && open && "col-span-2",
                  onRowClick &&
                    "cursor-pointer transition-colors hover:bg-muted/30 active:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                )}
                onClick={() => onRowClick?.(row)}
              >
                {primary.map((field) => (
                  <div className="min-w-0 font-medium [&>*]:max-w-full" key={field.key}>
                    {field.render(row)}
                  </div>
                ))}
                {summary.length > 0 && pairs(summary)}
                {open && details.length > 0 && (
                  <div className="border-t border-border/50 pt-2.5">{pairs(details)}</div>
                )}
                {(!!details.length || expandableRow || !!actions.length) && (
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/50 pt-2.5">
                    {(!!details.length || expandableRow) && (
                      <Button
                        type="button"
                        variant="ghost"
                        aria-expanded={open}
                        onClick={(event) => {
                          event.stopPropagation();
                          toggle(key);
                        }}
                        className={cn("-ml-2 gap-1 px-2 text-primary", isPhone && "min-h-11")}
                      >
                        {open ? "Hide details" : "Details"}
                        <ChevronDown
                          aria-hidden="true"
                          className={cn("size-4 transition-transform", open && "rotate-180")}
                        />
                      </Button>
                    )}
                    {actions.map((field) => (
                      <div
                        key={field.key}
                        className="ml-auto flex max-w-full flex-wrap items-center justify-end gap-2 [&>div]:flex-wrap [&>div]:gap-2 [&>div]:pr-0"
                      >
                        {field.render(row)}
                      </div>
                    ))}
                  </div>
                )}
                {open && expandableRow && (
                  <div className="overflow-x-auto rounded-lg border bg-muted/20 p-2">
                    {expandableRow(row)}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <Table>
          <TableHeader className="bg-muted/60">
            <TableRow>
              {expandableRow && <TableHead aria-label="Details" className="w-12" />}
              {fields.map((f) => (
                <TableHead
                  scope="col"
                  key={f.key}
                  className={cn("px-3 text-xs text-muted-foreground first:pl-4 last:pr-4", f.className)}
                >
                  {f.header || <span className="sr-only">Actions</span>}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row, index) => {
              const key = rowKey(row, index);
              const open = expanded.has(key);
              return (
                <React.Fragment key={key}>
                  <TableRow
                    tabIndex={onRowClick ? 0 : undefined}
                    onKeyDown={
                      onRowClick
                        ? (event) => {
                            if (event.target === event.currentTarget && (event.key === "Enter" || event.key === " ")) {
                              event.preventDefault();
                              onRowClick(row);
                            }
                          }
                        : undefined
                    }
                    className={cn(
                      onRowClick &&
                        "cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                    )}
                    onClick={() => onRowClick?.(row)}
                  >
                    {expandableRow && (
                      <TableCell>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={open ? "Hide details" : "Show details"}
                          aria-expanded={open}
                          onClick={(event) => {
                            event.stopPropagation();
                            toggle(key);
                          }}
                        >
                          <ChevronDown
                            aria-hidden="true"
                            className={cn("size-4 transition-transform", open && "rotate-180")}
                          />
                        </Button>
                      </TableCell>
                    )}
                    {fields.map((f) => (
                      <TableCell
                        key={f.key}
                        className={cn("whitespace-normal px-3 py-3 first:pl-4 last:pr-4", f.className)}
                      >
                        {f.render(row)}
                      </TableCell>
                    ))}
                  </TableRow>
                  {open && expandableRow && (
                    <TableRow>
                      <TableCell colSpan={fields.length + 1} className="p-0">
                        {expandableRow(row)}
                      </TableCell>
                    </TableRow>
                  )}
                </React.Fragment>
              );
            })}
          </TableBody>
        </Table>
      )}
      {!(newHidePagination ?? !onPageChange) && !error && (
        <div
          className={cn(
            "flex gap-2 border-t px-3 py-3 text-sm text-muted-foreground sm:px-4 sm:py-2",
            isPhone ? "flex-col items-center" : "flex-wrap items-center justify-between",
          )}
        >
          <span aria-live="polite" className="tabular-nums">
            {rows.length ? `${first + 1}–${first + rows.length} of ${totalItems}` : "0 results"}
          </span>
          <Pagination
            page={page}
            pageSize={limit}
            totalPages={pages}
            onPageChange={changePage}
            disabled={busy}
            onPageSizeChange={
              onLimitChange &&
              ((size) => {
                onLimitChange(size);
                changePage(1);
              })
            }
          />
        </div>
      )}
    </div>
  );
}
