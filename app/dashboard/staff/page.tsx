"use client";

import * as React from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Plus,
  Pencil,
  Trash2,
  Key,
  Users,
  Shield,
  Store,
  CheckCircle2,
  Phone,
  Check,
  ChevronDown,
  Sparkles,
  UserCheck,
  UserX,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Modal } from "@/components/ui/modal";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ChangePasswordDialog } from "@/components/users/change-password-dialog";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { DataTable } from "@/components/ui/data-table";
import { useAuth } from "@/components/auth/auth-provider";
import { cn } from "@/lib/utils";
import { userService } from "@/services/user.service";
import { roleService } from "@/services/role.service";
import { outletService } from "@/services/outlet.service";
import type { StaffUser } from "@/lib/types";
import toast from "react-hot-toast";
import { getErrorMessage } from "@/lib/error";
import { useForm, type FieldErrors } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useQueryState, parseAsString } from "nuqs";

type ModuleGroup = {
  groupName: string;
  icon: string;
  modules: {
    key: string;
    label: string;
    actions: string[];
  }[];
};

const MODULE_GROUPS: ModuleGroup[] = [
  {
    groupName: "Sales & POS Operations",
    icon: "🛒",
    modules: [
      { key: "billing", label: "Billing & Register", actions: ["create", "read", "update", "refund", "void", "print"] },
      { key: "invoices", label: "GST Tax Invoices", actions: ["create", "read", "print", "export"] },
      { key: "customers", label: "Customer Khata", actions: ["create", "read", "update", "delete", "collect"] },
      { key: "transactions", label: "Cash Transactions", actions: ["read", "export"] },
    ],
  },
  {
    groupName: "Inventory & Catalog",
    icon: "📦",
    modules: [
      { key: "products", label: "Products & Pricing", actions: ["create", "read", "update", "delete", "export"] },
      { key: "categories", label: "Categories", actions: ["create", "read", "update", "delete"] },
      { key: "units", label: "Measurement Units", actions: ["create", "read", "update", "delete"] },
      { key: "inventory", label: "Stock Adjustments", actions: ["create", "read", "update"] },
      { key: "stock_transfers", label: "Outlet Transfers", actions: ["create", "read", "approve", "void"] },
    ],
  },
  {
    groupName: "Finance & Performance",
    icon: "📊",
    modules: [
      { key: "expenses", label: "Operating Expenses", actions: ["create", "read", "void"] },
      { key: "reports", label: "Financial Reports", actions: ["read", "export", "print"] },
      { key: "analytics", label: "Analytics Insights", actions: ["read"] },
    ],
  },
  {
    groupName: "Administration & Control",
    icon: "⚙️",
    modules: [
      { key: "users", label: "Staff & Users", actions: ["create", "read", "update", "delete"] },
      { key: "outlets", label: "Store Outlets", actions: ["create", "read", "update"] },
      { key: "roles", label: "Roles & RBAC", actions: ["create", "read", "update", "delete"] },
      { key: "settings", label: "Franchise Settings", actions: ["read", "update"] },
      { key: "audit_logs", label: "System Audit Logs", actions: ["read", "export"] },
      { key: "dashboard", label: "Dashboard Overview", actions: ["read"] },
    ],
  },
];

const staffSchema = z.object({
  name: z.string().trim().min(2, "Full name must be at least 2 characters"),
  phone: z
    .string()
    .trim()
    .refine((val) => val === "" || val.length >= 10, "Phone number must be at least 10 digits"),
  email: z.string().trim().email("Invalid email address"),
  role: z.string().min(1, "Role is required"),
  roleId: z.string().nullable().optional(),
  outletIds: z.array(z.string()),
  isActive: z.boolean().optional(),
  customPermissions: z.record(z.string(), z.array(z.string())).optional(),
});

type StaffFormValues = z.infer<typeof staffSchema>;

