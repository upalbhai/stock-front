"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  IndianRupee,
  Phone,
  Mail,
  MapPin,
  ShoppingBag,
  CreditCard,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Modal } from "@/components/ui/modal";
import { Select } from "@/components/ui/select";
import { DataTable } from "@/components/ui/data-table";
import { useAuth } from "@/components/auth/auth-provider";
import { useFeature } from "@/hooks/useFeature";
import { dealerService } from "@/services/dealer.service";
import { purchaseOrderService } from "@/services/purchase-order.service";
import { formatCurrency, formatDateTime } from "@/lib/format";
import type { Dealer, DealerTransaction, PurchaseOrder } from "@/lib/types";
import { toast } from "react-hot-toast";
import { getErrorMessage } from "@/lib/error";
import { APP_ROUTES } from "@/lib/routes";

export default function DealerDetailPage() {
  const params = useParams();
  const id = params.id as string;
  const { token, outletId, user, hasPermission } = useAuth();
  const currency = user?.currency || "INR";
  const qc = useQueryClient();
  const hasPurchaseOrders = useFeature("purchase_orders");
  const canPay = hasPermission("dealers", "collect");

  const [payOpen, setPayOpen] = React.useState(false);
  const [payForm, setPayForm] = React.useState({
    amount: "",
    paymentMethod: "cash",
    referenceNumber: "",
    note: "",
  });

  const { data: dealerData, isLoading } = useQuery({
    queryKey: ["dealer", id],
    queryFn: () => dealerService.getDealer(id, token),
    enabled: Boolean(token && id && hasPurchaseOrders),
  });

  const { data: ledgerData, isLoading: loadingLedger } = useQuery({
    queryKey: ["dealer-ledger", id],
    queryFn: () => dealerService.getDealerLedger(id, token, { limit: 50 }),
    enabled: Boolean(token && id && hasPurchaseOrders),
  });

  const { data: posData, isLoading: loadingPos } = useQuery({
    queryKey: ["dealer-pos", id],
    queryFn: () => purchaseOrderService.getPurchaseOrders(token, { dealerId: id, limit: 50 }),
    enabled: Boolean(token && id && hasPurchaseOrders),
  });

  const payMutation = useMutation({
    mutationFn: (payload: any) => dealerService.addPayment(id, payload, token),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["dealer", id] });
      qc.invalidateQueries({ queryKey: ["dealer-ledger", id] });
      qc.invalidateQueries({ queryKey: ["dealer-pos", id] });
      toast.success("Payment recorded");
      setPayOpen(false);
      setPayForm({ amount: "", paymentMethod: "cash", referenceNumber: "", note: "" });
    },
    onError: (err) => toast.error(getErrorMessage(err, "Failed to record payment")),
  });

  if (!hasPurchaseOrders) {
    return (
      <Card>
        <CardContent className="p-8 text-center text-sm text-muted-foreground">
          Dealers & Purchase Orders is not enabled on your plan.
        </CardContent>
      </Card>
    );
  }

  const dealer: Dealer | undefined = dealerData?.dealer;
  const transactions: DealerTransaction[] = ledgerData?.transactions || [];
  const purchaseOrders: PurchaseOrder[] = posData?.purchaseOrders || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link href={APP_ROUTES.DEALERS}>
            <Button variant="outline" size="sm">
              <ArrowLeft className="h-4 w-4 mr-1" />
              Back
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              {isLoading ? "Loading..." : dealer?.name || "Dealer"}
            </h1>
            {dealer?.contactPerson && (
              <p className="text-sm text-muted-foreground">{dealer.contactPerson}</p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link href={`${APP_ROUTES.PURCHASE_ORDER_NEW}?dealerId=${id}`}>
            <Button variant="outline" size="sm">
              <ShoppingBag className="h-4 w-4 mr-1" />
              New Purchase Order
            </Button>
          </Link>
          {canPay && (dealer?.outstandingPayable || 0) > 0 && (
            <Button
              size="sm"
              onClick={() => {
                setPayForm({
                  amount: String(dealer?.outstandingPayable || 0),
                  paymentMethod: "cash",
                  referenceNumber: "",
                  note: "",
                });
                setPayOpen(true);
              }}
            >
              <CreditCard className="h-4 w-4 mr-1" />
              Pay Dealer
            </Button>
          )}
        </div>
      </div>

      {dealer && (
        <div className="grid gap-4 md:grid-cols-3">
          <Card className="md:col-span-2">
            <CardHeader>
              <CardTitle className="text-base">Dealer Details</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-2 sm:grid-cols-2 text-sm">
              {dealer.phone && (
                <div className="flex items-center gap-2">
                  <Phone className="h-4 w-4 text-muted-foreground" />
                  <span>{dealer.phone}</span>
                </div>
              )}
              {dealer.email && (
                <div className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-muted-foreground" />
                  <span>{dealer.email}</span>
                </div>
              )}
              {dealer.address && (
                <div className="flex items-center gap-2 sm:col-span-2">
                  <MapPin className="h-4 w-4 text-muted-foreground" />
                  <span>{dealer.address}</span>
                </div>
              )}
              <div>
                <span className="text-muted-foreground">GSTIN: </span>
                <span className="font-mono">{dealer.gstin || "—"}</span>
              </div>
              <div>
                <span className="text-muted-foreground">POs Placed: </span>
                <span className="font-medium">{dealerData?.poCount || 0}</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Outstanding Payable</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2 text-2xl font-bold">
                <IndianRupee className="h-5 w-5 text-muted-foreground" />
                <span>{formatCurrency(dealer.outstandingPayable || 0, currency)}</span>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {dealer.outstandingPayable > 0
                  ? "Amount owed to this dealer"
                  : "All bills settled"}
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      <Tabs defaultValue="ledger">
        <TabsList>
          <TabsTrigger value="ledger">Ledger Transactions</TabsTrigger>
          <TabsTrigger value="orders">Purchase Orders ({purchaseOrders.length})</TabsTrigger>
          <TabsTrigger value="products">
            Supplied Products ({dealer?.suppliedProducts?.length || 0})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="ledger" className="mt-4">
          <Card>
            <CardContent className="p-4">
              <DataTable
                loading={loadingLedger}
                data={transactions}
                columns={[
                  {
                    key: "createdAt",
                    header: "Date",
                    render: (tx: DealerTransaction) => (
                      <span className="text-xs">{formatDateTime(tx.createdAt)}</span>
                    ),
                  },
                  {
                    key: "type",
                    header: "Type",
                    render: (tx: DealerTransaction) => (
                      <Badge variant={tx.type === "payment" ? "soft" : "warning"}>
                        {tx.type === "purchase"
                          ? "Stock Received"
                          : tx.type === "payment"
                          ? "Payment Made"
                          : tx.type}
                      </Badge>
                    ),
                  },
                  {
                    key: "note",
                    header: "Reference / Note",
                    render: (tx: DealerTransaction) => (
                      <div className="text-xs">
                        <p>{tx.note || "—"}</p>
                        {tx.referenceNumber && (
                          <p className="text-muted-foreground">Ref: {tx.referenceNumber}</p>
                        )}
                      </div>
                    ),
                  },
                  {
                    key: "credit",
                    header: "+Payable",
                    render: (tx: DealerTransaction) =>
                      tx.credit > 0 ? formatCurrency(tx.credit, currency) : "—",
                  },
                  {
                    key: "debit",
                    header: "-Paid",
                    render: (tx: DealerTransaction) =>
                      tx.debit > 0 ? formatCurrency(tx.debit, currency) : "—",
                  },
                  {
                    key: "balanceAfter",
                    header: "Balance",
                    render: (tx: DealerTransaction) => (
                      <span className="font-medium">
                        {formatCurrency(tx.balanceAfter, currency)}
                      </span>
                    ),
                  },
                ]}
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="orders" className="mt-4">
          <Card>
            <CardContent className="p-4">
              <DataTable
                loading={loadingPos}
                data={purchaseOrders}
                columns={[
                  {
                    key: "poNumber",
                    header: "PO #",
                    render: (po: PurchaseOrder) => (
                      <Link
                        href={APP_ROUTES.purchaseOrderDetail(po._id)}
                        className="font-medium text-primary hover:underline"
                      >
                        {po.poNumber}
                      </Link>
                    ),
                  },
                  {
                    key: "status",
                    header: "Status",
                    render: (po: PurchaseOrder) => <Badge>{po.status}</Badge>,
                  },
                  {
                    key: "total",
                    header: "Ordered Total",
                    render: (po: PurchaseOrder) => formatCurrency(po.total, currency),
                  },
                  {
                    key: "amountDue",
                    header: "Due",
                    render: (po: PurchaseOrder) => formatCurrency(po.amountDue || 0, currency),
                  },
                  {
                    key: "createdAt",
                    header: "Date",
                    render: (po: PurchaseOrder) => (
                      <span className="text-xs">{formatDateTime(po.createdAt)}</span>
                    ),
                  },
                ]}
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="products" className="mt-4">
          <Card>
            <CardContent className="p-4">
              <DataTable
                data={dealer?.suppliedProducts || []}
                columns={[
                  {
                    key: "productId",
                    header: "Product",
                    render: (sp: any) =>
                      typeof sp.productId === "object" ? sp.productId.name : sp.productId,
                  },
                  {
                    key: "lastUnitCost",
                    header: "Last Unit Cost",
                    render: (sp: any) => formatCurrency(sp.lastUnitCost || 0, currency),
                  },
                  {
                    key: "lastOrderedAt",
                    header: "Last Ordered",
                    render: (sp: any) =>
                      sp.lastOrderedAt ? formatDateTime(sp.lastOrderedAt) : "—",
                  },
                ]}
              />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Modal open={payOpen} onClose={() => setPayOpen(false)} title="Record Dealer Payment">
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            payMutation.mutate({
              amount: Number(payForm.amount),
              paymentMethod: payForm.paymentMethod,
              referenceNumber: payForm.referenceNumber || undefined,
              note: payForm.note || undefined,
              outletId: outletId || undefined,
            });
          }}
        >
          <div>
            <label className="block text-xs font-medium mb-1">Amount *</label>
            <Input
              type="number"
              min="0.01"
              step="0.01"
              required
              value={payForm.amount}
              onChange={(e) => setPayForm((f) => ({ ...f, amount: e.target.value }))}
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Payment Method</label>
            <Select
              value={payForm.paymentMethod}
              onValueChange={(val) =>
                setPayForm((f) => ({ ...f, paymentMethod: val }))
              }
              options={[
                { value: "cash", label: "Cash" },
                { value: "upi", label: "UPI" },
                { value: "bank_transfer", label: "Bank Transfer" },
                { value: "cheque", label: "Cheque" },
                { value: "card", label: "Card" },
                { value: "other", label: "Other" },
              ]}
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Reference / UTR</label>
            <Input
              value={payForm.referenceNumber}
              onChange={(e) => setPayForm((f) => ({ ...f, referenceNumber: e.target.value }))}
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Note</label>
            <Input
              value={payForm.note}
              onChange={(e) => setPayForm((f) => ({ ...f, note: e.target.value }))}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setPayOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={payMutation.isPending}>
              {payMutation.isPending ? "Recording..." : "Record Payment"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
