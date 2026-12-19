"use client";

import { useEffect, useRef, useState } from "react";
import { Popover } from "radix-ui";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

type Option = { _id?: string; id?: string; name?: string; label?: string; [k: string]: any };

type LoadOptionsResult = {
  data: Option[];
  meta?: { pagination?: { page: number; limit: number; total: number; totalPages: number } };
};

type Props = {
  id?: string;
  value?: Option | Option[] | null;
  onChange?: (val: Option | Option[] | null) => void;
  loadOptions: (params: { page: number; limit: number; search?: string }) => Promise<LoadOptionsResult>;
  multi?: boolean;
  searchable?: boolean;
  pageSize?: number;
  placeholder?: string;
  creatable?: boolean;
  className?: string;
  idKey?: string;
  labelKey?: string;
};

export default function AsyncSelect({
  id,
  value,
  onChange,
  loadOptions,
  multi = false,
  searchable = true,
  pageSize = 50,
  placeholder = "Select...",
  creatable = false,
  className = "",
  idKey = "_id",
  labelKey = "name",
}: Props) {
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Option[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  const listEndRef = useRef<HTMLDivElement | null>(null);
  const cacheRef = useRef<Record<string, { items: Option[]; hasMore: boolean; page: number }>>({});

  useEffect(() => {
    if (!open && search !== "") {
      setSearch("");
      setDebouncedSearch("");
    }
  }, [open, search]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    if (!open) return;
    const cached = cacheRef.current[debouncedSearch];
    if (cached) {
      setLoading(false);
      setFailed(false);
      setItems(cached.items);
      setPage(cached.page);
      setHasMore(cached.hasMore);
    } else {
      setItems([]);
      setPage(1);
      setHasMore(true);
    }
  }, [debouncedSearch, open]);

  useEffect(() => {
    let mounted = true;
    async function fetchPage() {
      const cached = cacheRef.current[debouncedSearch];
      if (cached && cached.page >= page && cached.items.length > 0) return;
      if (page !== 1 && !hasMore) return;

      setLoading(true);
      setFailed(false);
      try {
        const res = await loadOptions({ page, limit: pageSize, search: debouncedSearch });
        if (!mounted) return;
        const newItems = res.data.map((d: any) => ({
          ...d,
          id: d[idKey] ?? d.id,
          label: d[labelKey] ?? d.name ?? d.label,
        }));

        const totalPages = res.meta?.pagination?.totalPages ?? (res.data.length < pageSize ? page : page + 1);
        const more = page < totalPages;

        setItems((s) => {
          const finalItems = page === 1 ? newItems : [...s, ...newItems];
          cacheRef.current[debouncedSearch] = { items: finalItems, page, hasMore: more };
          return finalItems;
        });

        setHasMore(more);
      } catch {
        if (mounted) setFailed(true);
      } finally {
        if (mounted) setLoading(false);
      }
    }
    if (open) fetchPage();
    return () => {
      mounted = false;
    };
  }, [page, debouncedSearch, open]);

  useEffect(() => {
    const el = listEndRef.current;
    if (!el) return;
    const obs = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting && hasMore && !loading && !failed && items.length > 0) {
          setPage((p) => p + 1);
        }
      });
    });
    obs.observe(el);
    return () => obs.disconnect();
  }, [open, hasMore, loading, failed, items.length]);

  const isSelected = (opt: Option) => {
    if (multi) {
      return Array.isArray(value) && (value as Option[]).some((v) => (v.id ?? v._id) === (opt.id ?? opt._id));
    }
    return (value && ((value as any).id ?? (value as any)._id) === (opt.id ?? opt._id)) ?? false;
  };

  function handleSelect(opt: Option) {
    if (multi) {
      const arr = Array.isArray(value) ? [...(value as Option[])] : [];
      const exists = arr.findIndex((a) => (a.id ?? a._id) === (opt.id ?? opt._id));
      if (exists >= 0) arr.splice(exists, 1);
      else arr.push(opt);
      onChange?.(arr);
    } else {
      onChange?.(opt);
      setOpen(false);
    }
  }

  async function handleCreateLabel(label: string) {
    if (!creatable) return;
    const newOpt: Option = { id: `new_${Date.now()}`, label, name: label };
    setItems((s) => [newOpt, ...s]);
    if (multi) {
      const arr = Array.isArray(value) ? [...(value as Option[])] : [];
      arr.push(newOpt);
      onChange?.(arr);
    } else {
      onChange?.(newOpt);
      setOpen(false);
    }
  }

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger
        id={id}
        type="button"
        className={cn(
          "flex min-h-11 w-full items-center justify-between gap-2 rounded-lg border border-input bg-card px-3 text-left text-sm sm:min-h-10",
          className,
        )}
      >
        <span className="min-w-0 truncate">
          {(Array.isArray(value) ? value : value ? [value] : [])
            .map((option) => option[labelKey] ?? option.label)
            .join(", ") || <span className="text-muted-foreground">{placeholder}</span>}
        </span>
        <ChevronDown aria-hidden className="size-4 shrink-0 text-muted-foreground" />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="start"
          aria-label={placeholder}
          sideOffset={4}
          collisionPadding={10}
          className="z-[60] max-h-[min(20rem,var(--radix-popover-content-available-height))] w-[var(--radix-popover-trigger-width)] min-w-48 overflow-y-auto overscroll-contain rounded-lg border bg-popover p-1 text-sm text-popover-foreground shadow-lg"
          onKeyDown={(e) => {
            if (!["ArrowDown", "ArrowUp"].includes(e.key)) return;
            e.preventDefault();
            const options = Array.from(e.currentTarget.querySelectorAll<HTMLElement>("input,button"));
            const index = options.indexOf(document.activeElement as HTMLElement);
            options[index + (e.key === "ArrowUp" ? -1 : 1)]?.focus();
          }}
        >
          {searchable && (
            <div className="sticky top-0 bg-popover p-1">
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label={"Search " + placeholder}
                placeholder="Search"
                className="min-h-11 w-full rounded-lg border bg-card px-3 text-base sm:min-h-9 sm:text-sm"
              />
            </div>
          )}
          {items.map((opt) => (
            <button
              type="button"
              key={opt.id ?? opt._id}
              aria-pressed={!!isSelected(opt)}
              onClick={() => handleSelect(opt)}
              className="flex min-h-11 w-full items-center justify-between gap-2 rounded-md px-3 py-2 text-left hover:bg-muted focus-visible:bg-muted aria-pressed:text-primary sm:min-h-9"
            >
              <span className="[overflow-wrap:anywhere]">{opt[labelKey] ?? opt.label}</span>
              {isSelected(opt) && <Check aria-hidden className="size-4 shrink-0" />}
            </button>
          ))}
          {creatable &&
            search.trim() &&
            !items.some((i) => String(i[labelKey] ?? i.label).toLowerCase() === search.toLowerCase()) && (
              <button
                type="button"
                onClick={() => handleCreateLabel(search.trim())}
                className="min-h-11 w-full rounded-lg bg-primary px-3 text-primary-foreground"
              >
                Create “{search}”
              </button>
            )}
          <div ref={listEndRef} className="h-px" />
          <div role="status" className="text-center text-sm text-muted-foreground empty:hidden">
            {loading
              ? "Loading…"
              : failed
                ? "Could not load choices. Reopen to retry."
                : !items.length
                  ? "No results"
                  : null}
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
