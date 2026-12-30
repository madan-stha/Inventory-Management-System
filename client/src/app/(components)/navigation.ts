import {
  ClipboardList,
  LayoutDashboard,
  Receipt,
  SlidersHorizontal,
  Sprout,
  Table2,
  Truck,
  Users,
  type LucideIcon,
} from "lucide-react";
import { hasRole, type Role } from "@inventory/shared";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Hidden from users below this role. */
  minimumRole?: Role;
};

const dashboard = {
  href: "/dashboard",
  label: "Dashboard",
  icon: LayoutDashboard,
};
const products = { href: "/products", label: "Products", icon: Sprout };
const inventory = { href: "/inventory", label: "Inventory", icon: Table2 };
const purchaseOrders = {
  href: "/purchase-orders",
  label: "Purchase orders",
  icon: ClipboardList,
};
const suppliers = { href: "/suppliers", label: "Suppliers", icon: Truck };
const expenses = { href: "/expenses", label: "Expenses", icon: Receipt };
const users: NavItem = {
  href: "/users",
  label: "Users",
  icon: Users,
  minimumRole: "ADMIN",
};
const settings = {
  href: "/settings",
  label: "Settings",
  icon: SlidersHorizontal,
};

export const navGroups: { label: string; items: NavItem[] }[] = [
  { label: "Overview", items: [dashboard] },
  { label: "Stock", items: [products, inventory] },
  { label: "Purchasing", items: [purchaseOrders, suppliers] },
  { label: "Money", items: [expenses] },
  { label: "Admin", items: [users, settings] },
];

/** Phones: the first three get a tab, the rest sit behind "More". */
export const primaryTabs: NavItem[] = [dashboard, products, inventory];
export const moreTabs: NavItem[] = [
  purchaseOrders,
  suppliers,
  expenses,
  users,
  settings,
];

export const visibleTo = (role: Role) => (item: NavItem) =>
  !item.minimumRole || hasRole(role, item.minimumRole);

/** True on the item's page and anything below it; "/" shows the dashboard. */
export const isActivePath = (pathname: string, href: string) =>
  pathname === href ||
  pathname.startsWith(`${href}/`) ||
  (pathname === "/" && href === "/dashboard");
