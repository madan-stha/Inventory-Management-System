"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut } from "lucide-react";
import { roleLabels } from "@inventory/shared";
import { useAppSelector } from "@/app/redux";
import Logo from "@/app/(components)/Logo";
import {
  isActivePath,
  navGroups,
  visibleTo,
  type NavItem,
} from "@/app/(components)/navigation";
import { initials } from "@/lib/initials";
import { useCurrentUser } from "@/lib/useCurrentUser";
import { useLowStockProducts } from "@/lib/useLowStockProducts";
import { useSignOut } from "@/lib/useSignOut";

type SidebarLinkProps = NavItem & {
  labelClass: string;
  /** Shown beside the label, e.g. how many products are low on stock. */
  count?: number;
};

const SidebarLink = ({
  href,
  icon: Icon,
  label,
  labelClass,
  count = 0,
}: SidebarLinkProps) => {
  const isActive = isActivePath(usePathname(), href);
  return (
    <Link
      href={href}
      title={label}
      aria-label={count > 0 ? `${label}, ${count} low on stock` : label}
      aria-current={isActive ? "page" : undefined}
      className={`relative flex h-10 items-center gap-3 rounded-lg px-3 font-medium transition-colors focus-visible:outline-[#7fd3a2] ${
        isActive
          ? "bg-[#ffffff14] text-[#ffffff] shadow-[inset_3px_0_0_#7fd3a2]"
          : "text-[#b9c9be] hover:bg-[#ffffff0d] hover:text-[#ffffff]"
      }`}
    >
      <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden />
      <span className={labelClass}>{label}</span>
      {count > 0 && (
        <span
          className={`${labelClass} ml-auto rounded-full bg-[#7a2c45] px-2 text-xs leading-5 text-[#ffd9e6]`}
        >
          {count > 99 ? "99+" : count}
        </span>
      )}
    </Link>
  );
};

/**
 * Icon rail on tablets, full width from lg up unless the user collapsed it.
 * Phones use TabBar instead. The rail is dark in both themes, so its colours
 * are fixed rather than taken from the theme tokens.
 */
const Sidebar = () => {
  const isCollapsed = useAppSelector(
    (state) => state.global.isSidebarCollapsed
  );
  const user = useCurrentUser();
  const { signOut, isSigningOut } = useSignOut();
  const { count: lowStockCount } = useLowStockProducts();
  const labelClass = isCollapsed ? "hidden" : "hidden lg:inline";

  if (!user) return null;

  return (
    <aside
      className={`sticky top-0 hidden h-screen w-16 shrink-0 flex-col overflow-y-auto bg-rail px-2 py-4 transition-[width] duration-200 motion-reduce:transition-none md:flex ${
        isCollapsed ? "" : "lg:w-58 lg:px-3"
      }`}
    >
      <Link
        href="/dashboard"
        aria-label="Rootstock, go to the dashboard"
        className="flex items-center gap-3 px-2 pb-4"
      >
        <Logo className="h-8 w-8 shrink-0" />
        <span
          className={`${labelClass} font-display text-xl font-semibold text-[#eef4ef]`}
        >
          Rootstock
        </span>
      </Link>

      <nav aria-label="Main" className="flex flex-1 flex-col gap-1">
        {navGroups.map((group) => (
          <div key={group.label} className="flex flex-col gap-1">
            <p className={`${labelClass} px-3 pt-3 text-xs text-[#8ba394]`}>
              {group.label}
            </p>
            {group.items.filter(visibleTo(user.role)).map((item) => (
              <SidebarLink
                key={item.href}
                {...item}
                labelClass={labelClass}
                count={item.href === "/inventory" ? lowStockCount : undefined}
              />
            ))}
          </div>
        ))}
      </nav>

      <div
        className={`mt-4 flex flex-col items-center gap-2 border-t border-[#ffffff14] pt-4 ${
          isCollapsed ? "" : "lg:flex-row lg:gap-3 lg:pl-2"
        }`}
      >
        <span
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#2c5a43] text-xs font-semibold text-[#dff0e5]"
          title={user.name}
          aria-hidden
        >
          {initials(user.name)}
        </span>
        <div className={`${labelClass} min-w-0 flex-1`}>
          <p className="truncate font-medium text-[#eef4ef]">{user.name}</p>
          <p className="text-xs text-[#8ba394]">{roleLabels[user.role]}</p>
        </div>
        <button
          type="button"
          onClick={signOut}
          disabled={isSigningOut}
          aria-label="Sign out"
          title="Sign out"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-[#b9c9be] hover:bg-[#ffffff0d] hover:text-[#ffffff] focus-visible:outline-[#7fd3a2]"
        >
          <LogOut className="h-[18px] w-[18px]" aria-hidden />
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
