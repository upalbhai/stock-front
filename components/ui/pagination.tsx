"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "./button";
import { Select } from "./select";
import { cn } from "@/lib/utils";

type PaginationProps = {
  page: number;
  totalPages: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
  pageSizeOptions?: number[];
  className?: string;
  showJump?: boolean;
  disabled?: boolean;
};

export function Pagination({
  page,
  totalPages,
  pageSize,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [10, 25, 50, 100],
  className,
  showJump = true,
  disabled,
}: PaginationProps) {
  const pages = Math.max(1, totalPages);
  const field =
    "min-h-11 rounded-lg border bg-card px-2 text-center text-base text-foreground sm:min-h-9 sm:text-sm";
  return (
    <nav
      aria-label="Pagination"
      className={cn(
        "flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-sm text-muted-foreground",
        className,
      )}
    >
      {onPageSizeChange && (
        <div className="flex items-center gap-2">
          <span>Per page</span>
          <Select
            className="min-h-11 sm:min-h-9 w-[4.5rem]"
            disabled={disabled}
            value={String(pageSize)}
            onValueChange={(value) => onPageSizeChange(Number(value))}
            options={Array.from(new Set([...pageSizeOptions, pageSize]))
              .sort((a, b) => a - b)
              .map((n) => ({ value: String(n), label: String(n) }))}
          />
        </div>
      )}
      {(pages > 1 || page > 1) && (
        <div className="flex items-center gap-2 tabular-nums">
          <Button
            type="button"
            variant="outline"
            size="icon"
            disabled={disabled || page <= 1}
            onClick={() => onPageChange(Math.max(1, Math.min(page - 1, pages)))}
            aria-label="Previous page"
          >
            <ChevronLeft />
          </Button>
          {showJump ? (
            <label className="flex items-center gap-1.5">
              Page
              <input
                key={page}
                className={cn(field, "w-14")}
                type="text"
                inputMode="numeric"
                defaultValue={page}
                disabled={disabled}
                onFocus={(e) => e.currentTarget.select()}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    e.currentTarget.blur();
                  }
                  if (e.key === "Escape") {
                    e.currentTarget.value = String(page);
                    e.currentTarget.blur();
                  }
                }}
                onBlur={(e) => {
                  const value = Number(e.target.value);
                  e.target.value = String(page);
                  if (Number.isInteger(value) && value > 0 && value !== page) onPageChange(Math.min(value, pages));
                }}
              />
              of {pages}
            </label>
          ) : (
            <span>
              Page {page} of {pages}
            </span>
          )}
          <Button
            type="button"
            variant="outline"
            size="icon"
            disabled={disabled || page >= pages}
            onClick={() => onPageChange(page + 1)}
            aria-label="Next page"
          >
            <ChevronRight />
          </Button>
        </div>
      )}
    </nav>
  );
}

export default Pagination;
