"use client";

import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { getProductUnitLabel } from "@/lib/productUtils";
import type { Product } from "@/lib/types";
import AsyncSelect from "@/components/ui/async-select";
import { categoryService } from "@/services/category.service";
import { productService } from "@/services/product.service";
import { unitService } from "@/services/unit.service";
import {
  OrderButton,
  OrderDialog,
  OrderMessage,
  OrderPages,
  OrderSearch,
  OrderSelect,
  useDebouncedSearch,
} from "./order-ui";
import type { OrderLine } from "./order-lines";

type Props = {
  token: string;
  items: OrderLine[];
  replacing: boolean;
  onChoose: (product: Product) => void;
  onClose: () => void;
};

export function ProductPicker({ token, items, replacing, onChoose, onClose }: Props) {
  const [input, setInput] = React.useState("");
  const [categoryId, setCategoryId] = React.useState("");
  const [selectedCategory, setSelectedCategory] = React.useState<{ _id?: string; name?: string } | null>(null);
  const [page, setPage] = React.useState(1);
  const search = useDebouncedSearch(input);
  const waiting = search !== input.trim();
  const top = React.useRef<HTMLDivElement>(null);
  const categories = useQuery({
    queryKey: ["po-categories"],
    queryFn: () => categoryService.getCategoriesWithMeta(token, { flat: "true", limit: 500 }),
  });
  const products = useQuery({
    queryKey: ["products", "purchase-picker", page, search, categoryId],
    queryFn: () => productService.getProductsWithOffset(token, { search, categoryId, page, limit: 25 }),
    enabled: !waiting,
  });

  // An inventory row can appear once per outlet in the unfiltered catalogue.
  const unique = new Map(products.data?.data.map((product) => [product._id, product]));
  const rows = Array.from(unique.values());
  const quantities = new Map(items.map((item) => [item.productId, item.orderedQty]));

  // Filtered product results include packaging IDs without their unit labels.
  const units = useQuery({
    queryKey: ["units", "purchase-picker"],
    queryFn: () => unitService.getUnits(token),
    enabled: rows.some((p) => p.packagingUnits?.some((pkg) => typeof pkg.unitId === "string")),
  });

  function choose(product: Product) {
    const packagingUnits = product.packagingUnits
      ?.filter((pkg) => pkg.unitId)
      .map((pkg) => ({
        ...pkg,
        unitId: units.data?.units.find((unit) => unit._id === pkg.unitId) ?? pkg.unitId,
      }));
    onChoose({ ...product, packagingUnits });
  }

  return (
    <OrderDialog
      open
      size="xl"
      title={replacing ? "Change product" : "Add products"}
      description={
        replacing ? "Choose a replacement for this line." : "Select a product again to add one more unit."
      }
      onClose={onClose}
      footer={
        <div className="flex items-center justify-between gap-2">
          <span role="status" className="text-sm">
            {items.length} {items.length === 1 ? "product" : "products"} in order
          </span>
          <OrderButton onClick={onClose}>{replacing ? "Cancel" : "Done"}</OrderButton>
        </div>
      }
      bodyClassName="pt-0 sm:pt-0"
    >
      <div
        ref={top}
        className="grid gap-2 border-b bg-card py-3 sm:grid-cols-[1fr_11rem] [@media(min-height:481px)]:sticky [@media(min-height:481px)]:top-0"
      >
        <OrderSearch
          label="Search products"
          placeholder="Name, SKU or barcode"
          value={input}
          onChange={(value) => {
            setInput(value);
            setPage(1);
          }}
        />
        <AsyncSelect
          value={selectedCategory}
          onChange={(val) => {
            const cat = val as { _id?: string; name?: string } | null;
            setSelectedCategory(cat);
            setCategoryId(cat?._id ? String(cat._id) : "");
            setPage(1);
          }}
          placeholder="All categories"
          loadOptions={async ({ page: p, limit, search: s }) => {
            const res = await categoryService.getCategoriesWithMeta(token, {
              flat: "true",
              page: p,
              limit,
              search: s,
            });
            return { data: res.data || [], meta: res.meta || undefined };
          }}
        />
      </div>
      {categories.isError && <OrderMessage retry={categories.refetch}>Couldn’t load categories.</OrderMessage>}
      {waiting || products.isLoading ? (
        <OrderMessage>Finding products…</OrderMessage>
      ) : products.isError ? (
        <OrderMessage retry={products.refetch}>Couldn’t load products.</OrderMessage>
      ) : !rows.length ? (
        <OrderMessage>
          {search || categoryId
            ? "No matches. Try a different name or category."
            : "Add products to your catalog to order them here."}
        </OrderMessage>
      ) : (
        <ul className="divide-y">
          {rows.map((product) => {
            const inOrder = quantities.has(product._id);
            return (
              <li key={product._id}>
                <button
                  type="button"
                  disabled={
                    (replacing && inOrder) ||
                    (units.isLoading && product.packagingUnits?.some((pkg) => typeof pkg.unitId === "string"))
                  }
                  onClick={() => choose(product)}
                  className="flex min-h-14 w-full cursor-pointer items-center justify-between gap-2 rounded-md px-2 py-2.5 text-left hover:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring active:bg-accent disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <span>
                    <span className="block font-medium">{product.name}</span>
                    <span className="text-xs text-muted-foreground">
                      {[
                        product.sku,
                        typeof product.categoryId === "object" && product.categoryId?.name,
                        getProductUnitLabel(product),
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  </span>
                  <span className="flex shrink-0 items-center gap-1 text-sm font-medium text-primary dark:text-blue-300">
                    {inOrder && <span>{quantities.get(product._id)} in order</span>}
                    {!replacing && <Plus aria-hidden className="size-4" />}
                    {!inOrder && (replacing ? "Choose" : "Add")}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <OrderPages
        page={page}
        pages={products.data?.meta?.pagination?.totalPages ?? 1}
        onChange={(page) => {
          top.current?.scrollIntoView({ block: "start" });
          top.current?.parentElement?.scrollTo({ top: 0 });
          setPage(page);
        }}
      />
    </OrderDialog>
  );
}
