// API endpoint paths
export const API_ROUTES = {
  AUTH: {
    REGISTER: "/auth/register",
    LOGIN: "/auth/login",
    LOGIN_EMAIL: "/auth/login-email",
    ME: "/auth/me",
    SEND_OTP: "/auth/send-otp",
    VERIFY_OTP: "/auth/verify-otp",
    FORGOT_PASSWORD: "/auth/forgot-password",
    RESET_PASSWORD: "/auth/reset-password",
  },
  USERS: {
    BASE: "/users",
    INVITES: "/users/invites",
  },
  BUSINESS: {
    BASE: "/businesses",
  },
  // Add more API routes here as needed
};

// Frontend application routes
export const APP_BASE_ROUTE = "/dashboard";

export function appRoute(path = "") {
  if (!path || path === "/") return APP_BASE_ROUTE;
  return `${APP_BASE_ROUTE}${path.startsWith("/") ? path : `/${path}`}`;
}

export const APP_ROUTES = {
  HOME: "/",
  ABOUT: "/about",
  SERVICES: "/services",
  FEATURES: "/features",
  PRICING: "/pricing",
  CONTACT: "/contact",
  BLOG: "/blog",
  blogPost: (slug: string) => `/blog/${slug}`,
  forIndustry: (slug: string) => `/for/${slug}`,
  LOGIN: "/login",
  REGISTER: "/register",
  DASHBOARD: APP_BASE_ROUTE,
  AI_ASSISTANT: appRoute("/ai-assistant"),
  BILLING: appRoute("/billing"),
  ORDERS: appRoute("/orders"),
  CUSTOMERS: appRoute("/customers"),
  INVOICES: appRoute("/invoices"),
  PRODUCTS: appRoute("/products"),
  CATEGORIES: appRoute("/categories"),
  BRANDS: appRoute("/brands"),
  STOCK: appRoute("/stock"),
  STOCK_TRANSFERS: appRoute("/stock/transfers"),
  DEALERS: appRoute("/dealers"),
  PURCHASE_ORDERS: appRoute("/purchase-orders"),
  PURCHASE_ORDER_NEW: appRoute("/purchase-orders/new"),
  UNITS: appRoute("/units"),
  PROFIT: appRoute("/profit"),
  REPORTS: appRoute("/reports"),
  EXPENSES: appRoute("/expenses"),
  OUTLETS: appRoute("/outlets"),
  STAFF: appRoute("/staff"),
  ROLES: appRoute("/roles"),
  AUDIT_LOGS: appRoute("/audit-logs"),
  SETTINGS: appRoute("/settings"),
  PROFILE: appRoute("/profile"),
  SUBSCRIBE: appRoute("/subscribe"),
  SUBSCRIBE_SUCCESS: appRoute("/subscribe/success"),
  ADMIN: appRoute("/admin"),
  ADMIN_BUSINESSES: appRoute("/admin/businesses"),
  ADMIN_AGENTS: appRoute("/admin/agents"),
  ADMIN_AGENTS_PERFORMANCE: appRoute("/admin/agents/performance"),
  ADMIN_PAYMENTS: appRoute("/admin/payments"),
  ADMIN_OUTLETS: appRoute("/admin/outlets"),
  ADMIN_USERS: appRoute("/admin/users"),
  ADMIN_PLAN_REQUESTS: appRoute("/admin/plan-requests"),
  ADMIN_SUBSCRIPTIONS: appRoute("/admin/subscriptions"),
  ADMIN_AUDIT_LOGS: appRoute("/admin/audit-logs"),
  ADMIN_OTP_LOGS: appRoute("/admin/otp-logs"),
  ADMIN_PLANS: appRoute("/admin/plans"),
  ADMIN_SETTINGS: appRoute("/admin/settings"),
  ADMIN_SERVER: appRoute("/admin/server"),
  AGENT: appRoute("/agent"),
  AGENT_CLIENTS: appRoute("/agent/clients"),
  AGENT_SETTINGS: appRoute("/agent/settings"),
  ADMIN_BLOGS: appRoute("/admin/blogs"),
  ADMIN_BLOG_NEW: appRoute("/admin/blogs/new"),
  adminBlogEdit: (id: string) => appRoute(`/admin/blogs/${id}/edit`),
  customerDetail: (id: string) => appRoute(`/customers/${id}`),
  dealerDetail: (id: string) => appRoute(`/dealers/${id}`),
  purchaseOrderDetail: (id: string) => appRoute(`/purchase-orders/${id}`),
  invoiceDetail: (id: string) => appRoute(`/invoices/${id}`),
};
