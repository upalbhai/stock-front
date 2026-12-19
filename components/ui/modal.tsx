"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

type ModalProps = {
  open: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  size?: "sm" | "md" | "lg" | "xl" | "full";
  className?: string;
  bodyClassName?: string;
};

const sizeMap = {
  sm: "max-w-sm",
  md: "max-w-md",
  lg: "max-w-lg",
  xl: "max-w-2xl",
  full: "max-w-5xl",
};

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = "md",
  className,
  bodyClassName,
}: ModalProps) {
  return (
    <Dialog.Root open={open} onOpenChange={(v) => !v && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50" />
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
          <Dialog.Content
            {...(!description && { "aria-describedby": undefined })}
            className={cn(
              "relative flex w-full max-h-[min(calc(100dvh-1.5rem),920px)] flex-col overflow-hidden rounded-xl border border-border bg-card shadow-lg outline-none",
              sizeMap[size],
              className,
            )}
          >
            {!title && <Dialog.Title className="sr-only">Dialog</Dialog.Title>}
            {(title || description) && (
              <div className="shrink-0 border-b border-border/60 px-5 py-4 pr-12 sm:px-6 sm:py-5">
                {title && <Dialog.Title className="text-lg font-semibold">{title}</Dialog.Title>}
                {description && (
                  <Dialog.Description className="mt-1 text-sm text-muted-foreground">
                    {description}
                  </Dialog.Description>
                )}
              </div>
            )}
            <div
              className={cn(
                "min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6 sm:py-5",
                bodyClassName,
              )}
            >
              {children}
            </div>
            {footer && <div className="shrink-0 border-t bg-card p-3 sm:px-6 [&>div]:flex-wrap">{footer}</div>}
            <Dialog.Close asChild>
              <button
                type="button"
                className="absolute right-2 top-2 grid size-11 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </Dialog.Close>
          </Dialog.Content>
        </div>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
