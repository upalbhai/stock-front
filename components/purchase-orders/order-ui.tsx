"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, ChevronLeft, ChevronRight, Search, X } from "lucide-react";
import { Button, type ButtonProps } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import * as Dialog from "@radix-ui/react-dialog";
import { APP_ROUTES } from "@/lib/routes";
import type { PurchaseOrder } from "@/lib/types";
import { cn } from "@/lib/utils";

type Status = PurchaseOrder["status"];

export const statusLabels: Record<Status, string> = {
  draft: "Draft",
  sent: "Sent",
  partially_received: "Partially received",
  received: "Received",
  cancelled: "Cancelled",
};

const colors: Record<Status, string> = {
  draft: "bg-muted text-foreground",
  sent: "bg-accent text-blue-800 dark:text-blue-200",
  partially_received: "bg-amber-50 text-amber-900 dark:bg-amber-950 dark:text-amber-200",
  received: "bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200",
  cancelled: "bg-muted text-muted-foreground",
};

export function OrderStatus({ status }: { status: Status }) {
  return (
    <span className={cn("inline-block w-fit rounded-md px-2 py-1 text-xs font-medium", colors[status])}>
      {statusLabels[status]}
    </span>
  );
}

export const OrderButton = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, type = "button", variant = "default", ...props }, ref) => (
    <Button
      ref={ref}
      type={props.asChild ? undefined : type}
      variant={variant}
      className={cn(
        "h-auto min-h-11 min-w-11 cursor-pointer rounded-lg px-3 py-2 whitespace-normal motion-reduce:transition-none disabled:pointer-events-auto disabled:cursor-not-allowed",
        variant === "default" && "hover:bg-blue-700 dark:hover:bg-blue-200",
        variant === "destructive" && "text-red-800 dark:text-red-300",
        className,
      )}
      {...props}
    />
  ),
);
OrderButton.displayName = "OrderButton";

export function BackToOrders() {
  return (
    <OrderButton asChild variant="ghost" className="-ml-3 text-muted-foreground">
      <Link href={APP_ROUTES.PURCHASE_ORDERS}>
        <ArrowLeft aria-hidden /> Purchase orders
      </Link>
    </OrderButton>
  );
}

export function OrderInput({ className, type, ...props }: React.ComponentProps<typeof Input>) {
  return (
    <Input
      type={type}
      inputMode={type === "number" ? "decimal" : undefined}
      className={cn(
        "h-11 rounded-lg border-border bg-background font-normal motion-reduce:transition-none",
        className,
      )}
      {...props}
    />
  );
}

export function OrderSelect({
  className,
  children,
  value,
  defaultValue,
  onChange,
  disabled,
  required,
  id,
  name,
  "aria-label": ariaLabel,
}: React.ComponentProps<"select">) {
  const options = React.useMemo(() => {
    const list: { value: string; label: string }[] = [];
    React.Children.forEach(children, (child) => {
      if (React.isValidElement<{ value?: string; children?: React.ReactNode }>(child) && child.type === "option") {
        const optVal = String(child.props.value ?? "");
        const optLabel =
          typeof child.props.children === "string"
            ? child.props.children
            : React.Children.toArray(child.props.children).join("");
        list.push({ value: optVal, label: optLabel });
      }
    });
    return list;
  }, [children]);

  return (
    <Select
      id={id}
      name={name}
      aria-label={ariaLabel}
      disabled={disabled}
      required={required}
      triggerClassName="h-11"
      value={value !== undefined ? String(value) : undefined}
      defaultValue={defaultValue !== undefined ? String(defaultValue) : undefined}
      onValueChange={(val) => {
        onChange?.({ target: { value: val } } as React.ChangeEvent<HTMLSelectElement>);
      }}
      options={options}
      className={cn("h-11 w-full rounded-lg", className)}
    />
  );
}

export function Field({
  children,
  label,
  className,
}: {
  children: React.ReactNode;
  label: string;
  className?: string;
}) {
  return (
    <label className={cn("grid min-w-0 gap-1.5 text-sm font-medium", className)}>
      <span>{label}</span>
      {children}
    </label>
  );
}

