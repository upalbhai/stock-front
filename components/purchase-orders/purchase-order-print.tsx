"use client";

import { createPortal } from "react-dom";
import { formatCurrency, formatDateTime } from "@/lib/format";
import type { PurchaseOrder, Dealer } from "@/lib/types";

type Props = {
  po: PurchaseOrder;
  businessName?: string;
  businessAddress?: string;
  businessPhone?: string;
  businessGstin?: string;
  currency?: string;
  showPricing?: boolean;
};

export function PurchaseOrderPrint({
  po,
  businessName,
  businessAddress,
  businessPhone,
  businessGstin,
  currency = "INR",
  showPricing = false,
}: Props) {
  const dealer = typeof po.dealerId === "object" ? (po.dealerId as Dealer) : null;
  const outlet = typeof po.outletId === "object" ? po.outletId : null;

  if (typeof document === "undefined") return null;

  // Print outside the dashboard's scroll container so long orders can span pages.
  return createPortal(
    <div className="po-print-container hidden bg-white text-black text-sm [overflow-wrap:anywhere]">
      <style jsx global>{`
        @media print {
          body > :not(.po-print-container) {
            display: none !important;
          }
          body > .po-print-container {
            display: block !important;
            color-scheme: light;
          }
          .po-print-container tr {
            break-inside: avoid;
          }
        }
      `}</style>

      <div className="flex justify-between items-start border-b-2 border-[#000000] pb-4 mb-4">
        <div>
          <h1 className="text-xl font-bold uppercase tracking-wide">Purchase Order</h1>
          <p className="text-base font-semibold mt-1">{po.poNumber}</p>
          <p className="text-xs text-[#4b5563] mt-0.5">Date: {formatDateTime(po.orderDate || po.createdAt)}</p>
          {po.expectedDeliveryDate && (
            <p className="text-xs text-[#4b5563]">
              Expected Delivery: {new Date(po.expectedDeliveryDate).toLocaleDateString()}
            </p>
          )}
        </div>
        <div className="text-right text-xs">
          <p className="font-bold text-sm">{businessName || "Store"}</p>
          {outlet?.name && <p>Outlet: {outlet.name}</p>}
          {(outlet?.address || businessAddress) && <p>{outlet?.address || businessAddress}</p>}
          {(outlet?.phone || businessPhone) && <p>Ph: {outlet?.phone || businessPhone}</p>}
          {businessGstin && <p>GSTIN: {businessGstin}</p>}
        </div>
      </div>

      {dealer && (
        <div className="mb-4 p-3 border border-[#d1d5db] rounded text-xs">
          <p className="font-bold uppercase text-[11px] text-[#4b5563] mb-1">To Dealer / Supplier</p>
          <p className="font-semibold text-sm">{dealer.name}</p>
          {dealer.contactPerson && <p>Attn: {dealer.contactPerson}</p>}
          {dealer.address && <p>{dealer.address}</p>}
          {dealer.phone && <p>Ph: {dealer.phone}</p>}
          {dealer.gstin && <p>GSTIN: {dealer.gstin}</p>}
        </div>
      )}

      <table className="w-full border-collapse border border-[#d1d5db] text-xs mb-4">
        <thead>
          <tr className="bg-[#f3f4f6]">
            <th className="border border-[#d1d5db] p-2 text-left">#</th>
            <th className="border border-[#d1d5db] p-2 text-left">Item</th>
            <th className="border border-[#d1d5db] p-2 text-right">Qty</th>
            {showPricing && (
              <>
                <th className="border border-[#d1d5db] p-2 text-right">Unit Cost</th>
                <th className="border border-[#d1d5db] p-2 text-right">Tax %</th>
                <th className="border border-[#d1d5db] p-2 text-right">Total</th>
              </>
            )}
          </tr>
        </thead>
        <tbody>
          {po.items.map((item, idx) => (
            <tr key={`${item.productId}-${idx}`}>
              <td className="border border-[#d1d5db] p-2">{idx + 1}</td>
              <td className="border border-[#d1d5db] p-2">
                <span className="font-medium">{item.name}</span>
                {item.sku && <span className="text-[#6b7280] ml-1">({item.sku})</span>}
              </td>
              <td className="border border-[#d1d5db] p-2 text-right">
                {item.orderedQty} {item.unit}
              </td>
              {showPricing && (
                <>
                  <td className="border border-[#d1d5db] p-2 text-right">
                    {formatCurrency(item.unitCost, currency)}
                  </td>
                  <td className="border border-[#d1d5db] p-2 text-right">{item.taxRate || 0}%</td>
                  <td className="border border-[#d1d5db] p-2 text-right font-medium">
                    {formatCurrency(item.lineTotal, currency)}
                  </td>
                </>
              )}
            </tr>
          ))}
        </tbody>
      </table>

      {showPricing && (
        <div className="flex justify-end break-inside-avoid">
          <div className="w-64 space-y-1 text-xs">
            <div className="flex justify-between">
              <span>Subtotal:</span>
              <span>{formatCurrency(po.subtotal, currency)}</span>
            </div>
            {po.taxTotal > 0 && (
              <div className="flex justify-between">
                <span>Tax:</span>
                <span>{formatCurrency(po.taxTotal, currency)}</span>
              </div>
            )}
            {po.shippingCharge > 0 && (
              <div className="flex justify-between">
                <span>Shipping:</span>
                <span>{formatCurrency(po.shippingCharge, currency)}</span>
              </div>
            )}
            {po.discount > 0 && (
              <div className="flex justify-between">
                <span>Discount:</span>
                <span>-{formatCurrency(po.discount, currency)}</span>
              </div>
            )}
            <div className="flex justify-between font-bold text-sm border-t border-[#000000] pt-1">
              <span>Grand Total:</span>
              <span>{formatCurrency(po.total, currency)}</span>
            </div>
          </div>
        </div>
      )}

      {po.notes && (
        <div className="mt-4 pt-3 border-t border-[#d1d5db] text-xs">
          <p className="font-semibold">Notes:</p>
          <p className="text-[#4b5563]">{po.notes}</p>
        </div>
      )}
    </div>,
    document.body,
  );
}
