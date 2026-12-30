import type { Capability } from "@/domain/staff";

/** The admin area's pages (ADR 0046). `capability` decides who sees the link; each page checks it again for itself. */
export const adminRoutes = {
  home: "/admin",
  visitors: "/admin/visitors",
  twoStep: "/admin/two-step",
  orders: "/admin/orders",
  order: (number: number) => `/admin/orders/${number}`,
  orderPrint: (number: number) => `/admin/orders/${number}/print`,
  returns: "/admin/returns",
  inventory: "/admin/inventory",
  inventoryItem: (id: string) => `/admin/inventory/${id}`,
  codes: "/admin/codes",
  problems: "/admin/code-problems",
  problem: (number: number) => `/admin/code-problems/${number}`,
  products: "/admin/products",
  productNew: "/admin/products/new",
  product: (id: string) => `/admin/products/${id}`,
  productImport: "/admin/products/import",
  categories: "/admin/categories",
  brands: "/admin/brands",
  tags: "/admin/tags",
  promos: "/admin/promo-codes",
  shipping: "/admin/shipping",
  customers: "/admin/customers",
  customer: (id: string) => `/admin/customers/${id}`,
  reviews: "/admin/reviews",
  questions: "/admin/questions",
  messages: "/admin/messages",
  message: (number: number) => `/admin/messages/${number}`,
  branches: "/admin/branches",
  faq: "/admin/faq",
  subscribers: "/admin/newsletter",
  legal: "/admin/legal",
  legalDocument: (type: string) => `/admin/legal/${type.toLowerCase()}`,
  settings: "/admin/settings",
  staff: "/admin/staff",
  audit: "/admin/audit",
} as const;

export type AdminNavKey =
  | "home"
  | "visitors"
  | "orders"
  | "returns"
  | "inventory"
  | "codes"
  | "problems"
  | "products"
  | "categories"
  | "brands"
  | "tags"
  | "promos"
  | "shipping"
  | "customers"
  | "reviews"
  | "questions"
  | "messages"
  | "branches"
  | "faq"
  | "subscribers"
  | "legal"
  | "settings"
  | "staff"
  | "audit";

export const ADMIN_NAV: readonly {
  group: "sell" | "catalog" | "people" | "content" | "store";
  items: readonly { key: AdminNavKey; capability: Capability }[];
}[] = [
  {
    group: "sell",
    items: [
      { key: "home", capability: "orders" },
      { key: "visitors", capability: "orders" },
      { key: "orders", capability: "orders" },
      { key: "returns", capability: "returns" },
      { key: "inventory", capability: "inventory" },
      { key: "codes", capability: "codes" },
      { key: "problems", capability: "problems" },
    ],
  },
  {
    group: "catalog",
    items: [
      { key: "products", capability: "catalog" },
      { key: "categories", capability: "catalog" },
      { key: "brands", capability: "catalog" },
      { key: "tags", capability: "catalog" },
    ],
  },
  {
    group: "people",
    items: [
      { key: "customers", capability: "customers" },
      { key: "reviews", capability: "reviews" },
      { key: "questions", capability: "messages" },
      { key: "messages", capability: "messages" },
      { key: "subscribers", capability: "settings" },
    ],
  },
  {
    group: "content",
    items: [
      { key: "faq", capability: "content" },
      { key: "branches", capability: "content" },
      { key: "legal", capability: "legal" },
    ],
  },
  {
    group: "store",
    items: [
      { key: "promos", capability: "promos" },
      { key: "shipping", capability: "shipping" },
      { key: "settings", capability: "settings" },
      { key: "staff", capability: "staff" },
      { key: "audit", capability: "audit" },
    ],
  },
];
