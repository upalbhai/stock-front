import { getJson, apiFetchData } from "@/lib/api-client";
import type { Dealer } from "@/lib/types";

export const dealerService = {
  getDealers: async (token?: string | null, params?: any) => {
    return getJson<any>("/dealers", token, params);
  },
  getDealer: async (id: string, token?: string | null) => {
    return getJson<{ dealer: Dealer; poCount: number }>(`/dealers/${id}`, token);
  },
  getDealerLedger: async (id: string, token?: string | null, params?: any) => {
    return getJson<any>(`/dealers/${id}/ledger`, token, params);
  },
  createDealer: async (data: unknown, token?: string | null) => {
    return apiFetchData<{ dealer: Dealer }>("/dealers", { method: "POST", body: data, token });
  },
  updateDealer: async (id: string, data: unknown, token?: string | null) => {
    return apiFetchData<{ dealer: Dealer }>(`/dealers/${id}`, { method: "PATCH", body: data, token });
  },
  deleteDealer: async (id: string, token?: string | null) => {
    return apiFetchData<{ dealerId: string }>(`/dealers/${id}`, { method: "DELETE", token });
  },
  addPayment: async (id: string, data: unknown, token?: string | null) => {
    return apiFetchData<{ transaction: any; dealer: Dealer }>(`/dealers/${id}/payments`, {
      method: "POST",
      body: data,
      token
    });
  }
};
