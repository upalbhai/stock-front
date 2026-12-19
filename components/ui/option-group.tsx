"use client";

import { ToggleGroup } from "radix-ui";

type OptionGroupProps = {
  label: string;
  value: string;
  options: [string, string][];
  onChange: (value: string) => void;
};

export function OptionGroup({ label, value, options, onChange }: OptionGroupProps) {
  return (
    <ToggleGroup.Root
      type="single"
      aria-label={label}
      value={value}
      onValueChange={(selection) => {
        if (selection) onChange(selection);
      }}
      className="inline-flex max-w-full flex-wrap gap-1 rounded-xl border bg-card p-1"
    >
      {options.map(([key, title]) => (
        <ToggleGroup.Item
          key={key}
          value={key}
          className="min-h-11 flex-auto rounded-lg px-3 text-sm font-medium text-muted-foreground hover:bg-muted data-[state=on]:bg-accent data-[state=on]:text-primary sm:min-h-9"
        >
          {title}
        </ToggleGroup.Item>
      ))}
    </ToggleGroup.Root>
  );
}
