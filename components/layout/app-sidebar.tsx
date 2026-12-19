"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar";
import { useVisibleSidebarGroups } from "@/components/layout/use-visible-sidebar";
import { useAuth } from "@/components/auth/auth-provider";
import { APP_ROUTES } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/theme-toggle";

export function AppSidebar() {
  const pathname = usePathname();
  const { user, impersonating } = useAuth();
  const { setOpenMobile } = useSidebar();
  const groups = useVisibleSidebarGroups();
  const admin = user?.role === "superadmin" && !impersonating;
  const agent = user?.role === "agent" && !impersonating;
  const home = admin ? APP_ROUTES.ADMIN : agent ? APP_ROUTES.AGENT : APP_ROUTES.DASHBOARD;
  const items = groups.flatMap((group) => group.items);
  const active = items
    .filter(({ path }) => path === pathname || (path !== home && pathname.startsWith(path + "/")))
    .sort((a, b) => b.path.length - a.path.length)[0];
  const close = () => setOpenMobile(false);

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="h-16 justify-center border-b px-4 group-data-[collapsible=icon]:px-2">
        <Link
          href={home}
          onClick={close}
          className="flex min-h-11 items-center gap-3 rounded-lg pr-8 lg:pr-0"
          aria-label="Mini Hisab home"
        >
          <Image src="/logo-mobile.webp" width={35} height={35} alt="" priority className="shrink-0 dark:hidden" />
          <Image
            src="/logo-mobile-dark.webp"
            width={35}
            height={35}
            alt=""
            priority
            className="hidden shrink-0 dark:block"
          />
          <div className="min-w-0 group-data-[collapsible=icon]:hidden">
            <span className="block font-heading text-base font-bold tracking-tight">Mini Hisab</span>
            <span className="block truncate text-xs text-muted-foreground">
              {admin ? "Administration" : agent ? "Agent portal" : user?.businessName || "My store"}
            </span>
          </div>
        </Link>
      </SidebarHeader>
      <SidebarContent className="gap-2 overflow-y-auto overscroll-contain py-3 group-data-[collapsible=icon]:overflow-y-auto">
        <nav aria-label="Main menu" className="space-y-3">
          {groups.map((group) => (
            <SidebarGroup key={group.label} className="px-3 py-0">
              <SidebarGroupLabel className="h-8 px-2.5 text-xs font-semibold text-muted-foreground group-data-[collapsible=icon]:hidden">
                {group.label}
              </SidebarGroupLabel>
              <SidebarMenu className="gap-0.5">
                {group.items.map(({ path, title, icon: Icon, badge }) => {
                  const selected = active?.path === path;
                  return (
                    <SidebarMenuItem key={path}>
                      <SidebarMenuButton
                        asChild
                        isActive={selected}
                        tooltip={title}
                        className={cn(
                          "h-11 gap-3 rounded-lg px-2.5 text-sm lg:h-9",
                          "data-active:bg-accent data-active:font-semibold data-active:text-accent-foreground",
                        )}
                      >
                        <Link
                          href={path}
                          onClick={close}
                          aria-label={title}
                          aria-current={selected ? "page" : undefined}
                        >
                          <Icon aria-hidden className={cn("size-[18px]", !selected && "text-muted-foreground")} />
                          <span className="truncate group-data-[collapsible=icon]:hidden">{title}</span>
                          {badge && (
                            <span className="ml-auto text-xs group-data-[collapsible=icon]:hidden">{badge}</span>
                          )}
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroup>
          ))}
        </nav>
      </SidebarContent>
      <div className="flex items-center justify-between border-t px-5 text-sm min-[370px]:hidden">
        Appearance <ThemeToggle />
      </div>
      <SidebarRail />
    </Sidebar>
  );
}
