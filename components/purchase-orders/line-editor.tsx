import { ChevronDown, Trash2 } from "lucide-react";
import { formatCurrency } from "@/lib/format";
import { buildStockUnitOptions, getStockPriceDefaults } from "@/lib/productUtils";
import { cn } from "@/lib/utils";
import { lineAmounts, type OrderLine } from "./order-lines";
import { Field, OrderButton, OrderInput, OrderSelect } from "./order-ui";

type Props = {
  line: OrderLine;
  currency: string;
  pricing: boolean;
  onChange: (patch: Partial<OrderLine>) => void;
  onReplace: () => void;
  onRemove: () => void;
};

export function LineEditor({ line, currency, pricing, onChange, onReplace, onRemove }: Props) {
  const product = line.product;
  const options = product ? buildStockUnitOptions(product) : [];
  const amount = lineAmounts(Number(line.orderedQty), Number(line.unitCost), Number(line.taxRate));
  return (
    <fieldset
      className={cn(
        "grid min-w-0 items-center gap-x-3 gap-y-2 py-3 @xl:grid-cols-[minmax(0,1fr)_auto_auto] @3xl:items-end",
        pricing
          ? "@3xl:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_minmax(0,0.6fr)_auto]"
          : "@xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]",
      )}
    >
      <legend className="sr-only">{line.name}</legend>
      <div className="flex items-center justify-between gap-1">
        <OrderButton
          variant="ghost"
          className="min-w-0 shrink justify-start px-1 text-left font-semibold"
          aria-label={`Change product, ${line.name}`}
          onClick={onReplace}
        >
          <span>{line.name}</span>
          <ChevronDown aria-hidden />
        </OrderButton>
        <OrderButton
          variant="ghost"
          aria-label={`Remove ${line.name}`}
          className="px-0 text-muted-foreground hover:text-red-700 @xl:hidden dark:hover:text-red-300"
          onClick={onRemove}
        >
          <Trash2 aria-hidden />
        </OrderButton>
      </div>
      <div
        className={cn(
          "grid grid-cols-2 items-end gap-2",
          pricing && "@xl:col-span-2 @xl:row-start-2 @xl:grid-cols-4 @3xl:col-span-1 @3xl:row-auto",
        )}
      >
        <Field label="Quantity">
          <OrderInput
            type="number"
            required
            min="1"
            step="any"
            value={line.orderedQty}
            onChange={(e) => onChange({ orderedQty: e.target.value })}
          />
        </Field>
        {options.length > 1 && product ? (
          <Field label="Unit">
            <OrderSelect
              aria-label="Unit"
              value={line.packagingUnitId || "base"}
              onChange={(event) => {
                const option = options.find((unit) => unit.key === event.target.value);
                if (!option) return;
                onChange({
                  unit: option.soldUnit,
                  packagingUnitId: option.packagingUnitId || null,
                  conversionFactor: option.conversionFactor,
                  unitCost: String(getStockPriceDefaults(product, option.key).costPrice),
                });
              }}
            >
              {options.map((unit) => (
                <option key={unit.key} value={unit.key}>
                  {unit.label}
                </option>
              ))}
            </OrderSelect>
          </Field>
        ) : (
          <div className="flex min-h-11 items-center text-sm text-muted-foreground">{line.unit}</div>
        )}
        {pricing && (
          <>
            <Field label="Unit cost">
              <OrderInput
                type="number"
                min="0"
                step="0.01"
                required
                value={line.unitCost}
                onChange={(e) => onChange({ unitCost: e.target.value })}
              />
            </Field>
            <Field label="Tax (%)">
              <OrderInput
                type="number"
                min="0"
                max="100"
                step="any"
                value={line.taxRate}
                onChange={(e) => onChange({ taxRate: e.target.value })}
              />
            </Field>
          </>
        )}
      </div>
      {pricing && (
        <div className="flex items-center justify-between gap-2 text-sm font-semibold tabular-nums @xl:col-start-2 @xl:row-start-1 @3xl:col-auto @3xl:row-auto @3xl:min-h-11 @3xl:justify-end @3xl:text-right">
          <span className="font-normal text-muted-foreground @xl:hidden">Line total</span>
          {formatCurrency(amount.total, currency)}
        </div>
      )}
      <OrderButton
        variant="ghost"
        aria-label={`Remove ${line.name}`}
        className={cn(
          "hidden px-0 text-muted-foreground hover:text-red-700 @xl:flex dark:hover:text-red-300",
          pricing && "@xl:col-start-3 @xl:row-start-1 @3xl:col-auto @3xl:row-auto",
        )}
        onClick={onRemove}
      >
        <Trash2 aria-hidden />
      </OrderButton>
    </fieldset>
  );
}
