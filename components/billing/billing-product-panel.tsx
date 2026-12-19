"use client";

import * as React from "react";
import { Search, RefreshCw, ScanLine, X, Package, ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import { formatCurrency } from "@/lib/format";
import { getProductUnitLabel, getWholesalePriceHint, getActivePackagingUnits } from "@/lib/productUtils";
import { cn } from "@/lib/utils";
import type { Product } from "@/lib/types";
import type { LineItem } from "@/store/billingSlice";
import { useAuth } from "@/components/auth/auth-provider";

type BillingProductPanelProps = {
  search: string;
  onSearchChange: (value: string) => void;
  onSearchEnter: () => void;
  onOpenScanner: () => void;
  prodIsRefetching: boolean;
  prodCooldownSeconds: number;
  onRefetch: () => void;
  products: Product[];
  productsFetching: boolean;
  prodMeta?: { page: number; totalPages: number };
  prodPage: number;
  prodLimit: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  cartItems: LineItem[];
  isWholesale: boolean;
  onAddProduct: (product: Product) => void;
};

export function BillingProductPanel({
  search,
  onSearchChange,
  onSearchEnter,
  onOpenScanner,
  prodIsRefetching,
  prodCooldownSeconds,
  onRefetch,
  products,
  productsFetching,
  prodMeta,
  prodPage,
  prodLimit,
  onPageChange,
  onPageSizeChange,
  cartItems,
  isWholesale,
  onAddProduct,
}: BillingProductPanelProps) {
  const { user } = useAuth();
  const currency = user?.currency || "INR";
  const searchInputRef = React.useRef<HTMLInputElement>(null);
  const list = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    list.current?.scrollTo({ top: 0 });
  }, [prodPage, search]);

  // Keyboard shortcut listener for F2 (search) and F4 (scan)
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (document.querySelector('[role="dialog"]')) return;
      if (e.key === "F2") {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === "F4") {
        e.preventDefault();
        onOpenScanner();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onOpenScanner]);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-hidden">
      {/* Search and Action Toolbar */}
      <div className="flex shrink-0 items-center justify-between gap-2 px-1 pt-1 sm:px-0 sm:pt-0">
        <div className="flex w-full items-center gap-2">
          {/* Search Box */}
          <div className="relative flex-1 lg:max-w-md">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              ref={searchInputRef}
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") onSearchEnter();
              }}
              placeholder="Find a product"
              aria-label="Search products by name, SKU or barcode"
              className="bg-card pl-9 pr-9"
            />
            {search && (
              <button
                type="button"
                onClick={() => onSearchChange("")}
                className="absolute inset-y-0 right-0 grid w-11 place-items-center text-muted-foreground hover:text-foreground"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Barcode Scanner Trigger Button */}
          <Button
            type="button"
            variant="outline"
            onClick={onOpenScanner}
            className="shrink-0 h-10 px-3 rounded-xl border-border/80 bg-card shadow-2xs hover:bg-muted font-medium text-xs gap-1.5 cursor-pointer"
            title="Scan barcode (F4)"
            aria-label="Scan barcode"
          >
            <ScanLine className="h-4 w-4 text-primary" />
            <span className="hidden sm:inline">Scan</span>
            <kbd className="hidden md:inline rounded bg-muted px-1.5 py-0.5 font-mono text-[9px] text-muted-foreground">
              F4
            </kbd>
          </Button>

          {/* Refresh Catalog Button */}
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={onRefetch}
            disabled={prodIsRefetching || prodCooldownSeconds > 0}
            className="shrink-0 h-10 w-10 rounded-xl border-border/80 bg-card shadow-2xs hover:bg-muted cursor-pointer"
            title={prodCooldownSeconds > 0 ? `Wait ${prodCooldownSeconds}s` : "Refresh catalog"}
            aria-label="Refresh catalog"
          >
            <RefreshCw
              className={cn("h-4 w-4 text-muted-foreground", prodIsRefetching && "animate-spin text-primary")}
            />
          </Button>
        </div>

        {/* Page status info */}
        {prodMeta && prodMeta.totalPages > 1 && (
          <div className="hidden xl:flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground">
            <span>Page</span>
            <span className="font-semibold text-foreground">{prodPage}</span>
            <span>of</span>
            <span className="font-semibold text-foreground">{prodMeta.totalPages}</span>
          </div>
        )}
      </div>

      {/* Product Catalog Grid Container */}
      <div ref={list} className="relative min-h-0 flex-1 overflow-y-auto p-1">
        {productsFetching && products.length === 0 ? (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))] sm:gap-3">
            {Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className="flex flex-col justify-between min-h-[9.5rem] animate-pulse rounded-2xl border border-border/60 bg-card p-3 shadow-2xs"
              >
                <div className="space-y-2">
                  <div className="h-3 w-3/4 rounded bg-muted/80" />
                  <div className="h-2.5 w-1/2 rounded bg-muted/60" />
                </div>
                <div className="space-y-1.5 pt-4">
                  <div className="h-4 w-1/3 rounded bg-muted/80" />
                  <div className="h-3 w-1/4 rounded bg-muted/60" />
                </div>
              </div>
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="flex h-full min-h-[16rem] flex-col items-center justify-center rounded-2xl border border-dashed border-border/80 bg-card/50 p-6 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-muted/60 shadow-inner">
              <Package className="h-7 w-7 text-muted-foreground/70" />
            </div>
            <p className="mt-3 text-sm font-semibold text-foreground">No matching products found</p>
            <p className="mt-1 max-w-xs text-xs text-muted-foreground">
              {search
                ? `No products match "${search}". Try searching by another keyword, SKU or barcode.`
                : "No products available in this category or outlet."}
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              {search && (
                <Button
                  variant="outline"
                  size="sm"
                  className="rounded-xl text-xs"
                  onClick={() => onSearchChange("")}
                >
                  Clear search
                </Button>
              )}
              <Button variant="soft" size="sm" className="rounded-xl text-xs gap-1.5" onClick={onOpenScanner}>
                <ScanLine className="h-3.5 w-3.5" />
                <span>Scan barcode</span>
              </Button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))] sm:gap-3">
            {products.map((product) => {
              const cartQty = cartItems
                .filter((i) => i.id === product._id)
                .reduce((s, i) => s + (i.baseQty ?? i.soldQty ?? i.qty), 0);
              const unitLabel = getProductUnitLabel(product);
              const packHint = isWholesale ? getWholesalePriceHint(product, currency) : null;
              const hasPackaging = getActivePackagingUnits(product).length > 0;
              const isOutOfStock = (product.onHandQty ?? 0) <= 0;
              const isMaxInCart = product.onHandQty !== undefined && cartQty >= product.onHandQty;
              const isDisabled = isOutOfStock || isMaxInCart;
              const isLowStock = product.onHandQty - cartQty <= (product.lowStockThreshold ?? 10);
              const inCart = cartQty > 0;

              return (
                <button
                  key={product._id}
                  type="button"
                  disabled={isDisabled}
                  onClick={() => onAddProduct(product)}
                  className={cn(
                    "relative flex min-w-0 flex-col justify-between gap-3 rounded-xl border p-3 text-left transition-colors select-none [overflow-wrap:anywhere]",
                    inCart
                      ? "border-primary bg-primary/[0.04] shadow-xs ring-1 ring-primary/40 hover:border-primary hover:bg-primary/[0.07]"
                      : "border-border bg-card enabled:hover:border-primary",
                    isDisabled && "cursor-not-allowed",
                    isOutOfStock && "bg-muted",
                  )}
                >
                  <span className="block w-full">
                    {product.image && (
                      <img
                        src={product.image}
                        alt=""
                        loading="lazy"
                        className="mb-2 h-20 w-full rounded-lg object-contain"
                      />
                    )}
                    <span className="block text-sm font-semibold leading-snug">{product.name}</span>
                    {product.barcode && (
                      <span className="mt-1 block text-xs text-muted-foreground">{product.barcode}</span>
                    )}
                  </span>
                  <span className="block w-full space-y-1">
                    <span className="block text-base font-semibold tabular-nums">
                      {formatCurrency(product.price, currency)}
                      <span className="text-xs font-normal text-muted-foreground"> / {unitLabel}</span>
                    </span>
                    {packHint && <span className="block text-xs text-muted-foreground">{packHint}</span>}
                    {isWholesale && hasPackaging && !packHint && (
                      <span className="block text-xs text-primary">Pack sizes</span>
                    )}
                    <span
                      className={cn(
                        "block text-xs font-medium",
                        isOutOfStock ? "text-destructive" : isLowStock ? "text-warning" : "text-muted-foreground",
                      )}
                    >
                      {isOutOfStock
                        ? "Out of stock"
                        : isMaxInCart
                          ? "All stock in bill"
                          : `${product.onHandQty - cartQty} ${unitLabel} left`}
                    </span>
                    {inCart && (
                      <span className="flex items-center gap-1 text-xs font-semibold text-primary">
                        <ShoppingCart className="size-3.5" />
                        {cartQty} {unitLabel} in bill
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Live refetching pill */}
        {productsFetching && products.length > 0 && (
          <div className="pointer-events-none sticky top-2 flex justify-center z-20">
            <span className="flex items-center gap-1.5 rounded-full border border-border/80 bg-card/95 px-3 py-1 text-xs font-semibold text-foreground shadow-md backdrop-blur-xs">
              <RefreshCw className="h-3.5 w-3.5 animate-spin text-primary" />
              Updating catalog...
            </span>
          </div>
        )}

        {/* Desktop Pagination */}
        {prodMeta && prodMeta.totalPages > 1 && (
          <div className="flex justify-center py-4">
            <Pagination
              page={prodPage}
              totalPages={prodMeta.totalPages}
              pageSize={prodLimit}
              onPageChange={onPageChange}
              onPageSizeChange={(size) => {
                onPageSizeChange(size);
                onPageChange(1);
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
}
