"use client";

import { useEffect, useRef } from "react";
import { useSocket } from "@/hooks/useSocket";
import { authService } from "@/services/auth.service";
import { useDispatch } from "react-redux";
import { updateUser } from "@/store/authSlice";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/components/auth/auth-provider";
import type { AuthUser, UserRole } from "@/lib/types";

type PermissionEntry = { module: string; actions: string[] };

function mergePermissionLists(
  rolePerms: PermissionEntry[] = [],
  customPerms: PermissionEntry[] = []
): PermissionEntry[] {
  const merged = new Map<string, Set<string>>();
  for (const entry of [...rolePerms, ...customPerms]) {
    if (!entry?.module) continue;
    let set = merged.get(entry.module);
    if (!set) {
      set = new Set<string>();
      merged.set(entry.module, set);
    }
    for (const action of entry.actions || []) {
      set.add(action);
    }
  }
  return Array.from(merged.entries()).map(([module, actions]) => ({
    module,
    actions: Array.from(actions),
  }));
}

export function GlobalSocketListener() {
  const { socket, isConnected } = useSocket();
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  const { user, logout } = useAuth();

  // Keep latest user in a ref so socket listeners don't tear down on every Redux update
  const userRef = useRef<AuthUser | null>(user);
  userRef.current = user;

  // Deduplicate concurrent full-user sync requests
  const syncInFlightRef = useRef<Promise<void> | null>(null);

  useEffect(() => {
    if (!socket || !isConnected) return;

    const handleUserSync = async () => {
      if (syncInFlightRef.current) return syncInFlightRef.current;

      syncInFlightRef.current = (async () => {
        try {
          const response = await authService.getMe();
          if (response?.data?.user) {
            dispatch(updateUser(response.data.user));
          }
        } catch (error) {
          console.error("Failed to fetch updated user on socket event:", error);
        } finally {
          syncInFlightRef.current = null;
        }
      })();

      return syncInFlightRef.current;
    };

    // Push-based update for single user permission/role/status changes (0 HTTP calls)
    const handleUserPermissionsUpdated = (data: {
      userId?: string;
      role?: UserRole;
      roleId?: string | null;
      customPermissions?: PermissionEntry[];
      permissions?: PermissionEntry[];
      outletIds?: string[];
      isActive?: boolean;
    }) => {
      const current = userRef.current;
      if (!current || (data.userId && data.userId !== current.id)) return;

      if (data.isActive === false) {
        logout();
        return;
      }

      if (Array.isArray(data.permissions)) {
        dispatch(
          updateUser({
            ...current,
            ...(data.role ? { role: data.role } : {}),
            ...(data.roleId !== undefined ? { roleId: data.roleId } : {}),
            ...(data.customPermissions ? { customPermissions: data.customPermissions } : {}),
            ...(data.outletIds ? { outletIds: data.outletIds } : {}),
            permissions: data.permissions,
          })
        );
      } else {
        handleUserSync();
      }
    };

    // Push-based update when a Role's permissions change; only affects users on that role (0 HTTP calls)
    const handleRolePermissionsUpdated = (data: {
      roleId?: string;
      permissions?: PermissionEntry[];
    }) => {
      const current = userRef.current;
      if (!current || !data.roleId || current.roleId !== data.roleId) return;

      if (Array.isArray(data.permissions)) {
        const merged = mergePermissionLists(data.permissions, current.customPermissions || []);
        dispatch(
          updateUser({
            ...current,
            permissions: merged,
          })
        );
      } else {
        handleUserSync();
      }
    };

    const handleUnreadCount = (data: { count: number }) => {
      const current = userRef.current;
      if (current?.id) {
        queryClient.setQueryData(["notifications", "unread-count", current.id], data.count);
      }
    };

    const handleNewNotification = () => {
      const current = userRef.current;
      if (current?.id) {
        queryClient.setQueryData<number>(
          ["notifications", "unread-count", current.id],
          (old) => (old || 0) + 1
        );
        queryClient.invalidateQueries({ queryKey: ["notifications", "list"] });
      }
    };

    const handleProductsUpdated = () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
    };

    const handleCategoriesUpdated = () => {
      queryClient.invalidateQueries({ queryKey: ["categories"] });
    };

    const handleBrandsUpdated = () => {
      queryClient.invalidateQueries({ queryKey: ["brands"] });
    };

    socket.on("subscriptionUpdated", handleUserSync);
    socket.on("maintenanceUpdated", handleUserSync);
    socket.on("user:permissions-updated", handleUserPermissionsUpdated);
    socket.on("role:permissions-updated", handleRolePermissionsUpdated);
    socket.on("notification:unread-count", handleUnreadCount);
    socket.on("notification:new", handleNewNotification);
    socket.on("products:updated", handleProductsUpdated);
    socket.on("categories:updated", handleCategoriesUpdated);
    socket.on("brands:updated", handleBrandsUpdated);
    socket.io.on("reconnect", handleUserSync);

    return () => {
      socket.off("subscriptionUpdated", handleUserSync);
      socket.off("maintenanceUpdated", handleUserSync);
      socket.off("user:permissions-updated", handleUserPermissionsUpdated);
      socket.off("role:permissions-updated", handleRolePermissionsUpdated);
      socket.off("notification:unread-count", handleUnreadCount);
      socket.off("notification:new", handleNewNotification);
      socket.off("products:updated", handleProductsUpdated);
      socket.off("categories:updated", handleCategoriesUpdated);
      socket.off("brands:updated", handleBrandsUpdated);
      socket.io.off("reconnect", handleUserSync);
    };
  }, [socket, isConnected, dispatch, queryClient, logout]);

  return null;
}
