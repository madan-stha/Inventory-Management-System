"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bell } from "lucide-react";
import { useGetProductsQuery } from "@/state/api";

/** The header bell: products at or below their reorder level. */
const LowStockBell = () => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  // Emptiest first. Shares the "Products" cache tag, so sales, purchases and
  // edits refresh it.
  const { data } = useGetProductsQuery({
    lowStock: "true",
    sortBy: "stockQuantity",
    sortOrder: "asc",
    pageSize: 8,
  });
  const count = data?.total ?? 0;

  // Close on a click outside or Escape.
  useEffect(() => {
    if (!isOpen) return;
    const onClick = (e: MouseEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) setIsOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setIsOpen(false);
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [isOpen]);

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        aria-expanded={isOpen}
        aria-haspopup="true"
        aria-label={count ? `${count} low-stock alerts` : "No low-stock alerts"}
        className="relative block"
      >
        <Bell className="text-gray-500" size={24} />
        {count > 0 && (
          <span className="absolute -top-2 -right-2 inline-flex items-center justify-center px-[0.4rem] py-1 text-xs font-semibold leading-none text-red-100 bg-red-400 rounded-full">
            {count > 99 ? "99+" : count}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-3 w-80 bg-white border border-gray-200 rounded-lg shadow-lg z-30">
          <div className="px-4 py-3 border-b">
            <p className="font-semibold text-gray-700">Low stock</p>
            <p className="text-xs text-gray-500">
              Products at or below their reorder level
            </p>
          </div>
          {count === 0 ? (
            <p className="px-4 py-4 text-sm text-gray-500">
              Everything is above its reorder level.
            </p>
          ) : (
            <ul className="max-h-80 overflow-y-auto">
              {data?.items.map((product) => (
                <li key={product.productId}>
                  <Link
                    href={`/products/${encodeURIComponent(product.productId)}`}
                    onClick={() => setIsOpen(false)}
                    className="flex items-center justify-between gap-3 px-4 py-3 text-sm hover:bg-gray-50"
                  >
                    <span className="min-w-0">
                      <span className="block truncate font-medium text-gray-800">
                        {product.name}
                      </span>
                      <span className="block text-xs text-gray-500">
                        {product.supplier?.name ?? "No supplier"}
                      </span>
                    </span>
                    <span
                      className={`whitespace-nowrap text-xs font-medium ${
                        product.stockQuantity === 0
                          ? "text-red-600"
                          : "text-amber-700"
                      }`}
                    >
                      {product.stockQuantity === 0
                        ? "Out of stock"
                        : `${product.stockQuantity} left`}{" "}
                      / {product.reorderLevel}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {count > (data?.items.length ?? 0) && (
            <Link
              href="/inventory"
              onClick={() => setIsOpen(false)}
              className="block px-4 py-2 border-t text-center text-sm text-blue-600 hover:bg-gray-50"
            >
              See all {count} in Inventory
            </Link>
          )}
        </div>
      )}
    </div>
  );
};

export default LowStockBell;
