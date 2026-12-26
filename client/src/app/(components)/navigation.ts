import {
  LayoutDashboard,
  Receipt,
  SlidersHorizontal,
  Sprout,
  Table2,
  Users,
  type LucideIcon,
} from "lucide-react";

export type NavItem = { href: string; label: string; icon: LucideIcon };

const dashboard = {
  href: "/dashboard",
  label: "Dashboard",
  icon: LayoutDashboard,
};
const products = { href: "/products", label: "Products", icon: Sprout };
const inventory = { href: "/inventory", label: "Inventory", icon: Table2 };
const expenses = { href: "/expenses", label: "Expenses", icon: Receipt };
const users = { href: "/users", label: "Users", icon: Users };
const settings = {
  href: "/settings",
  label: "Settings",
  icon: SlidersHorizontal,
};

export const navGroups: { label: string; items: NavItem[] }[] = [
  { label: "Overview", items: [dashboard] },
  { label: "Stock", items: [products, inventory] },
  { label: "Money", items: [expenses] },
  { label: "Admin", items: [users, settings] },
];

/** Phones: the first three get a tab, the rest sit behind "More". */
export const primaryTabs: NavItem[] = [dashboard, products, inventory];
export const moreTabs: NavItem[] = [expenses, users, settings];

/** True on the item's page and anything below it; "/" shows the dashboard. */
export const isActivePath = (pathname: string, href: string) =>
  pathname === href ||
  pathname.startsWith(`${href}/`) ||
  (pathname === "/" && href === "/dashboard");
