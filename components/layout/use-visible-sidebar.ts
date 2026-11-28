"use client";

import { useMemo } from "react";
import { useAuth } from "@/components/auth/auth-provider";
import { useFeature } from "@/hooks/useFeature";
import {
  adminSidebarGroups,
  agentSidebarGroups,
  sidebarGroups,
  type SidebarGroupDef,
  type SidebarItem,
} from "@/components/layout/navigation-config";
import type { UserRole } from "@/lib/types";

function filterGroups(
  groups: SidebarGroupDef[],
  role: UserRole,
  customPermissions: { module: string; actions: string[] }[] | undefined,
  featureFlags: {
    orderHistory: boolean;
    customers: boolean;
    gstInvoices: boolean;
    enabledFeatures?: string[];
  },
  hasPermission: (module: string, action: string) => boolean
): SidebarGroupDef[] {
  const featureEnabled = (feature?: string) => {
    if (!feature) return true;
    if (role === "superadmin") {
      if (!customPermissions || customPermissions.length === 0) return true;
      return customPermissions.some((p) => p.module === feature);
    }
    if (feature === "order_history") return featureFlags.orderHistory;
    if (feature === "customers") return featureFlags.customers;
    if (feature === "gst_invoices") return featureFlags.gstInvoices;
    return featureFlags.enabledFeatures?.includes(feature) ?? false;
  };

  const permissionAllowed = (perm?: { module: string; actions: string[] }) => {
    if (!perm) return true;
    return perm.actions.some((action) => hasPermission(perm.module, action));
  };

  return groups
    .map((group) => ({
      ...group,
      items: group.items.filter(
        (item) =>
          item.roles.includes(role) &&
          featureEnabled(item.feature) &&
          permissionAllowed(item.permission)
      ),
    }))
    .filter((group) => group.items.length > 0);
}

export function useVisibleSidebarGroups(): SidebarGroupDef[] {
  const { user, impersonating, hasPermission } = useAuth();
  const role = (user?.role ?? "staff") as UserRole;
  const hasOrderHistory = useFeature("order_history");
  const hasCustomers = useFeature("customers");
  const hasGstInvoices = useFeature("gst_invoices");

  return useMemo(() => {
    const featureFlags = {
      orderHistory: hasOrderHistory,
      customers: hasCustomers,
      gstInvoices: hasGstInvoices,
      enabledFeatures: user?.enabledFeatures,
    };

    if (role === "superadmin" && !impersonating) {
      return filterGroups(adminSidebarGroups, role, user?.customPermissions, featureFlags, hasPermission);
    }
    if (role === "agent") {
      return filterGroups(agentSidebarGroups, role, user?.customPermissions, featureFlags, hasPermission);
    }
    return filterGroups(sidebarGroups, role, user?.customPermissions, featureFlags, hasPermission);
  }, [
    role,
    impersonating,
    hasOrderHistory,
    hasCustomers,
    hasGstInvoices,
    user?.enabledFeatures,
    user?.customPermissions,
    hasPermission,
  ]);
}

export function useCanAccessItem(item: SidebarItem): boolean {
  const { user, impersonating, hasPermission } = useAuth();
  const role = (user?.role ?? "staff") as UserRole;
  const hasOrderHistory = useFeature("order_history");
  const hasCustomers = useFeature("customers");
  const hasGstInvoices = useFeature("gst_invoices");

  const featureEnabled = (feature?: string) => {
    if (!feature) return true;
    if (role === "superadmin" && !impersonating) {
      if (!user?.customPermissions || user.customPermissions.length === 0) return true;
      return user.customPermissions.some((p) => p.module === feature);
    }
    if (feature === "order_history") return hasOrderHistory;
    if (feature === "customers") return hasCustomers;
    if (feature === "gst_invoices") return hasGstInvoices;
    return user?.enabledFeatures?.includes(feature) ?? false;
  };

  const permissionAllowed =
    !item.permission ||
    item.permission.actions.some((action) => hasPermission(item.permission!.module, action));

  if (role === "superadmin" && !impersonating) {
    if (!item.roles.includes("superadmin")) return false;
    return featureEnabled(item.feature) && permissionAllowed;
  }
  return item.roles.includes(role) && featureEnabled(item.feature) && permissionAllowed;
}
