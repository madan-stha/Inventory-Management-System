"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut, Menu } from "lucide-react";
import {
  isActivePath,
  moreTabs,
  primaryTabs,
  visibleTo,
} from "@/app/(components)/navigation";
import { useCurrentUser } from "@/lib/useCurrentUser";
import { useSignOut } from "@/lib/useSignOut";

const tabClass = (isActive: boolean) =>
  `flex h-16 flex-1 flex-col items-center justify-center gap-1 text-xs ${
    isActive ? "font-semibold text-brand" : "text-muted"
  }`;

/** Bottom navigation on phones, where the sidebar is hidden. */
const TabBar = () => {
  const pathname = usePathname();
  const user = useCurrentUser();
  const { signOut, isSigningOut } = useSignOut();
  const [isMoreOpen, setIsMoreOpen] = useState(false);

  useEffect(() => {
    if (!isMoreOpen) return;
    const onKey = (e: KeyboardEvent) =>
      e.key === "Escape" && setIsMoreOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [isMoreOpen]);

  const close = () => setIsMoreOpen(false);

  if (!user) return null;

  return (
    <div className="md:hidden">
      {isMoreOpen && (
        <div
          className="fixed inset-0 z-30 bg-[#0a140f73]"
          onClick={close}
          aria-hidden
        />
      )}
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)]"
      >
        {isMoreOpen && (
          <ul id="more-tabs" className="border-b border-line p-2">
            {moreTabs
              .filter(visibleTo(user.role))
              .map(({ href, label, icon: Icon }) => (
                <li key={href}>
                  <Link
                    href={href}
                    onClick={close}
                    aria-current={
                      isActivePath(pathname, href) ? "page" : undefined
                    }
                    className={`flex h-12 items-center gap-3 rounded-control px-3 text-base font-medium ${
                      isActivePath(pathname, href)
                        ? "bg-brand-soft text-brand"
                        : "text-ink"
                    }`}
                  >
                    <Icon className="h-5 w-5" aria-hidden />
                    {label}
                  </Link>
                </li>
              ))}
            <li>
              <button
                type="button"
                onClick={signOut}
                disabled={isSigningOut}
                className="flex h-12 w-full items-center gap-3 rounded-control px-3 text-base font-medium"
              >
                <LogOut className="h-5 w-5" aria-hidden />
                Sign out
              </button>
            </li>
          </ul>
        )}
        <div className="flex">
          {primaryTabs.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              onClick={close}
              aria-current={isActivePath(pathname, href) ? "page" : undefined}
              className={tabClass(isActivePath(pathname, href))}
            >
              <Icon className="h-5 w-5" aria-hidden />
              {label}
            </Link>
          ))}
          <button
            type="button"
            onClick={() => setIsMoreOpen((open) => !open)}
            aria-expanded={isMoreOpen}
            aria-controls="more-tabs"
            className={tabClass(
              isMoreOpen ||
                moreTabs.some((tab) => isActivePath(pathname, tab.href))
            )}
          >
            <Menu className="h-5 w-5" aria-hidden />
            More
          </button>
        </div>
      </nav>
    </div>
  );
};

export default TabBar;
