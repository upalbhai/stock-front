"use client";

import * as React from "react";
import { useAppSelector } from "@/store/hooks";
import { useAuth } from "@/components/auth/auth-provider";
import { Select } from "@/components/ui/select";
import { cn } from "@/lib/utils";


export function OutletSwitcher({ className }: { className?: string }) {
  const { outletId, setOutletId } = useAuth();
  const outlets = useAppSelector((state) => state.auth.outlets);

  React.useEffect(() => {
    if (!outletId && outlets.length) {
      setOutletId(outlets[0]._id);
    }
  }, [outletId, outlets, setOutletId]);

  if (!outlets.length) {
    return null;
  }

  return (
    <Select
      aria-label="Current outlet"
      value={outletId ?? outlets[0]?._id ?? ""}
      onValueChange={setOutletId}
      placeholder="Select outlet"
      size="sm"
      triggerClassName="h-11 gap-1 px-2 text-sm sm:h-10 sm:px-3 [&>span:first-child]:truncate [&>span:first-child]:text-left"
      options={outlets.map((outlet) => ({
        value: outlet._id,
        label: outlet.name,
      }))}
      className={cn("min-w-[8.5rem] max-w-[11rem]", className)}
    />
  );
}
