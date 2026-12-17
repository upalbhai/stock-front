import type { LucideIcon } from "lucide-react";
import {
  LayoutDashboard,
  Package,
  Receipt,
  LineChart,
  Settings,
  Store,
  Users,
  Shield,
  DollarSign,
  ArrowLeftRight,
  ClipboardList,
  Tag,
  FolderOpen,
  Gauge,
  History,
  UserCircle,
  FileText,
  TrendingUp,
  CreditCard,
  UserCheck,
  Banknote,
  Award,
  Building2,
  KeyRound,
  ShieldCheck,
  Layers,
  Sparkles,
  Server,
  Truck,
  ShoppingBag,
} from "lucide-react";
import type { UserRole } from "@/lib/types";
import { APP_ROUTES } from "@/lib/routes";

export type SidebarItem = {
  title: string;
  path: string;
  icon: LucideIcon;
  keywords: string[];
  roles: UserRole[];
  feature?: string;
  permission?: { module: string; actions: string[] };
  badge?: string;
  badgeVariant?: "primary" | "warning" | "success" | "neutral";
};

export type SidebarGroupDef = {
  label: string;
  items: SidebarItem[];
};

export const sidebarGroups: SidebarGroupDef[] = [
  {
    label: "MyStore",
    items: [
      {
        title: "Dashboard",
        path: APP_ROUTES.DASHBOARD,
        icon: LayoutDashboard,
        keywords: ["home", "stats", "overview", "analytics"],
        roles: ["owner", "manager", "staff"],
        permission: {
          module: "dashboard",
          actions: ["read"],
        },
      },
      {
        title: "Hisab AI",
        path: APP_ROUTES.AI_ASSISTANT,
        icon: Sparkles,
        keywords: ["ai", "hisab ai", "chat", "assistant", "gemini", "langchain", "bot", "help"],
        roles: ["owner", "manager", "staff"],
        feature: "ai_assistant",
      },
    ],
  },
  {
    label: "Sales & Payments",
    items: [
      {
        title: "Billing",
        path: APP_ROUTES.BILLING,
        icon: Receipt,
        keywords: ["bill", "pos", "sale", "invoice", "checkout"],
        roles: ["owner", "manager", "staff"],
        permission: {
          module: "billing",
          actions: ["create", "read", "update", "refund", "void", "print"],
        },
      },
      {
        title: "Orders",
        path: APP_ROUTES.ORDERS,
        icon: History,
        keywords: ["orders", "history", "sales"],
        roles: ["owner", "manager", "staff"],
        feature: "order_history",
        permission: {
          module: "billing",
          actions: ["read", "refund", "void", "print"],
        },
      },
      {
        title: "Invoices",
        path: APP_ROUTES.INVOICES,
        icon: FileText,
        keywords: ["invoices", "gst", "tax"],
        roles: ["owner", "manager", "staff"],
        feature: "gst_invoices",
        permission: {
          module: "invoices",
          actions: ["create", "read", "print", "export"],
        },
      },
    ],
  },
  {
    label: "Product & Catalog",
    items: [
      {
        title: "Products",
        path: APP_ROUTES.PRODUCTS,
        icon: Tag,
        keywords: ["products", "items", "catalog"],
        roles: ["owner", "manager", "staff"],
        permission: {
          module: "products",
          actions: ["create", "read", "update", "delete", "export"],
        },
      },
      {
        title: "Categories",
        path: APP_ROUTES.CATEGORIES,
        icon: FolderOpen,
        keywords: ["categories", "groups"],
        roles: ["owner", "manager", "staff"],
        permission: {
          module: "categories",
          actions: ["create", "read", "update", "delete"],
        },
      },
      {
        title: "Brands",
        path: APP_ROUTES.BRANDS,
        icon: Award,
        keywords: ["brands", "labels", "manufacturers"],
        roles: ["owner", "manager"],
      },
      {
        title: "Customers",
        path: APP_ROUTES.CUSTOMERS,
        icon: UserCircle,
        keywords: ["customers", "clients", "khata"],
        roles: ["owner", "manager", "staff"],
        feature: "customers",
        permission: {
          module: "customers",
          actions: ["create", "read", "update", "delete", "collect"],
        },
      },
    ],
  },
  {
    label: "Inventory",
    items: [
      {
        title: "Stock",
        path: APP_ROUTES.STOCK,
        icon: Package,
        keywords: ["inventory", "stock", "quantity"],
        roles: ["owner", "manager", "staff"],
        permission: {
          module: "inventory",
          actions: ["create", "read", "update"],
        },
      },
      {
        title: "Units",
        path: APP_ROUTES.UNITS,
        icon: Gauge,
        keywords: ["units", "measurement"],
        roles: ["owner", "manager", "staff"],
        permission: {
          module: "units",
          actions: ["create", "read", "update", "delete"],
        },
      },
      {
        title: "Transfers",
        path: APP_ROUTES.STOCK_TRANSFERS,
        icon: ArrowLeftRight,
        keywords: ["transfers", "move stock"],
        roles: ["owner", "manager", "staff"],
        permission: {
          module: "stock_transfers",
          actions: ["create", "read", "approve", "void"],
        },
      },
      {
        title: "Dealers",
        path: APP_ROUTES.DEALERS,
        icon: Truck,
        keywords: ["dealers", "suppliers", "vendors", "payable"],
        roles: ["owner", "manager", "staff"],
        feature: "purchase_orders",
        permission: {
          module: "dealers",
          actions: ["create", "read", "update", "delete", "collect"],
        },
      },
      {
        title: "Purchase Orders",
        path: APP_ROUTES.PURCHASE_ORDERS,
        icon: ShoppingBag,
        keywords: ["purchase", "orders", "po", "dealer", "restock", "receive"],
        roles: ["owner", "manager", "staff"],
        feature: "purchase_orders",
        permission: {
          module: "purchase_orders",
          actions: ["create", "read", "update", "receive", "print", "void"],
        },
      },
    ],
  },
  {
    label: "Management",
    items: [
      {
        title: "Profit & Loss",
        path: APP_ROUTES.PROFIT,
        icon: TrendingUp,
        keywords: ["profit", "loss", "pnl", "finance"],
        roles: ["owner", "manager", "staff"],
        permission: {
          module: "reports",
          actions: ["read", "export", "print"],
        },
      },
      {
        title: "Reports",
        path: APP_ROUTES.REPORTS,
        icon: LineChart,
        keywords: ["reports", "analytics", "charts"],
        roles: ["owner", "manager", "staff"],
        permission: {
          module: "reports",
          actions: ["read", "export", "print"],
        },
      },
      {
        title: "Expenses",
        path: APP_ROUTES.EXPENSES,
        icon: DollarSign,
        keywords: ["expenses", "costs"],
        roles: ["owner", "manager", "staff"],
        permission: {
          module: "expenses",
          actions: ["create", "read", "void"],
        },
      },
      {
        title: "Outlets",
        path: APP_ROUTES.OUTLETS,
        icon: Store,
        keywords: ["outlets", "branches", "locations"],
        roles: ["owner", "manager", "staff"],
        permission: {
          module: "outlets",
          actions: ["create", "read", "update"],
        },
      },
      {
        title: "Staff",
        path: APP_ROUTES.STAFF,
        icon: Users,
        keywords: ["staff", "employees", "team"],
        roles: ["owner", "manager", "staff"],
        permission: {
          module: "users",
          actions: ["create", "read", "update", "delete"],
        },
      },
      {
        title: "Roles",
        path: APP_ROUTES.ROLES,
        icon: Shield,
        keywords: ["roles", "permissions", "access"],
        roles: ["owner", "manager", "staff"],
        permission: {
          module: "roles",
          actions: ["create", "read", "update", "delete"],
        },
      },
      {
        title: "Audit Logs",
        path: APP_ROUTES.AUDIT_LOGS,
        icon: ClipboardList,
        keywords: ["audit", "logs", "history", "trail"],
        roles: ["owner", "manager", "staff"],
        permission: {
          module: "audit_logs",
          actions: ["read", "export"],
        },
      },
      {
        title: "Settings",
        path: APP_ROUTES.SETTINGS,
        icon: Settings,
        keywords: ["settings", "configuration", "preferences"],
        roles: ["owner", "manager", "staff"],
        permission: {
          module: "settings",
          actions: ["read", "update"],
        },
      },
      {
        title: "My Profile",
        path: APP_ROUTES.PROFILE,
        icon: UserCircle,
        keywords: ["profile", "account", "password", "security"],
        roles: ["owner", "manager", "staff"],
      },
    ],
  },
];

