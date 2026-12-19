export type UserRole = "superadmin" | "owner" | "manager" | "staff" | "agent";

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface CursorMeta {
  nextCursor: string | null;
  hasNextPage: boolean;
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  meta: {
    pagination?: PaginationMeta;
    cursor?: CursorMeta;
  } | null;
}

export type AuthUser = {
  id: string;
  name: string;
  role: UserRole;
  roleId?: string | null;
  businessId?: string | null;
  outletId?: string | null;
  outletIds?: string[];
  subscriptionStatus?: "trial" | "active" | "expired" | "cancelled" | "payment_locked" | "grace_period" | null;
  trialEndsAt?: string | null;
  trialExpired?: boolean;
  enabledFeatures?: string[];
  businessProfile?: "retail" | "wholesale" | "hybrid";
  planType?: "retail" | "wholesale" | "hybrid";
  customPermissions?: { module: string; actions: string[] }[];
  permissions?: { module: string; actions: string[] }[];
  preferredLoginMethod?: "password" | "otp";
  currency?: string;
  outlets?: Outlet[];
  maintenanceMode?: boolean;
  email?: string;
  phone?: string;
  businessName?: string;
  emailVerified?: boolean;
};

export type Plan = {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  monthlyPrice: number;
  yearlyPrice: number;
  maxOutlets: number;
  maxStaff: number;
  maxProducts: number;
  features: string[];
  planType?: "retail" | "wholesale" | "hybrid";
  featureKeys?: string[];
  isPopular?: boolean;
  isActive: boolean;
};

export type Business = {
  _id: string;
  name: string;
  code: string;
  plan?: string;
  planId?: Plan | string;
  subscriptionStatus?: "trial" | "active" | "expired" | "cancelled" | "payment_locked" | "grace_period";
  status?: "pending" | "active" | "suspended" | "banned";
  trialEndsAt?: string;
  currentPeriodEnd?: string;
  maxOutlets?: number;
  maxStaff?: number;
  maxProducts?: number;
  isActive: boolean;
  currency: string;
  timezone: string;
  logo?: string;
  address?: string;
  gstNumber?: string;
  phone?: string;
  email?: string;
  enabledFeatures?: string[];
  businessProfile?: "retail" | "wholesale" | "hybrid" | "distributor";
  planType?: string;
  customPlanDetails?: {
    price?: number;
    currency?: string;
    billingCycle?: "monthly" | "yearly";
    maxProducts?: number;
    maxOutlets?: number;
    enabledFeatures?: string[];
  };
  settings?: {
    requireCustomerName?: boolean;
    defaultTaxRate?: number;
  };
};

export type Outlet = {
  _id: string;
  businessId: string;
  name: string;
  code: string;
  address?: string;
  phone?: string;
  email?: string;
  isActive: boolean;
  taxEnabled: boolean;
  defaultTaxRate: number;
  billingModes: string[];
  settings?: {
    enableUPI?: boolean;
    enableCard?: boolean;
    enableCash?: boolean;
    enableWallet?: boolean;
    requireCustomerName?: boolean;
    printReceiptDefault?: boolean;
  };
  managerId?: { _id: string; name: string; phone: string } | null;
  status?: "pending" | "active" | "suspended" | "banned";
};

export type Category = {
  _id: string;
  businessId: string;
  parentId?: string | null;
  name: string;
  slug: string;
  icon: string;
  color: string;
  image?: string;
  description?: string;
  productCount?: number;
  sortOrder: number;
  isActive: boolean;
  children?: Category[];
};

export type Brand = {
  _id: string;
  businessId: string;
  name: string;
  slug: string;
  logo?: string;
  productCount?: number;
  isActive: boolean;
};

export type Unit = {
  _id: string;
  businessId: string;
  outletId?: string | null;
  name: string;
  key: string;
  abbreviation?: string;
  sortOrder: number;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
};

export type PackagingUnit = {
  onHandBulkQty?: number;
  unitId: string | Unit;
  qtyPerUnit: number;
  price?: number;
  costPrice?: number;
  isActive?: boolean;
};

