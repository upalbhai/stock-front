"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft, ChevronRight, Plus, RefreshCw, Search, Lock } from "lucide-react";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { BottomNav } from "@/components/layout/navigation";
import { UserAccountMenu } from "@/components/layout/user-account-menu";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/theme-toggle";
import { RequireAuth } from "@/components/auth/require-auth";
import { useAuth } from "@/components/auth/auth-provider";
import { OutletSwitcher } from "@/components/layout/outlet-switcher";
import { NotificationBell } from "@/components/notifications/notification-bell";
import { AiAssistantWidget } from "@/components/ai/ai-assistant-widget";
import { useOnlineStatus } from "@/hooks/use-online";
import { useVisibleSidebarGroups } from "@/components/layout/use-visible-sidebar";
import { allSidebarItems } from "@/components/layout/navigation-config";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { APP_BASE_ROUTE, APP_ROUTES, appRoute } from "@/lib/routes";
import { useQuery } from "@tanstack/react-query";
import { getJson } from "@/lib/api-client";
import { useAppDispatch } from "@/store/hooks";
import { updateUser } from "@/store/authSlice";

function useBreadcrumbs(pathname: string) {
  return useMemo(() => {
    const relativePath =
      pathname === APP_BASE_ROUTE
        ? ""
        : pathname.startsWith(`${APP_BASE_ROUTE}/`)
          ? pathname.slice(APP_BASE_ROUTE.length + 1)
          : pathname.replace(/^\//, "");
    const segments = relativePath.split("/").filter(Boolean);
    if (segments.length === 0) return [{ label: "Dashboard", href: APP_ROUTES.DASHBOARD }];

    const breadcrumbs: { label: string; href: string }[] = [{ label: "Dashboard", href: APP_ROUTES.DASHBOARD }];

    for (let i = 0; i < segments.length; i++) {
      const href = appRoute(`/${segments.slice(0, i + 1).join("/")}`);
      if (href.startsWith(`${APP_ROUTES.PURCHASE_ORDERS}/`)) {
        breadcrumbs.push({ label: href === APP_ROUTES.PURCHASE_ORDER_NEW ? "New order" : "Order details", href });
        continue;
      }
      const matchingItem = allSidebarItems.find((item) => item.path === href);
      const segment = segments[i];
      const label =
        matchingItem?.title ??
        (segments[i - 1] === "customers" || segments[i - 1] === "dealers"
          ? "Ledger"
          : /^[a-f0-9]{24}$/i.test(segment)
            ? "Details"
            : segment.charAt(0).toUpperCase() + segment.slice(1).replace(/-/g, " "));
      if (href !== "/") {
        breadcrumbs.push({ label, href });
      }
    }
    return breadcrumbs;
  }, [pathname]);
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, token, impersonating, exitImpersonation, logout, hasPermission } = useAuth();
  const dispatch = useAppDispatch();

  const { data: subStatus } = useQuery({
    queryKey: ["subscription-status"],
    queryFn: () => getJson<any>("/payments/status", token),
    enabled: !!token && user?.role !== "superadmin",
    staleTime: 30 * 1000,
  });

  const currentSubscriptionStatus = subStatus?.subscriptionStatus ?? user?.subscriptionStatus;
  const currentTrialEndsAt = subStatus?.trialEndsAt ?? user?.trialEndsAt;

  useEffect(() => {
    if (subStatus?.subscriptionStatus && user && subStatus.subscriptionStatus !== user.subscriptionStatus) {
      dispatch(updateUser({ ...user, subscriptionStatus: subStatus.subscriptionStatus }));
    }
  }, [subStatus?.subscriptionStatus, user, dispatch]);

  const isAuthRoute = pathname.startsWith(APP_ROUTES.LOGIN);
  const isOnline = useOnlineStatus();
  const [commandOpen, setCommandOpen] = useState(false);
  const visibleSidebarGroups = useVisibleSidebarGroups();
  const canStartBill =
    hasPermission("billing", "create") &&
    visibleSidebarGroups.some((g) => g.items.some((item) => item.path === APP_ROUTES.BILLING));
  const breadcrumbs = useBreadcrumbs(pathname);
  const pageTitle = breadcrumbs[breadcrumbs.length - 1]?.label ?? "Dashboard";

  const isSuperAdmin = user?.role === "superadmin";
  const isBillingRoute = pathname === APP_ROUTES.BILLING || pathname.startsWith(`${APP_ROUTES.BILLING}/`);

  useEffect(() => {
    if (
      user?.role === "superadmin" &&
      !impersonating &&
      pathname !== APP_ROUTES.ADMIN &&
      !pathname.startsWith(`${APP_ROUTES.ADMIN}/`) &&
      pathname !== APP_ROUTES.PROFILE &&
      !isAuthRoute
    ) {
      router.push(APP_ROUTES.ADMIN);
    }

    if (
      user?.role === "agent" &&
      !impersonating &&
      pathname !== APP_ROUTES.AGENT &&
      !pathname.startsWith(`${APP_ROUTES.AGENT}/`) &&
      pathname !== APP_ROUTES.PROFILE &&
      !isAuthRoute
    ) {
      router.push(APP_ROUTES.AGENT);
    }
  }, [user, impersonating, pathname, isAuthRoute, router]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
      }
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, []);

  const handleNavigate = (path: string) => {
    setCommandOpen(false);
    router.push(path);
  };

  if (isAuthRoute) {
    return <main className="min-h-svh px-4 py-10">{children}</main>;
  }

  if (user?.maintenanceMode && user?.role !== "superadmin") {
    return (
      <div className="flex h-svh flex-col items-center justify-center bg-muted/30 p-4 text-center">
        <div className="max-w-md w-full bg-card rounded-xl border border-border shadow-xl p-8 animate-in fade-in zoom-in duration-500">
          <div className="mx-auto bg-warning/10 w-16 h-16 rounded-full flex items-center justify-center mb-6">
            <Lock className="h-8 w-8 text-warning" />
          </div>
          <h1 className="text-2xl font-bold text-foreground mb-4">Under Maintenance</h1>
          <p className="text-sm text-muted-foreground mb-8">
            The system is currently undergoing scheduled maintenance. Please try again later.
          </p>
          <div className="pt-6 border-t border-border">
            <Button variant="outline" className="w-full" onClick={logout}>
              Sign out
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const isSubscriptionExpired =
    user?.role !== "superadmin" &&
    user?.role !== "agent" &&
    (user?.subscriptionStatus === "payment_locked" ||
      user?.subscriptionStatus === "expired" ||
      user?.subscriptionStatus === "cancelled" ||
      user?.trialExpired);

  if (isSubscriptionExpired && pathname !== APP_ROUTES.SUBSCRIBE) {
    return (
      <div className="flex h-svh items-center justify-center bg-muted/30 p-4">
        <div className="max-w-md w-full bg-card rounded-xl border border-border shadow-xl p-8 text-center animate-in fade-in zoom-in duration-500">
          <div className="mx-auto bg-danger/10 w-16 h-16 rounded-full flex items-center justify-center mb-6">
            <Lock className="h-8 w-8 text-danger" />
          </div>
          <h1 className="text-2xl font-bold text-foreground mb-2">Subscription Expired</h1>
          <p className="text-sm text-muted-foreground mb-8">
            Your subscription or free trial has expired. Please renew your plan or complete payment to resume access
            to the dashboard.
          </p>

          <Button asChild className="w-full" size="lg">
            <Link href={APP_ROUTES.SUBSCRIBE}>Renew Plan / Complete Payment</Link>
          </Button>

          <div className="mt-8 pt-6 border-t border-border">
            <Button variant="ghost" className="text-xs text-muted-foreground" onClick={logout}>
              Sign out
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <RequireAuth>
      <SidebarProvider className="h-dvh min-h-0 overflow-hidden">
        {!isBillingRoute && <AppSidebar />}

        <SidebarInset className="flex min-h-0 flex-1 flex-col overflow-hidden bg-muted">
          {currentSubscriptionStatus === "trial" && currentTrialEndsAt && (
            <div className="flex shrink-0 animate-fade flex-row items-center justify-center gap-3 border-b border-primary/20 bg-primary/10 px-4 py-1.5 text-xs font-semibold text-primary">
              <span className="leading-none">
                Free Trial Active:{" "}
                {Math.max(0, Math.ceil((new Date(currentTrialEndsAt).getTime() - Date.now()) / (1000 * 3600 * 24)))}{" "}
                days remaining
              </span>
              <Button
                size="xs"
                variant="default"
                className="h-6 shrink-0 rounded-full px-2.5 py-0 text-[10px] font-bold shadow-sm"
                asChild
              >
                <Link href={APP_ROUTES.SUBSCRIBE}>Upgrade</Link>
              </Button>
            </div>
          )}

          {currentSubscriptionStatus === "grace_period" && (
            <div className="flex shrink-0 animate-fade flex-row items-center justify-center gap-3 border-b border-warning/30 bg-warning/20 px-4 py-2 text-xs font-semibold text-warning-foreground">
              <span className="leading-none flex items-center gap-2">
                <span className="bg-warning w-2 h-2 rounded-full animate-pulse" />
                GRACE PERIOD: Your subscription has expired. Please upload payment details immediately to prevent
                account lock.
              </span>
              <Button
                size="xs"
                variant="default"
                className="h-6 shrink-0 rounded-full px-2.5 py-0 text-[10px] font-bold shadow-sm"
                asChild
              >
                <Link href={APP_ROUTES.SUBSCRIBE}>Pay Now</Link>
              </Button>
            </div>
          )}

          {impersonating && (
            <div className="flex shrink-0 animate-fade flex-col items-center justify-center gap-2 bg-red-100 px-4 py-2.5 text-center text-xs font-semibold text-red-500 sm:flex-row sm:gap-4">
              <span className="leading-snug">
                Impersonation active: Viewing session as {user?.name}. All actions are audited.
              </span>
              <Button size="xs" variant="soft" className="" onClick={exitImpersonation}>
                Exit Session
              </Button>
            </div>
          )}

          <header className="flex h-14 shrink-0 items-center justify-between gap-1 border-b bg-card px-2 sm:gap-3 sm:px-4 lg:h-16 lg:px-6">
            {isBillingRoute ? (
              <Button asChild variant="ghost" className="size-11 sm:w-auto">
                <Link href={APP_ROUTES.DASHBOARD} aria-label="Back to dashboard">
                  <ArrowLeft aria-hidden />
                  <span className="hidden sm:inline">Dashboard</span>
                </Link>
              </Button>
            ) : (
              <SidebarTrigger aria-label="Toggle menu" className="size-11 shrink-0 text-muted-foreground" />
            )}
            {isBillingRoute ? (
              <div className="hidden lg:block lg:flex-1" />
            ) : (
              <nav aria-label="Breadcrumb" className="hidden min-w-0 flex-1 items-center gap-2 text-sm lg:flex">
                {breadcrumbs.map((crumb, index) => (
                  <React.Fragment key={crumb.href}>
                    {index > 0 && <ChevronRight aria-hidden className="size-3 shrink-0 text-muted-foreground" />}
                    {index === breadcrumbs.length - 1 ? (
                      <span className="truncate font-semibold">{crumb.label}</span>
                    ) : (
                      <Link className="truncate text-muted-foreground hover:underline" href={crumb.href}>
                        {crumb.label}
                      </Link>
                    )}
                  </React.Fragment>
                ))}
              </nav>
            )}
            {(!isSuperAdmin || impersonating) && user?.role !== "agent" && (
              <OutletSwitcher className="min-w-0 flex-1 sm:max-w-52 lg:w-44 lg:flex-none" />
            )}
            {!user?.outlets?.length && (
              <span className="min-w-0 flex-1 truncate text-sm font-semibold lg:hidden">{pageTitle}</span>
            )}
            {!isOnline && <Badge variant="warning">Offline</Badge>}
            <Button
              variant="ghost"
              onClick={() => setCommandOpen(true)}
              aria-label="Search menu"
              className={cn(
                "size-11 shrink-0 text-muted-foreground xl:h-10 xl:w-auto xl:gap-3 xl:border xl:bg-muted xl:px-3",
                !isOnline && "max-sm:hidden",
              )}
            >
              <Search aria-hidden />
              <span className="hidden xl:inline">Find a page</span>
              <kbd className="hidden rounded border bg-card px-1.5 font-sans text-xs xl:block">⌘ K</kbd>
            </Button>
            {!isBillingRoute && canStartBill && (
              <Button asChild className="hidden h-10 gap-2 px-4 lg:inline-flex">
                <Link href={APP_ROUTES.BILLING}>
                  <Plus aria-hidden />
                  New bill
                </Link>
              </Button>
            )}
            {isSuperAdmin && !impersonating && (
              <Button asChild variant="outline" className="hidden h-10 sm:inline-flex">
                <Link href={APP_ROUTES.ADMIN}>Portal</Link>
              </Button>
            )}
            {!isSuperAdmin && <NotificationBell />}
            <div className="hidden min-[370px]:block">
              <ThemeToggle />
            </div>
            <UserAccountMenu className="flex size-11 shrink-0 items-center justify-center" />
          </header>
          <div
            className={cn(
              "min-h-0 flex-1 print:overflow-visible",
              isBillingRoute ? "overflow-hidden" : "overflow-y-auto overscroll-contain",
            )}
          >
            <div
              className={cn(
                isBillingRoute
                  ? "flex h-full min-h-0 flex-col"
                  : "mx-auto w-full max-w-[1680px] px-3 py-4 pb-8 sm:p-5 lg:p-6 xl:p-7",
              )}
            >
              {children}
            </div>
          </div>
          {!isBillingRoute && <BottomNav />}
        </SidebarInset>

        <CommandDialog
          open={commandOpen}
          onOpenChange={setCommandOpen}
          className="top-1/2 max-h-[90dvh] -translate-y-1/2 sm:max-w-lg"
        >
          <CommandInput placeholder="Search pages and actions..." />
          <CommandList className="border-t border-border">
            <CommandEmpty className="py-6 text-center text-sm text-muted-foreground">
              <Search className="mx-auto mb-2 h-8 w-8 opacity-30" />
              No matching pages found.
            </CommandEmpty>
            {visibleSidebarGroups.map((group) => (
              <CommandGroup key={group.label} heading={group.label}>
                {group.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <CommandItem
                      key={item.path}
                      value={`${item.title} ${item.keywords.join(" ")}`}
                      onSelect={() => handleNavigate(item.path)}
                      className="flex cursor-pointer items-center gap-3 rounded-md px-4 py-2.5 hover:bg-accent aria-selected:bg-accent"
                    >
                      <Icon className="h-4 w-4 text-primary" />
                      <span className="text-sm font-semibold text-foreground">{item.title}</span>
                    </CommandItem>
                  );
                })}
              </CommandGroup>
            ))}
            <CommandGroup heading="Actions">
              <CommandItem
                value="refresh page"
                onSelect={() => {
                  setCommandOpen(false);
                  router.refresh();
                }}
                className="flex cursor-pointer items-center gap-3 rounded-md px-4 py-2.5 hover:bg-accent"
              >
                <RefreshCw className="h-4 w-4 text-primary" />
                <span className="text-sm font-semibold text-foreground">Refresh Page</span>
              </CommandItem>
            </CommandGroup>
          </CommandList>
        </CommandDialog>

        <AiAssistantWidget />
      </SidebarProvider>
    </RequireAuth>
  );
}