export function OrderSearch({
  value,
  onChange,
  placeholder,
  label,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  label: string;
}) {
  const id = React.useId();
  return (
    <div className="relative min-w-0 flex-1">
      <label htmlFor={id} className="absolute inset-y-0 left-3 flex items-center text-muted-foreground">
        <Search className="size-4" aria-hidden />
        <span className="sr-only">{label}</span>
      </label>
      <OrderInput
        id={id}
        className={cn("pl-9", value && "pr-11")}
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      {value && (
        <OrderButton
          variant="ghost"
          className="absolute top-0 right-0 px-0"
          aria-label="Clear search"
          onClick={() => {
            onChange("");
            document.getElementById(id)?.focus();
          }}
        >
          <X aria-hidden />
        </OrderButton>
      )}
    </div>
  );
}

export function OrderPages({
  page,
  pages,
  onChange,
}: {
  page: number;
  pages: number;
  onChange: (page: number) => void;
}) {
  if (pages <= 1) return null;
  return (
    <div className="flex items-center justify-center gap-3 py-2 text-sm">
      <OrderButton
        variant="outline"
        aria-label="Previous page"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
      >
        <ChevronLeft aria-hidden />
      </OrderButton>
      <span aria-live="polite">
        Page {page} of {pages}
      </span>
      <OrderButton
        variant="outline"
        aria-label="Next page"
        disabled={page >= pages}
        onClick={() => onChange(page + 1)}
      >
        <ChevronRight aria-hidden />
      </OrderButton>
    </div>
  );
}

export function OrderMessage({ children, retry }: { children: React.ReactNode; retry?: () => void }) {
  return (
    <div
      role={retry ? "alert" : "status"}
      className="space-y-2 px-3 py-8 text-center text-sm text-muted-foreground"
    >
      <p>{children}</p>
      {retry && (
        <OrderButton variant="outline" onClick={retry}>
          Try again
        </OrderButton>
      )}
    </div>
  );
}

type DialogProps = {
  open: boolean;
  title: string;
  description: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  size?: "md" | "lg" | "xl";
  bodyClassName?: string;
  returnFocus?: React.RefObject<HTMLButtonElement>;
  onClose: () => void;
};

export function OrderDialog({
  open,
  title,
  description,
  children,
  footer,
  size = "md",
  bodyClassName,
  returnFocus,
  onClose,
}: DialogProps) {
  const opener = React.useRef<HTMLElement | null>(null);
  return (
    <Dialog.Root open={open} onOpenChange={(value) => !value && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50" />
        <Dialog.Content
          onOpenAutoFocus={() => {
            opener.current =
              returnFocus?.current ??
              (document.activeElement instanceof HTMLElement ? document.activeElement : null);
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            opener.current?.focus({ preventScroll: true });
          }}
          className={cn(
            "fixed top-1/2 left-1/2 z-50 flex max-h-[90dvh] w-[calc(100%-1.5rem)] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-xl border bg-card text-sm shadow-lg [overflow-wrap:anywhere]",
            "[@media(max-height:480px)]:block [@media(max-height:480px)]:overflow-y-auto",
            size === "xl" ? "sm:max-w-2xl" : size === "lg" ? "sm:max-w-lg" : "sm:max-w-md",
          )}
        >
          <div className="border-b p-4 pr-14">
            <Dialog.Title className="text-lg font-semibold">{title}</Dialog.Title>
            <Dialog.Description className="mt-1 text-muted-foreground">{description}</Dialog.Description>
          </div>
          <div className={cn("min-h-0 overflow-y-auto overscroll-contain p-4", bodyClassName)}>{children}</div>
          {footer && <div className="border-t p-4">{footer}</div>}
          <Dialog.Close asChild>
            <OrderButton variant="ghost" aria-label="Close" className="absolute top-2 right-2 px-0">
              <X aria-hidden />
            </OrderButton>
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function useDebouncedSearch(value: string) {
  const [search, setSearch] = React.useState(value);
  React.useEffect(() => {
    const timer = window.setTimeout(() => setSearch(value), 250);
    return () => window.clearTimeout(timer);
  }, [value]);
  return value.trim() ? search.trim() : "";
}