export type Product = {
  _id: string;
  businessId: string;
  outletId: string;
  categoryId?: Category | string | null;
  brandId?: Brand | string | null;
  name: string;
  description?: string;
  sku?: string;
  barcode?: string;
  unit: string;
  unitId?: string | Unit;
  price: number;
  costPrice?: number;
  taxRate: number;
  gstRate: number;
  hsnCode?: string;
  packagingUnits?: PackagingUnit[];
  onHandQty: number;
  lowStockThreshold: number;
  isActive: boolean;
  isFeatured?: boolean;
  image?: string;
  tags?: string[];
  sortOrder: number;
};

export type OrderItem = {
  productId?: string;
  name: string;
  qty: number;
  unit?: string;
  soldUnit?: string;
  soldQty?: number;
  hsnCode?: string;
  price: number;
  taxRate: number;
  discount?: number;
  taxableAmount?: number;
  cgst?: number;
  sgst?: number;
  igst?: number;
  lineTotal: number;
  taxTotal: number;
  notes?: string;
};

export type Order = {
  _id: string;
  businessId: string;
  outletId: string;
  orderNumber: string;
  invoiceNumber?: string;
  invoiceGeneratedAt?: string;
  billingMode: "takeaway" | "dine_in" | "parcel" | "quick" | "wholesale";
  taxMode?: "exclusive" | "inclusive";
  customerId?: string;
  customerName?: string;
  customerPhone?: string;
  amountPaid?: number;
  amountDue?: number;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  tax: number;
  taxableAmount?: number;
  cgst?: number;
  sgst?: number;
  igst?: number;
  supplyType?: "intra" | "inter";
  total: number;
  notes?: string;
  status: "pending" | "completed" | "cancelled" | "refunded" | "voided";
  paymentStatus: "paid" | "partial" | "pending";
  payments?: { method: string; amount: number }[];
  createdBy?: { name: string };
  voidedBy?: { name: string };
  voidedAt?: string;
  voidReason?: string;
  refundedBy?: { name: string };
  refundedAt?: string;
  refundReason?: string;
  createdAt: string;
};

export type Payment = {
  _id: string;
  orderId: string;
  method: "cash" | "upi" | "card" | "wallet" | "split" | "credit";
  amount: number;
  split?: { cash?: number; upi?: number; card?: number; wallet?: number };
};

export type Role = {
  _id: string;
  businessId: string;
  name: string;
  description?: string;
  permissions: { module: string; actions: string[] }[];
  outletScope: "all" | "restricted";
  outletIds: string[];
  isSystem: boolean;
};

export type Customer = {
  _id: string;
  businessId: string;
  outletId?: string | null;
  name: string;
  phone?: string;
  gstin?: string;
  address?: string;
  defaultTaxMode?: "exclusive" | "inclusive";
  outstandingBalance: number;
  creditLimit?: number;
  isActive: boolean;
  createdBy?: { name: string };
  createdAt?: string;
};

export type CustomerTransaction = {
  _id: string;
  customerId: string;
  type: "sale" | "payment" | "credit_note" | "opening_balance" | "void_reversal";
  orderId?: { _id: string; orderNumber: string; total: number } | string;
  debit: number;
  credit: number;
  balanceAfter: number;
  note?: string;
  status?: "active" | "voided";
  createdBy?: { name: string };
  createdAt: string;
};

export type StaffUser = {
  _id: string;
  name: string;
  phone: string;
  email?: string;
  role: UserRole;
  businessId: string;
  outletIds: string[];
  roleId?: Role | string | null;
  isActive: boolean;
  lastLoginAt?: string;
  customPermissions?: { module: string; actions: string[] }[];
};

export type Expense = {
  _id: string;
  outletId: string;
  category: string;
  amount: number;
  note?: string;
  date: string;
  status?: "active" | "voided";
  voidedBy?: { name: string };
  voidedAt?: string;
  voidReason?: string;
  createdBy?: { name: string };
  createdAt?: string;
};

