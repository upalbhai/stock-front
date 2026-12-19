"use client";

import { useId, useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export function RecordHeader({ title, count, children }: { title: string; count?: number; children?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="min-w-0 text-xl font-semibold tracking-tight [overflow-wrap:anywhere] sm:text-2xl">
        {title}
        {count != null && (
          <span className="ml-2 align-middle text-sm font-normal tracking-normal text-muted-foreground">
            {count.toLocaleString("en-IN")}
          </span>
        )}
      </h1>
      {children && <div className="flex max-w-full flex-wrap items-center gap-2">{children}</div>}
    </header>
  );
}

export function RecordSummary({ items, scope }: { items: [string, ReactNode][]; scope?: string }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <section aria-label={scope ?? "Summary"} className="min-w-0 overflow-hidden rounded-xl border bg-card">
      {scope && (
        <>
          <h2 className="hidden px-4 pt-3 text-xs font-semibold text-muted-foreground sm:block">{scope}</h2>
          <button
            type="button"
            aria-expanded={open}
            aria-controls={id}
            onClick={() => setOpen(!open)}
            className="flex min-h-11 w-full flex-wrap items-center justify-between gap-x-2 gap-y-1 px-3 py-2 text-left text-sm sm:hidden"
          >
            <span className="text-muted-foreground">{scope}</span>
            <span className="flex items-center gap-2">
              {!open && (
                <span>
                  {items[0][0]} <strong className="font-semibold">{items[0][1]}</strong>
                </span>
              )}
              <ChevronDown className={cn("size-4 text-primary", open && "rotate-180")} />
            </span>
          </button>
        </>
      )}
      <dl
        id={id}
        className={cn(
          "grid grid-cols-2 gap-px bg-border",
          items.length === 3 ? "grid-cols-3" : "md:grid-cols-4",
          scope && !open && "max-sm:hidden",
        )}
      >
        {items.map(([label, value]) => (
          <div key={label} className={cn("flex min-w-0 flex-col bg-card px-3 py-3 sm:px-4", scope && "sm:pt-2")}>
            <dt className="text-sm text-muted-foreground [overflow-wrap:anywhere]">{label}</dt>
            <dd className="mt-0.5 text-base font-semibold tracking-tight tabular-nums [overflow-wrap:anywhere] sm:text-lg">
              {value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
