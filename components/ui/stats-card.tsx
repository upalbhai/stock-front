"use client";
import * as React from "react";
import { cn } from "@/lib/utils";

type StatsCardProps = {
  label: string;
  value: string | number;
  fullValue?: string | number;
  hint?: string;
  trend?: { value: number; label: string };
  icon?: React.ReactNode;
  className?: string;
  color?: "default" | "primary" | "success" | "warning" | "danger" | "purple";
};

const colorMap = {
  default: "text-foreground",
  primary: "text-primary",
  success: "text-info",
  warning: "text-warning",
  danger: "text-destructive",
  purple: "text-purple-600 dark:text-purple-400",
};

export function StatsCard({
  label,
  value,
  fullValue,
  hint,
  trend,
  icon,
  className,
  color = "default",
}: StatsCardProps) {
  const amount = fullValue ?? value;
  return (
    <div className={cn("min-w-0 rounded-xl border bg-card p-3 sm:p-4", className)}>
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        {icon && (
          <span aria-hidden className={cn("hidden shrink-0 sm:inline [&_svg]:size-4", colorMap[color])}>
            {icon}
          </span>
        )}
      </div>
      <p
        className={cn(
          "mt-1 font-semibold tracking-tight tabular-nums [overflow-wrap:anywhere]",
          String(amount).length > 10 ? "text-base md:text-xl" : "text-xl sm:text-2xl",
          colorMap[color],
        )}
      >
        {amount}
      </p>
      {trend && (
        <p className="mt-1 text-xs text-muted-foreground">
          <span className={trend.value >= 0 ? "text-info" : "text-destructive"}>
            {trend.value > 0 && "+"}
            {trend.value}%
          </span>{" "}
          {trend.label}
        </p>
      )}
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}