export const adminSidebarGroups: SidebarGroupDef[] = [
  {
    label: "Overview",
    items: [
      {
        title: "Platform Dashboard",
        path: APP_ROUTES.ADMIN,
        icon: LayoutDashboard,
        keywords: ["dashboard", "stats", "overview", "platform"],
        roles: ["superadmin"],
        feature: "dashboard",
        badge: "Live",
        badgeVariant: "success",
      },
    ],
  },
  {
    label: "Tenants & Accounts",
    items: [
      {
        title: "Businesses",
        path: APP_ROUTES.ADMIN_BUSINESSES,
        icon: Building2,
        keywords: ["businesses", "clients", "accounts", "tenants"],
        roles: ["superadmin"],
        feature: "businesses",
      },
      {
        title: "Outlets Registry",
        path: APP_ROUTES.ADMIN_OUTLETS,
        icon: Store,
        keywords: ["outlets", "branches", "locations"],
        roles: ["superadmin"],
        feature: "businesses",
      },
      {
        title: "Users & RBAC",
        path: APP_ROUTES.ADMIN_USERS,
        icon: Users,
        keywords: ["users", "accounts", "registry", "members", "roles", "rbac", "permissions"],
        roles: ["superadmin"],
        feature: "users",
      },
    ],
  },
  {
    label: "Billing & Plans",
    items: [
      {
        title: "Subscriptions",
        path: APP_ROUTES.ADMIN_SUBSCRIPTIONS,
        icon: CreditCard,
        keywords: ["subscriptions", "billing", "plans"],
        roles: ["superadmin"],
        feature: "subscriptions",
      },
      {
        title: "Plan Requests",
        path: APP_ROUTES.ADMIN_PLAN_REQUESTS,
        icon: Receipt,
        keywords: ["plan", "requests", "custom", "approval"],
        roles: ["superadmin"],
        feature: "plans",
        badge: "Review",
        badgeVariant: "warning",
      },
      {
        title: "Manual Payments",
        path: APP_ROUTES.ADMIN_PAYMENTS,
        icon: Banknote,
        keywords: ["payments", "verification", "manual", "proofs"],
        roles: ["superadmin"],
        feature: "payments",
        badge: "Verify",
        badgeVariant: "primary",
      },
      {
        title: "Pricing Plans",
        path: APP_ROUTES.ADMIN_PLANS,
        icon: Layers,
        keywords: ["plans", "subscriptions", "pricing", "packages"],
        roles: ["superadmin"],
        feature: "plans",
      },
    ],
  },
  {
    label: "Growth & Marketing",
    items: [
      {
        title: "Partner Agents",
        path: APP_ROUTES.ADMIN_AGENTS,
        icon: UserCheck,
        keywords: ["agents", "sales", "partners", "commission"],
        roles: ["superadmin"],
        feature: "agents",
      },
      {
        title: "Agent Performance",
        path: APP_ROUTES.ADMIN_AGENTS_PERFORMANCE,
        icon: TrendingUp,
        keywords: ["agents", "performance", "commission", "sales", "stats"],
        roles: ["superadmin"],
        feature: "agents",
      },
      {
        title: "Blog CMS",
        path: APP_ROUTES.ADMIN_BLOGS,
        icon: FileText,
        keywords: ["blogs", "posts", "cms", "seo", "articles"],
        roles: ["superadmin"],
        feature: "blogs",
      },
    ],
  },
  {
    label: "System & Security",
    items: [
      {
        title: "Audit Trails",
        path: APP_ROUTES.ADMIN_AUDIT_LOGS,
        icon: ShieldCheck,
        keywords: ["audit", "logs", "trails", "security"],
        roles: ["superadmin"],
        feature: "audit_logs",
        badge: "Logs",
        badgeVariant: "neutral",
      },
      {
        title: "OTP Logs",
        path: APP_ROUTES.ADMIN_OTP_LOGS,
        icon: KeyRound,
        keywords: ["otp", "logs", "passwords", "verification"],
        roles: ["superadmin"],
        feature: "users",
      },
      {
        title: "Platform Settings",
        path: APP_ROUTES.ADMIN_SETTINGS,
        icon: Settings,
        keywords: ["settings", "global", "configuration"],
        roles: ["superadmin"],
        feature: "settings",
      },
      {
        title: "Server & Storage",
        path: APP_ROUTES.ADMIN_SERVER,
        icon: Server,
        keywords: ["server", "storage", "performance", "docker", "cache", "cleanup", "cpu", "ram", "disk"],
        roles: ["superadmin"],
        feature: "settings",
      },
      {
        title: "My Profile",
        path: APP_ROUTES.PROFILE,
        icon: UserCircle,
        keywords: ["profile", "account", "security", "password"],
        roles: ["superadmin"],
      },
    ],
  },
];

