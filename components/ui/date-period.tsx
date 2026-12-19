"use client";

import { useState } from "react";
import { format, subDays, startOfMonth, endOfDay, parseISO, isValid } from "date-fns";
import { Button } from "./button";
import { Input } from "./input";
import { Modal } from "./modal";
import { Select } from "./select";

export const day = (date: Date) => format(date, "yyyy-MM-dd");

type DatePeriodProps = {
  from: string;
  to: string;
  label: string;
  onChange: (from: string, to: string) => void;
  // Day-based report endpoints default to today. Other lists accept precise timestamps.
  report?: boolean;
};

export function DatePeriod({ from, to, label, onChange, report }: DatePeriodProps) {
  const [editing, setEditing] = useState(false);
  const now = new Date();
  const today = day(now);
  const yesterday = day(subDays(now, 1));
  const options = [
    ...(!report ? [{ label: "All dates", from: "", to: "" }] : []),
    { label: "Today", from: today, to: today },
    { label: "Yesterday", from: yesterday, to: yesterday },
    { label: "Last 7 days", from: day(subDays(now, 6)), to: today },
    { label: "Last 30 days", from: day(subDays(now, 29)), to: today },
    { label: "This month", from: day(startOfMonth(now)), to: today },
  ];
  const fallback = report ? today : "";
  const localDay = (value: string) => (isValid(parseISO(value)) ? day(parseISO(value)) : fallback);
  const start = localDay(from);
  const end = localDay(to);
  const preset = options.find((item) => item.from === start && item.to === end);
  const [minimum, setMinimum] = useState(start);
  const submit = (first: string, last: string) => {
    if (!first || (report && first === today && last === today)) onChange("", "");
    else if (report) onChange(first, last);
    else onChange(parseISO(first).toISOString(), endOfDay(parseISO(last)).toISOString());
    setEditing(false);
  };
  return (
    <>
      <Select
        aria-label={label}
        value={preset?.label ?? "current"}
        options={[
          ...options.map((item) => ({ label: item.label, value: item.label })),
          ...(!preset
            ? [
                {
                  label: [start, end]
                    .filter(Boolean)
                    .map((date) => format(parseISO(date), "d MMM yy"))
                    .join(" – "),
                  value: "current",
                },
              ]
            : []),
          { label: "Custom dates", value: "custom" },
        ]}
        onValueChange={(value) => {
          const choice = options.find((item) => item.label === value);
          if (choice) submit(choice.from, choice.to);
          else {
            setMinimum(start);
            setEditing(true);
          }
        }}
      />
      <Modal open={editing} onClose={() => setEditing(false)} title={label} size="sm">
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            const fields = new FormData(event.currentTarget);
            submit(String(fields.get("from")), String(fields.get("to")));
          }}
        >
          <label className="block space-y-1 text-sm">
            <span>From</span>
            <Input
              type="date"
              name="from"
              required
              defaultValue={start}
              onChange={(e) => setMinimum(e.target.value)}
            />
          </label>
          <label className="block space-y-1 text-sm">
            <span>To</span>
            <Input type="date" name="to" required min={minimum} defaultValue={end} />
          </label>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setEditing(false)}>
              Cancel
            </Button>
            <Button type="submit">Apply dates</Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