export type AuditLog = {
  _id: string;
  actorName?: string;
  actorRole?: string;
  impersonatorName?: string;
  module?: string;
  action: string;
  targetType?: string;
  targetName?: string;
  message?: string;
  ip?: string;
  createdAt: string;
};

export type StockTransfer = {
  _id: string;
  fromOutletId: { _id: string; name: string };
  toOutletId: { _id: string; name: string };
  items: { productId: string; productName: string; qty: number; unit: string }[];
  status: "pending" | "approved" | "completed" | "rejected";
  note?: string;
  requestedBy?: { name: string };
  createdAt: string;
};

export type BlogPost = {
  _id: string;
  title: string;
  slug: string;
  excerpt?: string;
  content?: string;
  coverImage?: string;
  status: "draft" | "published" | "archived";
  publishedAt?: string;
  authorId?: { _id: string; name: string; email?: string } | string;
  createdBy?: { _id: string; name: string; email?: string } | string;
  updatedBy?: { _id: string; name: string; email?: string } | string;
  seoTitle?: string;
  seoDescription?: string;
  canonicalUrl?: string;
  ogImage?: string;
  tags?: string[];
  noindex?: boolean;
  createdAt: string;
  updatedAt: string;
};

export type Dealer = {
  _id: string;
  businessId: string;
  outletId?: string | null;
  name: string;
  contactPerson?: string;
  phone?: string;
  whatsapp?: string;
  email?: string;
  gstin?: string;
  address?: string;
  paymentTermsDays?: number;
  outstandingPayable: number;
  notes?: string;
  suppliedProducts?: {
    productId: { _id: string; name: string; sku?: string; unit?: string; costPrice?: number } | string;
    dealerSku?: string;
    lastUnitCost: number;
    lastOrderedAt?: string;
  }[];
  isActive: boolean;
  createdBy?: { name: string };
  createdAt?: string;
};

export type DealerTransaction = {
  _id: string;
  dealerId: string;
  type: "purchase" | "payment" | "debit_note" | "opening_balance" | "reversal";
  purchaseOrderId?: { _id: string; poNumber: string; total: number; receivedTotal?: number } | string;
  credit: number;
  debit: number;
  balanceAfter: number;
  paymentMethod?: "cash" | "upi" | "bank_transfer" | "cheque" | "card" | "other";
  referenceNumber?: string;
  note?: string;
  status?: "active" | "voided";
  createdBy?: { name: string };
  createdAt: string;
};

export type PurchaseOrderItem = {
  productId: string;
  name: string;
  sku?: string;
  hsnCode?: string;
  orderedQty: number;
  receivedQty: number;
  unit: string;
  packagingUnitId?: string | null;
  conversionFactor: number;
  baseUnit?: string;
  unitCost: number;
  taxRate: number;
  taxAmount: number;
  lineTotal: number;
  notes?: string;
};

export type PurchaseOrderReceipt = {
  receivedAt: string;
  receivedBy?: { name: string } | string;
  dealerInvoiceNumber?: string;
  note?: string;
  totalAmount: number;
  items: {
    productId: string;
    name: string;
    qtyReceived: number;
    baseQtyReceived: number;
    unit: string;
    unitCost: number;
    lineAmount: number;
  }[];
};

export type PurchaseOrder = {
  _id: string;
  businessId: string;
  outletId: { _id: string; name: string; address?: string; phone?: string; email?: string } | string;
  dealerId: Dealer | string;
  poNumber: string;
  status: "draft" | "sent" | "partially_received" | "received" | "cancelled";
  paymentStatus: "unpaid" | "partial" | "paid";
  orderDate: string;
  expectedDeliveryDate?: string;
  sentAt?: string;
  sentVia?: "email" | "whatsapp" | "print" | "manual";
  items: PurchaseOrderItem[];
  subtotal: number;
  taxTotal: number;
  discount: number;
  shippingCharge: number;
  total: number;
  receivedTotal: number;
  amountPaid: number;
  amountDue: number;
  dealerInvoiceNumber?: string;
  notes?: string;
  receipts?: PurchaseOrderReceipt[];
  createdBy?: { name: string };
  createdAt: string;
};
