"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Moon, PanelLeft, Search, Sun, X } from "lucide-react";
import { setIsDarkMode, setIsSidebarCollapsed } from "@/state";
import { useAppDispatch, useAppSelector } from "@/app/redux";
import Logo from "@/app/(components)/Logo";
import LowStockBell from "@/app/(components)/LowStockBell";
import Breadcrumbs from "./Breadcrumbs";

const iconButton =
  "flex h-10 w-10 shrink-0 items-center justify-center rounded-control text-muted hover:bg-sunken hover:text-ink";

const Navbar = () => {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const { isSidebarCollapsed, isDarkMode } = useAppSelector(
    (state) => state.global
  );
  const searchRef = useRef<HTMLInputElement>(null);
  // Phones only: the field replaces the rest of the header while it's open.
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  // Cmd+K / Ctrl+K jumps to the search field.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsSearchOpen(true);
        searchRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (isSearchOpen) searchRef.current?.focus();
  }, [isSearchOpen]);

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    const term = searchRef.current?.value.trim();
    router.push(
      term ? `/products?search=${encodeURIComponent(term)}` : "/products"
    );
    setIsSearchOpen(false);
    searchRef.current?.blur();
  };

  const hiddenBySearch = isSearchOpen ? "hidden md:flex" : "flex";

  return (
    <header className="sticky top-0 z-20 flex h-[60px] items-center gap-2 border-b border-line bg-surface px-4 md:px-5">
      <button
        type="button"
        onClick={() => dispatch(setIsSidebarCollapsed(!isSidebarCollapsed))}
        aria-label={isSidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
        className={`${iconButton} hidden lg:!flex`}
      >
        <PanelLeft className="h-[18px] w-[18px]" aria-hidden />
      </button>
      <Link
        href="/dashboard"
        className={`${hiddenBySearch} items-center gap-2.5 md:!hidden`}
      >
        <Logo className="h-7 w-7" />
        <span className="font-display text-lg font-semibold">Rootstock</span>
      </Link>
      <Breadcrumbs />

      <form
        role="search"
        onSubmit={handleSearch}
        className={`${
          isSearchOpen ? "flex" : "hidden md:flex"
        } relative ml-auto w-full items-center md:max-w-xs`}
      >
        <Search
          className="pointer-events-none absolute left-3 h-4 w-4 text-faint"
          aria-hidden
        />
        <input
          ref={searchRef}
          type="search"
          aria-label="Search products or SKUs"
          placeholder="Search products or SKUs"
          className="h-10 w-full rounded-control border border-line bg-canvas pl-9 pr-3 text-base placeholder:text-faint md:pr-12 md:text-sm"
        />
        <kbd
          className="pointer-events-none absolute right-2.5 hidden rounded border border-line bg-surface px-1.5 font-mono text-xs text-muted md:block"
          aria-hidden
        >
          ⌘K
        </kbd>
      </form>
      {isSearchOpen && (
        <button
          type="button"
          onClick={() => setIsSearchOpen(false)}
          aria-label="Close search"
          className={`${iconButton} md:!hidden`}
        >
          <X className="h-5 w-5" aria-hidden />
        </button>
      )}

      <div className={`${hiddenBySearch} ml-auto items-center gap-1 md:ml-2`}>
        <button
          type="button"
          onClick={() => setIsSearchOpen(true)}
          aria-label="Search"
          className={`${iconButton} md:!hidden`}
        >
          <Search className="h-5 w-5" aria-hidden />
        </button>
        <LowStockBell buttonClass={iconButton} />
        <button
          type="button"
          onClick={() => dispatch(setIsDarkMode(!isDarkMode))}
          aria-label={isDarkMode ? "Use light theme" : "Use dark theme"}
          className={iconButton}
        >
          {isDarkMode ? (
            <Sun className="h-[18px] w-[18px]" aria-hidden />
          ) : (
            <Moon className="h-[18px] w-[18px]" aria-hidden />
          )}
        </button>
      </div>
    </header>
  );
};

export default Navbar;
