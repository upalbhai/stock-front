"use client";

import * as React from "react";
import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Plus,
  Truck,
  IndianRupee,
  Phone,
  AlertCircle,
  CheckCircle2,
  ArrowRight,
  RefreshCw,
  Search,
  Pencil,
  Trash2,
  ShoppingBag,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Modal } from "@/components/ui/modal";
import { Select } from "@/components/ui/select";
import { DataTable } from "@/components/ui/data-table";
import { StatsCard } from "@/components/ui/stats-card";
import { useAuth } from "@/components/auth/auth-provider";
import { useFeature } from "@/hooks/useFeature";
import { dealerService } from "@/services/dealer.service";
import { formatCurrency } from "@/lib/format";
import type { Dealer } from "@/lib/types";
import toast from "react-hot-toast";
import { getErrorMessage } from "@/lib/error";
import { APP_ROUTES } from "@/lib/routes";
import { useQueryStates, parseAsString, parseAsInteger } from "nuqs";

const emptyDealerForm = {
  name: "",
  contactPerson: "",
  phone: "",
  whatsapp: "",
  email: "",
  gstin: "",
  address: "",
  paymentTermsDays: "0",
  openingBalance: "",
  notes: "",
};

export default function DealersPage() {
  const { user, token, outletId, hasPermission } = useAuth();
  const currency = user?.currency || "INR";
  const qc = useQueryClient();
  const hasPurchaseOrders = useFeature("purchase_orders");

  const canRead = hasPermission("dealers", "read");
  const canCreate = hasPermission("dealers", "create");
  const canUpdate = hasPermission("dealers", "update");
  const canDelete = hasPermission("dealers", "delete");
  const canPay = hasPermission("dealers", "collect");

  const [query, setQuery] = useQueryStates({
    page: parseAsInteger.withDefault(1),
    limit: parseAsInteger.withDefault(10),
    search: parseAsString.withDefault(""),
    hasBalance: parseAsString.withDefault(""),
  });

  const [activeTab, setActiveTab] = React.useState<"all" | "due">("all");
  const [showCreateModal, setShowCreateModal] = React.useState(false);
  const [createForm, setCreateForm] = React.useState(emptyDealerForm);

  const [editingDealer, setEditingDealer] = React.useState<Dealer | null>(null);
  const [editForm, setEditForm] = React.useState(emptyDealerForm);

  const [deletingDealer, setDeletingDealer] = React.useState<Dealer | null>(null);

  const [payingDealer, setPayingDealer] = React.useState<Dealer | null>(null);
  const [payForm, setPayForm] = React.useState({
    amount: "",
    paymentMethod: "cash",
    referenceNumber: "",
    note: "",
  });

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["dealers", query.page, query.limit, query.search, activeTab, outletId],
    queryFn: () =>
      dealerService.getDealers(token, {
        page: query.page,
        limit: query.limit,
        search: query.search || undefined,
        hasBalance: activeTab === "due" ? "true" : undefined,
        outletId: outletId || undefined,
      }),
    enabled: Boolean(token && hasPurchaseOrders && canRead),
  });

  const createMutation = useMutation({
    mutationFn: (payload: any) => dealerService.createDealer(payload, token),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["dealers"] });
      toast.success("Dealer added");
      setShowCreateModal(false);
      setCreateForm(emptyDealerForm);
    },
    onError: (err) => toast.error(getErrorMessage(err, "Failed to add dealer")),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: any }) =>
      dealerService.updateDealer(id, payload, token),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["dealers"] });
      toast.success("Dealer updated");
      setEditingDealer(null);
    },
    onError: (err) => toast.error(getErrorMessage(err, "Failed to update dealer")),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => dealerService.deleteDealer(id, token),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["dealers"] });
      toast.success("Dealer deleted");
      setDeletingDealer(null);
    },
    onError: (err) => toast.error(getErrorMessage(err, "Failed to delete dealer")),
  });

  const payMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: any }) =>
      dealerService.addPayment(id, payload, token),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["dealers"] });
      toast.success("Payment recorded");
      setPayingDealer(null);
      setPayForm({ amount: "", paymentMethod: "cash", referenceNumber: "", note: "" });
    },
    onError: (err) => toast.error(getErrorMessage(err, "Failed to record payment")),
  });

  if (!hasPurchaseOrders) {
    return (
      <Card>
        <CardContent className="p-8 text-center space-y-2">
          <Truck className="h-10 w-10 mx-auto text-muted-foreground" />
          <h2 className="text-lg font-semibold">Dealers & Purchase Orders</h2>
          <p className="text-sm text-muted-foreground">
            This feature is not enabled on your current plan. Upgrade or request{" "}
            <span className="font-medium text-foreground">purchase_orders</span> from your Subscription page.
          </p>
        </CardContent>
      </Card>
    );
  }

  if (!canRead) {
    return (
      <Card>
        <CardContent className="p-8 text-center">
          <p className="text-sm text-muted-foreground">You do not have permission to view dealers.</p>
        </CardContent>
      </Card>
    );
  }

  const dealers: Dealer[] = data?.dealers || [];
  const total: number = data?.total || 0;
  const totalPayable: number = data?.totalPayable || 0;
  const dealersWithDue: number = data?.dealersWithDue || 0;

  const openEdit = (d: Dealer) => {
    setEditingDealer(d);
    setEditForm({
      name: d.name || "",
      contactPerson: d.contactPerson || "",
      phone: d.phone || "",
      whatsapp: d.whatsapp || "",
      email: d.email || "",
      gstin: d.gstin || "",
      address: d.address || "",
      paymentTermsDays: String(d.paymentTermsDays ?? 0),
      openingBalance: "",
      notes: d.notes || "",
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Dealers & Suppliers</h1>
          <p className="text-sm text-muted-foreground">
            Manage suppliers, track payable balances, and place purchase orders.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            <RefreshCw className="h-4 w-4 mr-1" />
            Refresh
          </Button>
          {canCreate && (
            <Button size="sm" onClick={() => setShowCreateModal(true)}>
              <Plus className="h-4 w-4 mr-1" />
              Add Dealer
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatsCard label="Total Dealers" value={total} icon={<Truck className="h-5 w-5" />} />
        <StatsCard
          label="Dealers with Dues"
          value={dealersWithDue}
          color={dealersWithDue > 0 ? "warning" : "default"}
          icon={<AlertCircle className="h-5 w-5" />}
        />
        <StatsCard
          label="Total Payable Due"
          value={formatCurrency(totalPayable, currency)}
          color={totalPayable > 0 ? "danger" : "success"}
          icon={<IndianRupee className="h-5 w-5" />}
        />
      </div>

      <Card>
        <CardContent className="p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Tabs
              value={activeTab}
              onValueChange={(v) => {
                setActiveTab(v as "all" | "due");
                setQuery({ page: 1 });
              }}
            >
              <TabsList>
                <TabsTrigger value="all">All Dealers</TabsTrigger>
                <TabsTrigger value="due">Payable Due</TabsTrigger>
              </TabsList>
            </Tabs>

            <div className="relative w-full sm:w-72">
              <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search name, phone, GSTIN..."
                className="pl-9"
                value={query.search}
                onChange={(e) => setQuery({ search: e.target.value, page: 1 })}
              />
            </div>
          </div>

          <DataTable
            loading={isLoading}
            data={dealers}
            columns={[
              {
                key: "name",
                header: "Dealer",
                render: (d: Dealer) => (
                  <div>
                    <Link
                      href={APP_ROUTES.dealerDetail(d._id)}
                      className="font-medium text-primary hover:underline"
                    >
                      {d.name}
                    </Link>
                    {d.contactPerson && (
                      <p className="text-xs text-muted-foreground">{d.contactPerson}</p>
                    )}
                  </div>
                ),
              },
              {
                key: "phone",
                header: "Contact",
                render: (d: Dealer) => (
                  <div className="text-xs space-y-0.5">
                    {d.phone && (
                      <div className="flex items-center gap-1">
                        <Phone className="h-3 w-3 text-muted-foreground" />
                        <span>{d.phone}</span>
                      </div>
                    )}
                    {d.email && <p className="text-muted-foreground">{d.email}</p>}
                  </div>
                ),
              },
              {
                key: "gstin",
                header: "GSTIN",
                render: (d: Dealer) => (
                  <span className="text-xs font-mono">{d.gstin || "—"}</span>
                ),
              },
              {
                key: "outstandingPayable",
                header: "Payable Due",
                render: (d: Dealer) =>
                  d.outstandingPayable > 0 ? (
                    <Badge variant="warning">{formatCurrency(d.outstandingPayable, currency)}</Badge>
                  ) : (
                    <Badge variant="soft">
                      <CheckCircle2 className="h-3 w-3 mr-1" />
                      Settled
                    </Badge>
                  ),
              },
              {
                key: "actions",
                header: "Actions",
                render: (d: Dealer) => (
                  <div className="flex items-center gap-1.5">
                    <Link href={`${APP_ROUTES.PURCHASE_ORDER_NEW}?dealerId=${d._id}`}>
                      <Button variant="outline" size="sm" title="New Purchase Order">
                        <ShoppingBag className="h-3.5 w-3.5 mr-1" />
                        Order
                      </Button>
                    </Link>
                    {canPay && d.outstandingPayable > 0 && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setPayingDealer(d);
                          setPayForm({
                            amount: String(d.outstandingPayable),
                            paymentMethod: "cash",
                            referenceNumber: "",
                            note: "",
                          });
                        }}
                      >
                        Pay
                      </Button>
                    )}
                    {canUpdate && (
                      <Button variant="ghost" size="sm" onClick={() => openEdit(d)}>
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                    )}
                    {canDelete && (
                      <Button variant="ghost" size="sm" onClick={() => setDeletingDealer(d)}>
                        <Trash2 className="h-3.5 w-3.5 text-destructive" />
                      </Button>
                    )}
                    <Link href={APP_ROUTES.dealerDetail(d._id)}>
                      <Button variant="ghost" size="sm">
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    </Link>
                  </div>
                ),
              },
            ]}
          />
        </CardContent>
      </Card>

      {/* Create Dealer Modal */}
      <Modal
        open={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        title="Add New Dealer"
      >
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            createMutation.mutate({
              outletId: outletId || null,
              name: createForm.name,
              contactPerson: createForm.contactPerson || undefined,
              phone: createForm.phone || undefined,
              whatsapp: createForm.whatsapp || undefined,
              email: createForm.email || undefined,
              gstin: createForm.gstin || undefined,
              address: createForm.address || undefined,
              paymentTermsDays: Number(createForm.paymentTermsDays || 0),
              openingBalance: createForm.openingBalance ? Number(createForm.openingBalance) : 0,
              notes: createForm.notes || undefined,
            });
          }}
        >
          <div>
            <label className="block text-xs font-medium mb-1">Dealer / Company Name *</label>
            <Input
              required
              value={createForm.name}
              onChange={(e) => setCreateForm((f) => ({ ...f, name: e.target.value }))}
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium mb-1">Contact Person</label>
              <Input
                value={createForm.contactPerson}
                onChange={(e) => setCreateForm((f) => ({ ...f, contactPerson: e.target.value }))}
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Phone</label>
              <Input
                value={createForm.phone}
                onChange={(e) => setCreateForm((f) => ({ ...f, phone: e.target.value }))}
              />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium mb-1">WhatsApp Number</label>
              <Input
                value={createForm.whatsapp}
                onChange={(e) => setCreateForm((f) => ({ ...f, whatsapp: e.target.value }))}
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Email</label>
              <Input
                type="email"
                value={createForm.email}
                onChange={(e) => setCreateForm((f) => ({ ...f, email: e.target.value }))}
              />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium mb-1">GSTIN</label>
              <Input
                value={createForm.gstin}
                onChange={(e) => setCreateForm((f) => ({ ...f, gstin: e.target.value.toUpperCase() }))}
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Opening Payable Balance</label>
              <Input
                type="number"
                min="0"
                step="0.01"
                value={createForm.openingBalance}
                onChange={(e) => setCreateForm((f) => ({ ...f, openingBalance: e.target.value }))}
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Address</label>
            <Input
              value={createForm.address}
              onChange={(e) => setCreateForm((f) => ({ ...f, address: e.target.value }))}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setShowCreateModal(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={createMutation.isPending}>
              {createMutation.isPending ? "Saving..." : "Save Dealer"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Edit Dealer Modal */}
      <Modal
        open={Boolean(editingDealer)}
        onClose={() => setEditingDealer(null)}
        title="Edit Dealer"
      >
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (!editingDealer) return;
            updateMutation.mutate({
              id: editingDealer._id,
              payload: {
                name: editForm.name,
                contactPerson: editForm.contactPerson,
                phone: editForm.phone,
                whatsapp: editForm.whatsapp,
                email: editForm.email,
                gstin: editForm.gstin,
                address: editForm.address,
                paymentTermsDays: Number(editForm.paymentTermsDays || 0),
                notes: editForm.notes,
              },
            });
          }}
        >
          <div>
            <label className="block text-xs font-medium mb-1">Dealer / Company Name *</label>
            <Input
              required
              value={editForm.name}
              onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))}
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium mb-1">Contact Person</label>
              <Input
                value={editForm.contactPerson}
                onChange={(e) => setEditForm((f) => ({ ...f, contactPerson: e.target.value }))}
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Phone</label>
              <Input
                value={editForm.phone}
                onChange={(e) => setEditForm((f) => ({ ...f, phone: e.target.value }))}
              />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium mb-1">WhatsApp Number</label>
              <Input
                value={editForm.whatsapp}
                onChange={(e) => setEditForm((f) => ({ ...f, whatsapp: e.target.value }))}
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Email</label>
              <Input
                type="email"
                value={editForm.email}
                onChange={(e) => setEditForm((f) => ({ ...f, email: e.target.value }))}
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">GSTIN</label>
            <Input
              value={editForm.gstin}
              onChange={(e) => setEditForm((f) => ({ ...f, gstin: e.target.value.toUpperCase() }))}
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Address</label>
            <Input
              value={editForm.address}
              onChange={(e) => setEditForm((f) => ({ ...f, address: e.target.value }))}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setEditingDealer(null)}>
              Cancel
            </Button>
            <Button type="submit" disabled={updateMutation.isPending}>
              {updateMutation.isPending ? "Updating..." : "Update Dealer"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Pay Dealer Modal */}
      <Modal
        open={Boolean(payingDealer)}
        onClose={() => setPayingDealer(null)}
        title={`Record Payment — ${payingDealer?.name || ""}`}
      >
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (!payingDealer) return;
            payMutation.mutate({
              id: payingDealer._id,
              payload: {
                amount: Number(payForm.amount),
                paymentMethod: payForm.paymentMethod,
                referenceNumber: payForm.referenceNumber || undefined,
                note: payForm.note || undefined,
                outletId: outletId || undefined,
              },
            });
          }}
        >
          <p className="text-sm text-muted-foreground">
            Outstanding Payable:{" "}
            <strong className="text-foreground">
              {formatCurrency(payingDealer?.outstandingPayable || 0, currency)}
            </strong>
          </p>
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
                { value: "bank_transfer", label: "Bank Transfer / NEFT / RTGS" },
                { value: "cheque", label: "Cheque" },
                { value: "card", label: "Card" },
                { value: "other", label: "Other" },
              ]}
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Reference / UTR / Cheque #</label>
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
            <Button type="button" variant="outline" onClick={() => setPayingDealer(null)}>
              Cancel
            </Button>
            <Button type="submit" disabled={payMutation.isPending}>
              {payMutation.isPending ? "Recording..." : "Record Payment"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <Modal
        open={Boolean(deletingDealer)}
        onClose={() => setDeletingDealer(null)}
        title="Delete Dealer"
      >
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Are you sure you want to delete <strong>{deletingDealer?.name}</strong>?
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDeletingDealer(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={deleteMutation.isPending}
              onClick={() => deletingDealer && deleteMutation.mutate(deletingDealer._id)}
            >
              {deleteMutation.isPending ? "Deleting..." : "Delete"}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
