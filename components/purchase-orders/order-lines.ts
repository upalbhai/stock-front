import { getProductUnitLabel } from "@/lib/productUtils";
import type { Product } from "@/lib/types";

export type Suggestion = {
  productId: string;
  name: string;
  sku?: string;
  unit: string;
  suggestedQty: number;
  unitCost: number;
  taxRate: number;
};

export type OrderLine = {
  productId: string;
  name: string;
  sku?: string;
  product?: Product;
  orderedQty: string;
  unit: string;
  packagingUnitId: string | null;
  conversionFactor: number;
  baseUnit: string;
  unitCost: string;
  taxRate: string;
};

export function newLine(source: Product | Suggestion, product?: Product): OrderLine {
  const suggested = "suggestedQty" in source;
  const baseUnit = suggested ? source.unit || "pcs" : getProductUnitLabel(source);
  return {
    productId: suggested ? source.productId : source._id,
    name: source.name,
    sku: source.sku,
    product: suggested ? product : source,
    orderedQty: String(suggested ? source.suggestedQty : 1),
    unit: baseUnit,
    packagingUnitId: null,
    conversionFactor: 1,
    baseUnit,
    unitCost: String((suggested ? source.unitCost : source.costPrice) ?? 0),
    taxRate: String(source.taxRate ?? 0),
  };
}

export function toOrderItem(line: OrderLine) {
  return {
    productId: line.productId,
    orderedQty: Number(line.orderedQty),
    unit: line.unit,
    baseUnit: line.baseUnit,
    conversionFactor: line.conversionFactor,
    packagingUnitId: line.packagingUnitId,
    unitCost: Number(line.unitCost),
    taxRate: Number(line.taxRate),
  };
}

// The API rounds the unit cost, base and tax separately on each line.
export function roundMoney(amount: number) {
  return Math.round(amount * 100) / 100;
}

export function lineAmounts(qty: number, unitCost: number, taxRate: number) {
  const base = roundMoney(qty * roundMoney(unitCost));
  const tax = roundMoney((base * taxRate) / 100);
  return { base, tax, total: roundMoney(base + tax) };
}
