"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery, keepPreviousData, useIsFetching, useQueryClient } from "@tanstack/react-query";
import { format, parseISO, subDays, isValid } from "date-fns";
import { DatePeriod, day } from "@/components/ui/date-period";
import { ArrowRight, ArrowUpDown, ChevronDown, RefreshCw, Search } from "lucide-react";
import { useQueryStates, parseAsString } from "nuqs";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { useAuth } from "@/components/auth/auth-provider";
import { useFeature } from "@/hooks/useFeature";
import { useVisibleSidebarGroups } from "@/components/layout/use-visible-sidebar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Pagination } from "@/components/ui/pagination";
import { Skeleton } from "@/components/ui/skeleton";
import { getJson } from "@/lib/api-client";
import { formatCurrency, formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";
import { APP_ROUTES } from "@/lib/routes";
type SummaryData = {
  totalCreditOutstanding: number;
  customersWithDue: number;
  totalCustomers: number;
  totalSalesToday: number;
  totalOrdersToday: number;
  gstCollectedToday: number;
  wholesaleSalesToday: number;
  creditIssuedToday: number;
  invoicesToday: number;
  igstToday: number;
  cgstSgstToday: number;
};

type PaginatedSection<T> = {
  items: T[];
  total: number;
  page: number;
};

type CategoryItem = {
  categoryId: string | null;
  name: string;
  icon: string;
  color: string;
  totalQty: number;
  totalRevenue: number;
  orderCount: number;
};

type ProductItem = {
  productId: string | null;
  name: string;
  totalQty: number;
  totalRevenue: number;
  orderCount: number;
};

type LowStockProductItem = {
  productId: string;
  name: string;
  sku: string;
  unit: string;
  price: number;
  onHandQty: number;
  lowStockThreshold: number;
  stockPercent: number;
  categoryName: string;
  categoryIcon: string;
  categoryColor: string;
};

type LowStockCategoryItem = {
  categoryId: string | null;
  name: string;
  icon: string;
  color: string;
  count: number;
  criticalCount: number;
};

type TrendPoint = { date: string; revenue: number; orders: number };

type AnalyticsData = {
  topSellingCategories: PaginatedSection<CategoryItem>;
  topSellingProducts: PaginatedSection<ProductItem>;
  revenueByCategory: PaginatedSection<CategoryItem>;
  revenueByProduct: PaginatedSection<ProductItem>;
  lowStockProducts: PaginatedSection<LowStockProductItem>;
  lowStockCategories: { items: LowStockCategoryItem[]; total: number };
  salesTrend: TrendPoint[];
};

const PAGE_SIZE = 5;
const panel = "min-w-0 rounded-xl border bg-card p-4 sm:p-5";

function Metric({ name, value, href, hint }: { name: string; value: string; href?: string; hint: string }) {
  const content = (
    <>
      <span className="flex items-center justify-between gap-1 text-sm font-medium text-muted-foreground">
        {name}
        {href && <ArrowRight aria-hidden className="size-4 shrink-0 text-primary" />}
      </span>
      <strong className="mt-1 block text-xl font-semibold tracking-tight tabular-nums [overflow-wrap:anywhere] sm:text-2xl">
        {value}
      </strong>
      <span className="mt-1 block text-xs text-muted-foreground">{hint}</span>
    </>
  );
  return href ? (
    <Link className="p-3 hover:bg-muted sm:p-5" href={href}>
      {content}
    </Link>
  ) : (
    <div className="p-3 sm:p-5">{content}</div>
  );
}

function LoadError({ retry, children }: { retry: () => void; children: React.ReactNode }) {
  return (
    <div role="alert" className={cn(panel, "flex flex-wrap items-center justify-between gap-2 text-sm")}>
      {children}
      <Button type="button" variant="outline" onClick={retry}>
        Try again
      </Button>
    </div>
  );
}

function DashboardHome({ token, outletId }: { token: string; outletId: string | null }) {
  const { user, hasPermission } = useAuth();
  const dashboard = hasPermission("dashboard", "read");
  const canReadReports = dashboard && hasPermission("reports", "read");
  const canReadAnalytics = dashboard && hasPermission("analytics", "read");
  const visible = useVisibleSidebarGroups().flatMap((group) => group.items);
  const link = (path: string) => visible.find((item) => item.path === path)?.path;
  const credit = useFeature("credit_khata");
  const gst = useFeature("gst_invoices");
  const wholesale = useFeature("wholesale_billing");
  const currency = user?.currency || "INR";
  const money = (amount: number) => formatCurrency(amount, currency);
  const [query, setQuery] = useQueryStates({
    from: parseAsString.withDefault(""),
    to: parseAsString.withDefault(""),
  });
  const today = day(new Date());
  const valid =
    [query.from, query.to].every((value) => /^\d{4}-\d\d-\d\d$/.test(value) && isValid(parseISO(value))) &&
    query.to >= query.from;
  const { from, to } = valid ? query : { from: today, to: today };
  const current = from === today && to === today;
  const client = useQueryClient();
  const refreshing = useIsFetching({ queryKey: ["dashboard-analytics", outletId] }) > 0;
  const summary = useQuery({
    queryKey: ["reports-summary", outletId, from, to],
    queryFn: () => getJson<SummaryData>("/reports/summary", token, { outletId: outletId ?? undefined, from, to }),
    enabled: canReadReports,
  });
  const info = summary.data;
  const breakdown = info && [
    ...(credit ? [["Credit given", money(info.creditIssuedToday)]] : []),
    ...(wholesale ? [["Wholesale sales", money(info.wholesaleSalesToday)]] : []),
    ...(gst
      ? [
          ["GST collected", money(info.gstCollectedToday)],
          ["IGST", money(info.igstToday)],
          ["CGST + SGST", money(info.cgstSgstToday)],
          ["Invoices", formatNumber(info.invoicesToday)],
        ]
      : []),
  ];
  if (!canReadAnalytics && !canReadReports)
    return (
      <section className="space-y-4">
        <h1 className="text-2xl font-semibold">Store tasks</h1>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {visible
            .filter((item) => item.path !== APP_ROUTES.DASHBOARD)
            .map((item) => (
              <Link
                key={item.path}
                href={item.path}
                className={cn(panel, "flex items-center justify-between font-medium hover:border-primary")}
              >
                {item.title}
                <ArrowRight className="size-4 text-primary" />
              </Link>
            ))}
        </div>
      </section>
    );
  return (
    <div className="@container space-y-4 sm:space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">Store overview</h1>
        <div className="flex min-w-0 items-end gap-2">
          <DatePeriod
            report
            label="Sales period"
            from={from}
            to={to}
            onChange={(from, to) => setQuery({ from, to })}
          />
          <Button
            type="button"
            size="icon"
            variant="outline"
            aria-label="Refresh overview"
            disabled={summary.isFetching || refreshing}
            onClick={() => {
              if (canReadReports) summary.refetch();
              if (canReadAnalytics) client.invalidateQueries({ queryKey: ["dashboard-analytics", outletId] });
            }}
          >
            <RefreshCw className={cn((summary.isFetching || refreshing) && "animate-spin")} />
          </Button>
        </div>
      </div>
      {canReadReports &&
        (summary.isError ? (
          <LoadError retry={summary.refetch}>Could not load sales totals.</LoadError>
        ) : info ? (
          <section aria-label="Sales summary" className="overflow-hidden rounded-xl border bg-card">
            <div className="grid grid-cols-2 gap-px bg-border @3xl:grid-cols-4 [&>*]:bg-card">
              <Metric
                name="Sales"
                value={money(info.totalSalesToday)}
                hint={current ? "Today" : "Selected dates"}
                href={link(APP_ROUTES.REPORTS)}
              />
              <Metric
                name="Bills"
                value={formatNumber(info.totalOrdersToday)}
                hint="Completed sales"
                href={link(APP_ROUTES.ORDERS)}
              />
              <Metric
                name="Average bill"
                value={info.totalOrdersToday ? money(info.totalSalesToday / info.totalOrdersToday) : "N/A"}
                hint="Per completed bill"
              />
              {credit ? (
                <Metric
                  name="Khata due"
                  value={money(info.totalCreditOutstanding)}
                  hint={`${formatNumber(info.customersWithDue)} customers · All outlets`}
                  href={link(APP_ROUTES.CUSTOMERS) && APP_ROUTES.CUSTOMERS + "?balanceFilter=due"}
                />
              ) : (
                <Metric
                  name="Customers"
                  value={formatNumber(info.totalCustomers)}
                  hint="All outlets"
                  href={link(APP_ROUTES.CUSTOMERS)}
                />
              )}
            </div>
            {breakdown && breakdown.length > 0 && (
              <details className="border-t">
                <summary className="group flex min-h-11 list-none items-center gap-2 px-4 text-sm font-medium text-primary sm:px-5">
                  Sales breakdown <ChevronDown className="size-4 group-open:rotate-180" />
                </summary>
                <dl className="grid grid-cols-2 gap-4 px-4 pb-4 sm:grid-cols-3 sm:px-5 @5xl:grid-cols-6">
                  {breakdown.map(([name, value]) => (
                    <div key={name}>
                      <dt className="text-xs text-muted-foreground">{name}</dt>
                      <dd className="font-medium tabular-nums">{value}</dd>
                    </div>
                  ))}
                </dl>
              </details>
            )}
          </section>
        ) : (
          <Skeleton className="h-40" />
        ))}
      {canReadAnalytics && (
        <Analytics
          key={outletId + from + to}
          token={token}
          outletId={outletId}
          from={current ? day(subDays(new Date(), 6)) : from}
          to={to}
          currency={currency}
          canOrder={!!link(APP_ROUTES.PURCHASE_ORDERS) && hasPermission("purchase_orders", "create")}
        />
      )}
    </div>
  );
}

function Trend({ points, currency, period }: { points: TrendPoint[]; currency: string; period: string }) {
  const [metric, setMetric] = React.useState<"revenue" | "orders">("revenue");
  const value = (n: number, compact = false) =>
    metric === "orders" ? formatNumber(n) : formatCurrency(n, currency, "en-IN", compact);
  const date = (s: string) => format(parseISO(s), "d MMM");
  return (
    <section className={cn(panel, "flex flex-col")}>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="font-semibold">Sales trend</h2>
          <p className="text-sm text-muted-foreground">{period}</p>
        </div>
        <div className="inline-flex rounded-lg bg-muted p-1">
          {(["revenue", "orders"] as const).map((m) => (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              key={m}
              aria-pressed={metric === m}
              className="h-8 aria-pressed:bg-card aria-pressed:text-primary aria-pressed:shadow-xs"
              onClick={() => setMetric(m)}
            >
              {m === "revenue" ? "Revenue" : "Bills"}
            </Button>
          ))}
        </div>
      </div>
      {points.length ? (
        <div className="min-h-56 min-w-0 flex-1">
          <ResponsiveContainer width="100%" height={236} initialDimension={{ width: 320, height: 236 }}>
            <BarChart data={points} margin={{ left: 0, right: 8, top: 8, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="var(--border)" />
              <XAxis
                dataKey="date"
                tickFormatter={date}
                tickLine={false}
                axisLine={false}
                minTickGap={10}
                dy={6}
                tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
              />
              <YAxis
                tickFormatter={(n) => value(n, true)}
                allowDecimals={false}
                tickLine={false}
                axisLine={false}
                width={60}
                tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
              />
              <Tooltip
                formatter={(n) => [value(Number(n)), metric === "revenue" ? "Revenue" : "Bills"]}
                labelFormatter={(n) => date(String(n))}
                cursor={{ fill: "var(--muted)" }}
                contentStyle={{
                  background: "var(--card)",
                  border: "1px solid var(--border)",
                  borderRadius: 8,
                  fontSize: 14,
                }}
              />
              <Bar
                dataKey={metric}
                fill="var(--primary)"
                isAnimationActive={false}
                maxBarSize={48}
                radius={[5, 5, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <p className="py-12 text-center text-sm text-muted-foreground">No completed sales for these dates.</p>
      )}
      {points.length > 0 && (
        <details className="text-sm">
          <summary className="flex min-h-11 items-center gap-2 text-primary">
            Daily figures <ChevronDown className="size-4" />
          </summary>
          <table className="w-full text-right tabular-nums">
            <thead>
              <tr>
                <th className="text-left">Sales date</th>
                <th>Revenue</th>
                <th>Bills</th>
              </tr>
            </thead>
            <tbody>
              {points.map((p) => (
                <tr key={p.date} className="border-t">
                  <td className="py-1 text-left">{format(parseISO(p.date), "d MMM yyyy")}</td>
                  <td>{formatCurrency(p.revenue, currency)}</td>
                  <td>{p.orders}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      )}
    </section>
  );
}

function Analytics({
  token,
  outletId,
  from,
  to,
  currency,
  canOrder,
}: {
  token: string;
  outletId: string | null;
  from: string;
  to: string;
  currency: string;
  canOrder: boolean;
}) {
  const [category, setCategory] = React.useState(false);
  const [stockPage, setStockPage] = React.useState(1);
  const [search, setSearch] = React.useState("");
  const [filter, setFilter] = React.useState("");
  const [rankPage, setRankPage] = React.useState(1);
  const [ranking, setRanking] = React.useState("topSellingProducts");
  const [ascending, setAscending] = React.useState(false);
  React.useEffect(() => {
    const timer = setTimeout(() => {
      setFilter(search.trim());
      setStockPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);
  const params = {
    outletId: outletId ?? undefined,
    from,
    to,
    topCatPage: rankPage,
    topProdPage: rankPage,
    revCatPage: rankPage,
    revProdPage: rankPage,
    topCatSort: ascending ? "asc" : "desc",
    topProdSort: ascending ? "asc" : "desc",
    revCatSort: ascending ? "asc" : "desc",
    revProdSort: ascending ? "asc" : "desc",
    topCatLimit: PAGE_SIZE,
    topProdLimit: PAGE_SIZE,
    revCatLimit: PAGE_SIZE,
    revProdLimit: PAGE_SIZE,
    lowStockPage: category ? 1 : stockPage,
    lowStockLimit: PAGE_SIZE,
    lowStockSearch: category ? "" : filter,
    lowStockCatPage: category ? stockPage : 1,
    lowStockCatLimit: PAGE_SIZE,
    lowStockCatSearch: category ? filter : "",
  };
  const { data, isFetching, isError, refetch } = useQuery({
    queryKey: ["dashboard-analytics", outletId, params],
    queryFn: () => getJson<AnalyticsData>("/reports/dashboard-analytics", token, params),
    placeholderData: keepPreviousData,
  });
  if (isError) return <LoadError retry={refetch}>Could not load stock and sales activity.</LoadError>;
  if (!data) return <Skeleton className="h-80" />;
  const stock = category ? data.lowStockCategories : data.lowStockProducts;
  const groups: Record<string, PaginatedSection<ProductItem | CategoryItem>> = {
    topSellingProducts: data.topSellingProducts,
    topSellingCategories: data.topSellingCategories,
    revenueByProduct: data.revenueByProduct,
    revenueByCategory: data.revenueByCategory,
  };
  const ranked = groups[ranking];
  const period =
    from === to
      ? format(parseISO(to), "d MMM yyyy")
      : format(parseISO(from), "d MMM yyyy") + " to " + format(parseISO(to), "d MMM yyyy");
  return (
    <div
      className="grid min-w-0 items-start gap-4 sm:gap-5 @4xl:grid-cols-[minmax(0,1.5fr)_minmax(20rem,1fr)]"
      aria-busy={isFetching}
    >
      <section className={cn(panel, "@4xl:col-start-2 @4xl:row-span-2 @4xl:row-start-1")}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">
            Low stock <span className="ml-1 text-warning">{stock.total}</span>
          </h2>
          {canOrder && outletId && data.lowStockProducts.total > 0 && (
            <Button variant="outline" asChild className="px-3 text-primary">
              <Link href={APP_ROUTES.PURCHASE_ORDER_NEW + "?lowStock=1"}>
                Reorder <ArrowRight />
              </Link>
            </Button>
          )}
        </div>
        <div className="my-3 flex flex-wrap gap-2">
          <div className="relative min-w-0 flex-1 basis-28">
            <Search
              aria-hidden
              className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              type="search"
              className="pl-8"
              aria-label="Search low stock"
              placeholder="Search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Select
            aria-label="Group low stock"
            value={category ? "category" : "product"}
            options={[
              { label: "Products", value: "product" },
              { label: "Categories", value: "category" },
            ]}
            onValueChange={(v) => {
              setCategory(v === "category");
              setStockPage(1);
              setSearch("");
              setFilter("");
            }}
          />
        </div>
        <ul className="divide-y">
          {stock.items.map((item) =>
            "productId" in item ? (
              <li className="flex justify-between gap-3 py-3 text-sm" key={item.productId}>
                <div className="min-w-0">
                  <p className="font-medium [overflow-wrap:anywhere]">{item.name}</p>
                  <p className="mt-1 text-xs text-muted-foreground [overflow-wrap:anywhere]">
                    {[item.sku, item.categoryName].filter(Boolean).join(" · ")}
                  </p>
                </div>
                <div className="shrink-0 text-right tabular-nums">
                  <p className={cn("font-semibold", item.onHandQty <= 0 ? "text-destructive" : "text-warning")}>
                    {item.onHandQty <= 0
                      ? "Out of stock"
                      : formatNumber(item.onHandQty) + " " + item.unit + " left"}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">Alert at {item.lowStockThreshold}</p>
                </div>
              </li>
            ) : (
              <li className="flex justify-between gap-2 py-3 text-sm" key={item.categoryId ?? item.name}>
                <p className="font-medium">{item.name}</p>
                <div className="text-right">
                  {item.count} low<p className="text-xs text-destructive">{item.criticalCount} out of stock</p>
                </div>
              </li>
            ),
          )}
        </ul>
        {!stock.items.length && (
          <p className="py-6 text-sm text-muted-foreground">
            {filter ? "No matches. Try another name." : "No low-stock items."}
          </p>
        )}
        <Pagination
          page={stockPage}
          totalPages={Math.ceil(stock.total / PAGE_SIZE)}
          pageSize={PAGE_SIZE}
          onPageChange={setStockPage}
          disabled={isFetching}
        />
      </section>
      <Trend points={data.salesTrend} currency={currency} period={period} />
      <section className={panel}>
        <h2 className="font-semibold">Sales by item</h2>
        <p className="text-sm text-muted-foreground">{period}</p>
        <div className="my-3 flex flex-wrap gap-2">
          <Select
            aria-label="Rank sales"
            value={ranking}
            options={[
              { label: "Products by quantity", value: "topSellingProducts" },
              { label: "Products by revenue", value: "revenueByProduct" },
              { label: "Categories by quantity", value: "topSellingCategories" },
              { label: "Categories by revenue", value: "revenueByCategory" },
            ]}
            onValueChange={(v) => {
              setRanking(v);
              setRankPage(1);
            }}
          />
          <Button
            variant="outline"
            onClick={() => {
              setAscending(!ascending);
              setRankPage(1);
            }}
          >
            <ArrowUpDown />
            {ascending ? "Lowest first" : "Highest first"}
          </Button>
        </div>
        {ranked.items.length ? (
          <ol className="divide-y text-sm">
            {ranked.items.map((item, i) => (
              <li className="flex items-center justify-between gap-3 py-3" key={i}>
                <div className="min-w-0">
                  <p className="font-medium [overflow-wrap:anywhere]">{item.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {formatNumber(item.totalQty)} sold · {item.orderCount} bills
                  </p>
                </div>
                <strong className="font-semibold tabular-nums">
                  {formatCurrency(item.totalRevenue, currency)}
                </strong>
              </li>
            ))}
          </ol>
        ) : (
          <p className="py-4 text-sm text-muted-foreground">No items sold for these dates.</p>
        )}
        <Pagination
          page={rankPage}
          totalPages={Math.ceil(ranked.total / PAGE_SIZE)}
          pageSize={PAGE_SIZE}
          onPageChange={setRankPage}
          disabled={isFetching}
        />
      </section>
    </div>
  );
}

export default function HomePage() {
  const { user, token, outletId } = useAuth();
  const router = useRouter();

  React.useEffect(() => {
    if (!user) return;
    if (user.role === "superadmin") {
      const perms = user.customPermissions || [];
      if (perms.length > 0 && !perms.some((p) => p.module === "dashboard")) {
        const firstModule = perms[0]?.module;
        const moduleRouteMap: Record<string, string> = {
          blogs: APP_ROUTES.ADMIN_BLOGS,
          businesses: APP_ROUTES.ADMIN_BUSINESSES,
          users: APP_ROUTES.ADMIN_USERS,
          subscriptions: APP_ROUTES.ADMIN_SUBSCRIPTIONS,
          plans: APP_ROUTES.ADMIN_PLANS,
          payments: APP_ROUTES.ADMIN_PAYMENTS,
          agents: APP_ROUTES.ADMIN_AGENTS,
          audit_logs: APP_ROUTES.ADMIN_AUDIT_LOGS,
          settings: APP_ROUTES.ADMIN_SETTINGS,
        };
        router.replace(moduleRouteMap[firstModule] || APP_ROUTES.ADMIN);
      } else {
        router.replace(APP_ROUTES.ADMIN);
      }
    } else if (user.role === "agent") {
      router.replace(APP_ROUTES.AGENT);
    }
  }, [user, router]);

  if (!token || user?.role === "superadmin" || user?.role === "agent") return null;

  return <DashboardHome token={token} outletId={outletId} />;
}