function getStaffInitials(name: string): string {
  if (!name) return "ST";
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

export default function StaffPage() {
  const { token, hasPermission } = useAuth();
  const qc = useQueryClient();
  const [search, setSearch] = useQueryState("search", parseAsString.withDefault(""));
  const [showModal, setShowModal] = React.useState(false);
  const [editId, setEditId] = React.useState<string | null>(null);
  const [deleteId, setDeleteId] = React.useState<string | null>(null);
  const [showPermissions, setShowPermissions] = React.useState(false);

  const canCreate = hasPermission("users", "create");
  const canUpdate = hasPermission("users", "update");
  const canDelete = hasPermission("users", "delete");

  // Password change states
  const [showPasswordModal, setShowPasswordModal] = React.useState(false);
  const [passwordUser, setPasswordUser] = React.useState<StaffUser | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<StaffFormValues>({
    resolver: zodResolver(staffSchema),
    defaultValues: {
      name: "",
      phone: "",
      email: "",
      role: "staff",
      roleId: "",
      outletIds: [],
      isActive: true,
      customPermissions: {},
    },
  });

  const watchedRole = watch("role");
  const watchedRoleId = watch("roleId") || "";
  const watchedOutletIds = watch("outletIds") || [];
  const watchedIsActive = watch("isActive") ?? true;
  const watchedCustomPermissions = watch("customPermissions") || {};

  const toggleAction = (module: string, action: string) => {
    const cur = watchedCustomPermissions[module] || [];
    const next = cur.includes(action) ? cur.filter((a) => a !== action) : [...cur, action];
    setValue(
      "customPermissions",
      { ...watchedCustomPermissions, [module]: next },
      { shouldDirty: true, shouldTouch: true }
    );
  };

  const { data: staffData, isLoading, refetch } = useQuery({
    queryKey: ["staff", search],
    queryFn: () => userService.getUsers(token, { search: search || undefined }),
    enabled: Boolean(token),
  });
  const { data: rolesData } = useQuery({
    queryKey: ["roles"],
    queryFn: () => roleService.getRoles(token),
    enabled: Boolean(token),
  });
  const { data: outletsData } = useQuery({
    queryKey: ["outlets"],
    queryFn: () => outletService.getOutlets(token),
    enabled: Boolean(token),
  });

  const saveMutation = useMutation({
    mutationFn: (body: StaffFormValues) => {
      const permissionsArray = Object.entries(body.customPermissions || {})
        .filter(([, actions]) => Array.isArray(actions) && actions.length > 0)
        .map(([module, actions]) => ({ module, actions }));

      const payload: Record<string, unknown> = {
        name: body.name.trim(),
        email: body.email.trim().toLowerCase(),
        role: body.role,
        roleId: body.roleId || null,
        outletIds: body.outletIds || [],
        customPermissions: permissionsArray,
      };

      if (body.phone && body.phone.trim()) {
        payload.phone = body.phone.trim();
      }
      if (editId && body.isActive !== undefined) {
        payload.isActive = body.isActive;
      }

      return editId
        ? userService.updateUser(editId, payload, token)
        : userService.createUser(payload, token);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["staff"] });
      setShowModal(false);
      toast.success(editId ? "Staff member profile & permissions updated" : "Staff member registered successfully");
    },
    onError: (err: any) => toast.error(getErrorMessage(err, "Failed to save staff")),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => userService.deleteUser(id, token),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["staff"] });
      setDeleteId(null);
      toast.success("Staff account deactivated successfully");
    },
    onError: (err: any) => toast.error(getErrorMessage(err, "Failed to delete staff")),
  });

  const handleChangePassword = async (userId: string, newPassword: string) => {
    await userService.changeUserPassword(userId, newPassword, token);
  };

  const users: StaffUser[] = staffData?.users ?? [];
  const roles = rolesData?.roles ?? [];
  const outlets = outletsData?.data?.outlets ?? [];

  const outletNameMap = React.useMemo(() => {
    const map = new Map<string, string>();
    for (const o of outlets) {
      map.set(o._id, o.name);
    }
    return map;
  }, [outlets]);

  const activeStaff = React.useMemo(() => users.filter((u) => u.isActive), [users]);
  const managersCount = React.useMemo(
    () => users.filter((u) => u.role === "manager" || u.role === "owner").length,
    [users]
  );

  const selectedRoleObj = roles.find((r: any) => r._id === watchedRoleId);

  const customOverrideCount = React.useMemo(() => {
    return Object.values(watchedCustomPermissions).reduce(
      (sum, actions) => sum + (Array.isArray(actions) ? actions.length : 0),
      0
    );
  }, [watchedCustomPermissions]);

  const openCreate = () => {
    setEditId(null);
    setShowPermissions(false);
    reset({
      name: "",
      phone: "",
      email: "",
      role: "staff",
      roleId: roles.length > 0 ? roles[0]._id : "",
      outletIds: [],
      isActive: true,
      customPermissions: {},
    });
    setShowModal(true);
  };

  const openEdit = (u: StaffUser) => {
    setEditId(u._id);
    const perms: Record<string, string[]> = {};
    for (const p of u.customPermissions || []) {
      if (p.module && Array.isArray(p.actions) && p.actions.length > 0) {
        perms[p.module] = [...p.actions];
      }
    }
    setShowPermissions(Object.keys(perms).length > 0);
    const normalizedOutlets = (u.outletIds || []).map((o: any) =>
      typeof o === "string" ? o : o?._id ?? ""
    ).filter(Boolean);

    reset({
      name: u.name || "",
      phone: u.phone || "",
      email: u.email ?? "",
      role: u.role || "staff",
      roleId: typeof u.roleId === "object" ? u.roleId?._id ?? "" : u.roleId ?? "",
      outletIds: normalizedOutlets,
      isActive: u.isActive ?? true,
      customPermissions: perms,
    });
    setShowModal(true);
  };

  const onSubmit = (data: StaffFormValues) => {
    if (!editId && (!data.phone || data.phone.trim().length < 10)) {
      toast.error("Phone number (at least 10 digits) is required for new staff");
      return;
    }
    saveMutation.mutate(data);
  };

  const onInvalid = (formErrors: FieldErrors<StaffFormValues>) => {
    const firstError = Object.values(formErrors).find((err) => typeof err?.message === "string");
    toast.error(
      typeof firstError?.message === "string"
        ? firstError.message
        : "Please check the highlighted form fields"
    );
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Team & Staff Accounts
            </h1>
            <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 text-xs">
              Workforce
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground mt-0.5">
            Manage cashier terminals, store managers, assigned outlets, and per-user permission overrides.
          </p>
        </div>

        {canCreate && (
          <Button
            id="add-staff-btn"
            onClick={openCreate}
            className="h-10 px-4 text-xs font-semibold gap-1.5 shadow-xs cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Add Staff Member</span>
          </Button>
        )}
      </div>

      {/* Overview KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        <Card className="border border-border/70 bg-card shadow-2xs hover:shadow-xs transition-shadow">
          <CardContent className="p-4 flex items-center justify-between">
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                Total Staff
              </p>
              <p className="text-xl font-extrabold text-foreground tracking-tight mt-1 truncate">
                {users.length} Members
              </p>
              <p className="text-[11px] text-muted-foreground mt-0.5">Registered team accounts</p>
            </div>
            <div className="h-10 w-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0 border border-primary/20">
              <Users className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border border-border/70 bg-card shadow-2xs hover:shadow-xs transition-shadow">
          <CardContent className="p-4 flex items-center justify-between">
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                Active Staff
              </p>
              <p className="text-xl font-extrabold text-emerald-600 dark:text-emerald-400 tracking-tight mt-1 truncate">
                {activeStaff.length} Online
              </p>
              <p className="text-[11px] text-muted-foreground mt-0.5">Authorized for POS checkouts</p>
            </div>
            <div className="h-10 w-10 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0 border border-emerald-500/20">
              <CheckCircle2 className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border border-border/70 bg-card shadow-2xs hover:shadow-xs transition-shadow">
          <CardContent className="p-4 flex items-center justify-between">
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                Managers & Leads
              </p>
              <p className="text-xl font-extrabold text-indigo-600 dark:text-indigo-400 tracking-tight mt-1 truncate">
                {managersCount} Leaders
              </p>
              <p className="text-[11px] text-muted-foreground mt-0.5">Store & franchise supervisors</p>
            </div>
            <div className="h-10 w-10 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0 border border-indigo-500/20">
              <Shield className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border border-border/70 bg-card shadow-2xs hover:shadow-xs transition-shadow">
          <CardContent className="p-4 flex items-center justify-between">
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                Store Outlets
              </p>
              <p className="text-xl font-extrabold text-foreground tracking-tight mt-1 truncate">
                {outlets.length} Branches
              </p>
              <p className="text-[11px] text-muted-foreground mt-0.5">Active retail locations</p>
            </div>
            <div className="h-10 w-10 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 border border-amber-500/20">
              <Store className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Staff Directory Table */}
      <DataTable
        title="Staff Directory"
        description="Active terminal users, assigned security roles, custom overrides, and branch authorizations."
        isLoading={isLoading}
        data={users}
        keyExtractor={(u) => u._id}
        searchQuery={search}
        onSearchChange={setSearch}
        onRefetch={() => refetch()}
        placeholderText="Search team member by name, phone, or email..."
        emptyStateText="No staff members registered yet."
        columns={[
          {
            key: "name",
            header: "Staff Member",
            render: (u) => (
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary font-bold text-sm tracking-wide border border-primary/20 shadow-2xs">
                  {getStaffInitials(u.name)}
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-sm text-foreground truncate">{u.name}</p>
                  <div className="flex items-center gap-2 mt-0.5 text-xs text-muted-foreground">
                    {u.phone && (
                      <span className="font-mono flex items-center gap-1">
                        <Phone className="h-3 w-3" />
                        {u.phone}
                      </span>
                    )}
                    {u.email && (
                      <span className="truncate hidden sm:inline">
                        {u.phone ? "• " : ""}
                        {u.email}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ),
          },
          {
            key: "role",
            header: "Security Role & Overrides",
            render: (u) => {
              const customCount = (u.customPermissions || []).reduce(
                (acc, p) => acc + (p.actions?.length || 0),
                0
              );
              return (
                <div className="flex flex-col items-start gap-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <Badge
                      variant={
                        u.role === "owner"
                          ? "default"
                          : u.role === "manager"
                            ? "soft"
                            : "secondary"
                      }
                      className="capitalize font-semibold text-xs"
                    >
                      {typeof u.roleId === "object" && u.roleId?.name ? u.roleId.name : u.role}
                    </Badge>
                    {customCount > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 px-1.5 py-0.5 text-[10px] font-semibold">
                        <Sparkles className="h-2.5 w-2.5" />
                        +{customCount} custom
                      </span>
                    )}
                  </div>
                  {u.role === "owner" && (
                    <p className="text-[10px] text-muted-foreground">Full Franchise Access</p>
                  )}
                </div>
              );
            },
          },
          {
            key: "outletIds",
            header: "Assigned Outlets",
            render: (u) => {
              const ids = (u.outletIds || []).map((o: any) => (typeof o === "string" ? o : o?._id));
              if (ids.length === 0) {
                return (
                  <span className="text-xs font-mono font-medium text-foreground bg-muted/60 px-2 py-0.5 rounded border border-border/40">
                    All Outlets
                  </span>
                );
              }
              return (
                <div className="flex flex-wrap gap-1 max-w-[220px]">
                  {ids.slice(0, 2).map((id: string) => (
                    <span
                      key={id}
                      className="text-[11px] font-medium text-foreground bg-muted/60 px-2 py-0.5 rounded border border-border/40 truncate max-w-[120px]"
                    >
                      {outletNameMap.get(id) || "Outlet"}
                    </span>
                  ))}
                  {ids.length > 2 && (
                    <span className="text-[11px] font-mono text-muted-foreground bg-muted/40 px-1.5 py-0.5 rounded border border-border/40">
                      +{ids.length - 2}
                    </span>
                  )}
                </div>
              );
            },
          },
          {
            key: "isActive",
            header: "Status",
            render: (u) =>
              u.isActive ? (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg text-xs font-semibold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Active
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg text-xs font-semibold bg-rose-500/10 text-rose-700 dark:text-rose-400 border border-rose-500/20">
                  <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
                  Inactive
                </span>
              ),
          },
          ...(canUpdate || canDelete
            ? [
              {
                key: "actions",
                header: "",
                className: "text-right",
                render: (u: StaffUser) => (
                  <div className="flex items-center justify-end gap-1.5">
                    {canUpdate && (
                      <>
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 px-2.5 text-xs font-medium gap-1 text-muted-foreground hover:text-foreground cursor-pointer"
                          onClick={() => openEdit(u)}
                          title="Edit Staff Member & Permissions"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          <span className="hidden xl:inline">Edit</span>
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 w-8 p-0 text-muted-foreground hover:text-blue-600 hover:border-blue-500/30 cursor-pointer"
                          onClick={() => {
                            setPasswordUser(u);
                            setShowPasswordModal(true);
                          }}
                          title="Change Password"
                        >
                          <Key className="h-3.5 w-3.5" />
                        </Button>
                      </>
                    )}
                    {canDelete && u.role !== "owner" && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive hover:border-destructive/30 cursor-pointer"
                        onClick={() => setDeleteId(u._id)}
                        title="Deactivate Staff Account"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                ),
              },
            ]
            : []),
        ]}
      />

      {/* Add / Edit Staff Modal */}
      <Modal
        open={showModal && (editId ? canUpdate : canCreate)}
        onClose={() => setShowModal(false)}
        title={editId ? "Edit Staff Account & Permissions" : "Add Staff Member"}
        description="Configure employee credentials, security role, outlet access, and granular permission overrides."
        size="xl"
      >
        <form className="space-y-4" onSubmit={handleSubmit(onSubmit, onInvalid)}>
          {/* Account Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Full Name *
              </label>
              <Input
                id="staff-name"
                {...register("name")}
                placeholder="e.g. Anand Patel"
                className="h-10 text-sm"
              />
              {errors.name && <p className="text-[11px] text-destructive mt-1">{errors.name.message}</p>}
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Phone Number {editId ? "(Optional)" : "*"}
              </label>
              <Input
                id="staff-phone"
                {...register("phone")}
                placeholder="+91 98765 43210"
                className="h-10 text-sm font-mono"
              />
              {errors.phone && <p className="text-[11px] text-destructive mt-1">{errors.phone.message}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Email Address *
              </label>
              <Input
                id="staff-email"
                type="email"
                placeholder="anand@store.com"
                {...register("email")}
                className="h-10 text-sm"
              />
              {errors.email && <p className="text-[11px] text-destructive mt-1">{errors.email.message}</p>}
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Security Role *
              </label>
              <Select
                id="staff-combined-role"
                value={watchedRole === "owner" ? "owner" : watchedRoleId}
                onValueChange={(v) => {
                  if (v === "owner") {
                    setValue("role", "owner", { shouldValidate: true });
                    setValue("roleId", "", { shouldValidate: true });
                  } else {
                    const selected = roles.find((r: any) => r._id === v);
                    const isManager = selected?.name.toLowerCase().includes("manager");
                    setValue("role", isManager ? "manager" : "staff", { shouldValidate: true });
                    setValue("roleId", v, { shouldValidate: true });
                  }
                }}
                options={[
                  ...(watchedRole === "owner" ? [{ value: "owner", label: "Owner (Full Admin Access)" }] : []),
                  ...roles.map((r: any) => ({ value: r._id, label: r.name })),
                ]}
                disabled={watchedRole === "owner"}
              />
              {errors.role && <p className="text-[11px] text-destructive mt-1">{errors.role.message}</p>}
            </div>
          </div>

          {/* Account Active Toggle when editing non-owner */}
          {editId && watchedRole !== "owner" && (
            <div className="flex items-center justify-between rounded-xl border border-border/70 bg-muted/20 px-3.5 py-2.5">
              <div className="flex items-center gap-2.5">
                {watchedIsActive ? (
                  <UserCheck className="h-4 w-4 text-emerald-500" />
                ) : (
                  <UserX className="h-4 w-4 text-rose-500" />
                )}
                <div>
                  <p className="text-xs font-semibold text-foreground">Account Status</p>
                  <p className="text-[11px] text-muted-foreground">
                    {watchedIsActive
                      ? "User can sign in and access assigned POS outlets."
                      : "User login is suspended without deleting history."}
                  </p>
                </div>
              </div>
              <Switch
                checked={watchedIsActive}
                onCheckedChange={(checked) => setValue("isActive", checked, { shouldDirty: true })}
              />
            </div>
          )}

          {/* Outlets Selection */}
          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Assigned Store Outlets (Leave empty for All Outlets)
            </label>
            <div className="flex flex-wrap gap-2 mt-1.5 p-3 rounded-xl border border-border/60 bg-muted/20">
              {outlets.map((o) => {
                const isSelected = watchedOutletIds.includes(o._id);
                return (
                  <button
                    key={o._id}
                    type="button"
                    onClick={() => {
                      const nextOutlets = isSelected
                        ? watchedOutletIds.filter((id) => id !== o._id)
                        : [...watchedOutletIds, o._id];
                      setValue("outletIds", nextOutlets, { shouldValidate: true });
                    }}
                    className={cn(
                      "rounded-lg border px-3 py-1.5 text-xs font-semibold transition cursor-pointer flex items-center gap-1.5",
                      isSelected
                        ? "bg-primary text-white border-primary shadow-2xs"
                        : "bg-card border-border/70 text-muted-foreground hover:text-foreground hover:border-border"
                    )}
                  >
                    {isSelected && <Check className="h-3.5 w-3.5" />}
                    <span>{o.name}</span>
                  </button>
                );
              })}
              {outlets.length === 0 && (
                <p className="text-xs text-muted-foreground">No specific outlets configured.</p>
              )}
            </div>
          </div>

          {/* Custom Permission Overrides */}
          {watchedRole !== "owner" && (
            <div className="rounded-xl border border-border/70 bg-muted/15 overflow-hidden">
              <button
                type="button"
                onClick={() => setShowPermissions(!showPermissions)}
                className="w-full flex items-center justify-between px-3.5 py-2.5 text-left hover:bg-muted/30 transition cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <Shield className="h-4 w-4 text-primary" />
                  <span className="text-xs font-bold text-foreground">
                    Custom Permission Overrides
                  </span>
                  {customOverrideCount > 0 && (
                    <Badge variant="soft" className="text-[10px] px-1.5 py-0">
                      {customOverrideCount} active
                    </Badge>
                  )}
                </div>
                <ChevronDown
                  className={cn("h-4 w-4 text-muted-foreground transition-transform", showPermissions && "rotate-180")}
                />
              </button>

              {showPermissions && (
                <div className="p-3.5 pt-2 border-t border-border/60 space-y-3 max-h-72 overflow-y-auto">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <p className="text-[11px] text-muted-foreground">
                      Granted on top of role{" "}
                      <span className="font-semibold text-foreground">
                        {selectedRoleObj?.name || "defaults"}
                      </span>
                      . Highlighted soft badges are inherited from the role.
                    </p>
                    {customOverrideCount > 0 && (
                      <button
                        type="button"
                        onClick={() => setValue("customPermissions", {}, { shouldDirty: true })}
                        className="text-[11px] font-semibold text-destructive hover:underline cursor-pointer"
                      >
                        Clear all overrides
                      </button>
                    )}
                  </div>

                  {MODULE_GROUPS.map((group) => (
                    <div key={group.groupName} className="space-y-2">
                      <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                        <span>{group.icon}</span>
                        <span>{group.groupName}</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {group.modules.map((mod) => (
                          <div
                            key={mod.key}
                            className="p-2.5 rounded-lg border border-border/60 bg-card space-y-1.5"
                          >
                            <span className="text-xs font-semibold text-foreground block">
                              {mod.label}
                            </span>
                            <div className="flex flex-wrap gap-1">
                              {mod.actions.map((action) => {
                                const isCustomChecked = (watchedCustomPermissions[mod.key] ?? []).includes(action);
                                const isRoleChecked =
                                  selectedRoleObj?.permissions
                                    ?.find((p: any) => p.module === mod.key)
                                    ?.actions.includes(action) ?? false;

                                return (
                                  <button
                                    key={action}
                                    type="button"
                                    onClick={() => {
                                      if (!isRoleChecked) toggleAction(mod.key, action);
                                    }}
                                    disabled={isRoleChecked}
                                    className={cn(
                                      "text-[10px] font-mono px-2 py-0.5 rounded-md border transition-all",
                                      isRoleChecked
                                        ? "bg-primary/15 border-primary/30 text-primary font-semibold cursor-not-allowed"
                                        : isCustomChecked
                                          ? "bg-primary text-white border-primary font-semibold cursor-pointer shadow-2xs"
                                          : "bg-muted/40 text-muted-foreground border-border/50 hover:text-foreground hover:border-border cursor-pointer"
                                    )}
                                    title={
                                      isRoleChecked
                                        ? "Inherited from assigned role"
                                        : isCustomChecked
                                          ? "Click to remove custom override"
                                          : "Click to grant custom override"
                                    }
                                  >
                                    {action}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-border/60">
            <Button
              variant="outline"
              type="button"
              className="h-9 px-4 font-semibold cursor-pointer"
              onClick={() => setShowModal(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="h-9 px-5 font-semibold shadow-xs cursor-pointer"
              disabled={saveMutation.isPending}
            >
              {saveMutation.isPending ? "Saving..." : editId ? "Save Changes" : "Register Staff"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Deactivate Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(deleteId)}
        onClose={() => setDeleteId(null)}
        onConfirm={() => deleteId && deleteMutation.mutate(deleteId)}
        title="Deactivate Staff Account?"
        message="This team member will immediately lose access to POS registers and business terminals. All historical bills recorded by them will be preserved."
        confirmLabel="Deactivate Account"
        loading={deleteMutation.isPending}
      />

      {/* Change Password Dialog */}
      {passwordUser && (
        <ChangePasswordDialog
          isOpen={showPasswordModal}
          onClose={() => {
            setShowPasswordModal(false);
            setPasswordUser(null);
          }}
          userId={passwordUser._id}
          userName={passwordUser.name}
          onChangePassword={handleChangePassword}
        />
      )}
    </div>
  );
}
