import { getJson, apiFetchData } from "@/lib/api-client";
import type { PurchaseOrder } from "@/lib/types";

export const purchaseOrderService = {
  getPurchaseOrders: async (token?: string | null, params?: any) => {
    return getJson<any>("/purchase-orders", token, params);
  },
  getReorderSuggestions: async (token?: string | null, params?: { outletId?: string }) => {
    return getJson<{ suggestions: any[] }>("/purchase-orders/reorder-suggestions", token, params);
  },
  getPurchaseOrder: async (id: string, token?: string | null) => {
    return getJson<{ purchaseOrder: PurchaseOrder }>(`/purchase-orders/${id}`, token);
  },
  createPurchaseOrder: async (data: unknown, token?: string | null) => {
    return apiFetchData<{ purchaseOrder: PurchaseOrder }>("/purchase-orders", {
      method: "POST",
      body: data,
      token
    });
  },
  updatePurchaseOrder: async (id: string, data: unknown, token?: string | null) => {
    return apiFetchData<{ purchaseOrder: PurchaseOrder }>(`/purchase-orders/${id}`, {
      method: "PATCH",
      body: data,
      token
    });
  },
  markSent: async (id: string, via: "email" | "whatsapp" | "print" | "manual", token?: string | null) => {
    return apiFetchData<{ purchaseOrder: PurchaseOrder }>(`/purchase-orders/${id}/mark-sent`, {
      method: "POST",
      body: { via },
      token
    });
  },
  sendEmail: async (id: string, email?: string, token?: string | null) => {
    return apiFetchData<{ purchaseOrder: PurchaseOrder }>(`/purchase-orders/${id}/send-email`, {
      method: "POST",
      body: email ? { email } : {},
      token
    });
  },
  receiveStock: async (id: string, data: unknown, token?: string | null) => {
    return apiFetchData<{ purchaseOrder: PurchaseOrder }>(`/purchase-orders/${id}/receive`, {
      method: "POST",
      body: data,
      token
    });
  },
  recordPayment: async (id: string, data: unknown, token?: string | null) => {
    return apiFetchData<{ purchaseOrder: PurchaseOrder; transaction: any }>(`/purchase-orders/${id}/payments`, {
      method: "POST",
      body: data,
      token
    });
  },
  cancelPurchaseOrder: async (id: string, reason?: string, token?: string | null) => {
    return apiFetchData<{ purchaseOrder: PurchaseOrder }>(`/purchase-orders/${id}/cancel`, {
      method: "POST",
      body: { reason },
      token
    });
  }
};
