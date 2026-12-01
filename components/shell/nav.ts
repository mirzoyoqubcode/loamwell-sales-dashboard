import { LayoutDashboard, Package, Settings, ShoppingBag, Users, type LucideIcon } from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  badge?: "toShip" | "lowStock";
}

export const NAV_MAIN: NavItem[] = [
  { href: "/overview", label: "Overview", icon: LayoutDashboard },
  { href: "/orders", label: "Orders", icon: ShoppingBag, badge: "toShip" },
  { href: "/customers", label: "Customers", icon: Users },
  { href: "/products", label: "Products", icon: Package, badge: "lowStock" },
];

export const NAV_SECONDARY: NavItem[] = [{ href: "/settings", label: "Settings", icon: Settings }];

export function isActive(pathname: string, href: string): boolean {
  const clean = pathname.replace(/\/+$/, "") || "/";
  return clean === href || clean.startsWith(`${href}/`);
}