export const agentSidebarGroups: SidebarGroupDef[] = [
  {
    label: "Agent Portal",
    items: [
      {
        title: "Dashboard",
        path: APP_ROUTES.AGENT,
        icon: LayoutDashboard,
        keywords: ["dashboard", "stats", "overview", "agent"],
        roles: ["agent"],
      },
      {
        title: "Clients & Custom Plans",
        path: APP_ROUTES.AGENT_CLIENTS,
        icon: Users,
        keywords: ["clients", "plans", "custom", "pricing"],
        roles: ["agent"],
      },
    ],
  },
];

export const allSidebarItems = [
  ...sidebarGroups.flatMap((g) => g.items),
  ...adminSidebarGroups.flatMap((g) => g.items),
  ...agentSidebarGroups.flatMap((g) => g.items),
];

export const bottomNavItems = [
  { href: APP_ROUTES.DASHBOARD, label: "Home", icon: LayoutDashboard, roles: ["owner", "manager", "staff"] as UserRole[] },
  { href: APP_ROUTES.BILLING, label: "Billing", icon: Receipt, roles: ["owner", "manager", "staff"] as UserRole[] },
  { href: APP_ROUTES.PRODUCTS, label: "Products", icon: Tag, roles: ["owner", "manager", "staff"] as UserRole[] },
  { href: APP_ROUTES.STOCK, label: "Stock", icon: Package, roles: ["owner", "manager", "staff"] as UserRole[] },
  { href: APP_ROUTES.SETTINGS, label: "Settings", icon: Settings, roles: ["owner", "manager", "staff"] as UserRole[] },
];
