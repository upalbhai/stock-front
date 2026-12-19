"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { APP_ROUTES } from "@/lib/routes";
import { useAuth } from "@/components/auth/auth-provider";
import { bottomNavItems } from "./navigation-config";
import { useVisibleSidebarGroups } from "./use-visible-sidebar";

export function BottomNav() {
  const pathname = usePathname();
  const { hasPermission } = useAuth();
  const visible = useVisibleSidebarGroups().flatMap((group) => group.items.map((item) => item.path));
  const links = bottomNavItems.filter(
    ({ href }) => visible.includes(href) && (href !== APP_ROUTES.BILLING || hasPermission("billing", "create")),
  );
  if (links.length < 2) return null;

  return (
    <nav
      aria-label="Daily tasks"
      className="flex shrink-0 border-t bg-card px-1 pb-[env(safe-area-inset-bottom)] lg:hidden print:hidden [@media(max-height:480px)]:hidden"
    >
      {links.map(({ href, label, icon: Icon }) => {
        const active = pathname === href || (href !== APP_ROUTES.DASHBOARD && pathname.startsWith(href + "/"));
        const bill = href === APP_ROUTES.BILLING;
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "my-1 flex min-h-13 min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-lg text-[11px] font-medium hover:bg-muted active:bg-accent sm:text-xs",
              active ? "font-semibold text-primary" : "text-muted-foreground",
              bill && "bg-primary text-primary-foreground hover:bg-primary/90 active:bg-primary/90",
            )}
          >
            <Icon className="size-5" aria-hidden />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
