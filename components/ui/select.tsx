"use client";

import * as SelectPrimitive from "@radix-ui/react-select";
import { ChevronDown, Check } from "lucide-react";
import { cn } from "@/lib/utils";

type SelectOption = { value: string; label: string; icon?: string };

type SelectProps = {
  "aria-label"?: string;
  value?: string;
  onValueChange?: (value: string) => void;
  placeholder?: string;
  options: SelectOption[];
  disabled?: boolean;
  required?: boolean;
  className?: string;
  triggerClassName?: string;
  id?: string;
  name?: string;
  defaultValue?: string;
  size?: "default" | "sm";
};

export function Select({
  "aria-label": label,
  value,
  onValueChange,
  placeholder,
  options,
  disabled,
  required,
  className,
  triggerClassName,
  id,
  name,
  defaultValue,
  size = "default",
}: SelectProps) {
  const mappedValue = value === "" ? "__empty__" : value;

  const handleValueChange = (val: string) => {
    if (onValueChange) {
      onValueChange(val === "__empty__" ? "" : val);
    }
  };

  return (
    <div className={cn("inline-flex min-w-0", className)}>
      <SelectPrimitive.Root value={mappedValue} onValueChange={handleValueChange} disabled={disabled} required={required} name={name} defaultValue={defaultValue}>
        <SelectPrimitive.Trigger
          id={id}
          aria-label={label ?? placeholder}
          className={cn(
            "flex w-full items-center justify-between gap-2 border border-border bg-background text-foreground shadow-xs outline-none transition",
            "hover:bg-accent/50 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30",
            "disabled:cursor-not-allowed disabled:opacity-50",
            "data-[placeholder]:text-muted-foreground",
            size === "sm" ? "h-9 rounded-lg px-2.5 text-sm" : "h-10 rounded-lg px-3 text-sm",
            "[&>span:first-child]:truncate",
            triggerClassName
          )}
        >
          <SelectPrimitive.Value
            placeholder={placeholder || "Select..."}
            className="min-w-0 flex-1 truncate text-left"
          />
          <SelectPrimitive.Icon asChild>
            <ChevronDown className="size-4 shrink-0 opacity-50" />
          </SelectPrimitive.Icon>
        </SelectPrimitive.Trigger>
        <SelectPrimitive.Portal>
          <SelectPrimitive.Content
            className="z-50 max-h-[min(20rem,var(--radix-select-content-available-height))] min-w-[var(--radix-select-trigger-width)] max-w-[calc(100vw-1rem)] overflow-hidden rounded-lg border border-border bg-popover text-popover-foreground shadow-md"
            position="popper"
            sideOffset={4}
          >
            <SelectPrimitive.Viewport className="p-1">
              {options.map((opt) => {
                const itemValue = opt.value === "" ? "__empty__" : opt.value;
                return (
                  <SelectPrimitive.Item
                    key={itemValue}
                    value={itemValue}
                    className="relative flex min-h-11 cursor-pointer select-none items-center gap-2 rounded-md px-2 py-1.5 text-sm outline-none sm:min-h-9 data-[disabled]:pointer-events-none data-[disabled]:opacity-50 data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground"
                  >
                    {opt.icon && <span>{opt.icon}</span>}
                    <SelectPrimitive.ItemText className="truncate">{opt.label}</SelectPrimitive.ItemText>
                    <SelectPrimitive.ItemIndicator className="ml-auto">
                      <Check className="size-4" />
                    </SelectPrimitive.ItemIndicator>
                  </SelectPrimitive.Item>
                );
              })}
            </SelectPrimitive.Viewport>
          </SelectPrimitive.Content>
        </SelectPrimitive.Portal>
      </SelectPrimitive.Root>
    </div>
  );
}
