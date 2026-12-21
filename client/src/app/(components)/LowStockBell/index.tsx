"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bell } from "lucide-react";
import ProductImage from "@/app/(components)/ProductImage";
import StockMeter from "@/app/(components)/StockMeter";
import { useLowStockProducts } from "@/lib/useLowStockProducts";

/** The header bell: products at or below their reorder level. */
const LowStockBell = ({ buttonClass }: { buttonClass: string }) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const { products, count } = useLowStockProducts();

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
        className={`relative ${buttonClass}`}
      >
        <Bell className="h-[18px] w-[18px]" aria-hidden />
        {count > 0 && (
          <span className="absolute right-0.5 top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full border-2 border-surface bg-bloom px-1 text-[11px] font-semibold leading-none text-on-brand">
            {count > 99 ? "99+" : count}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="fixed inset-x-4 top-[64px] z-30 rounded-card border border-line bg-surface shadow-xl md:absolute md:inset-x-auto md:right-0 md:top-full md:mt-2 md:w-80">
          <div className="px-4 py-3">
            <p className="font-semibold">Low stock</p>
            <p className="text-xs text-muted">
              Products at or below their reorder level
            </p>
          </div>
          {count === 0 ? (
            <p className="border-t border-line px-4 py-4 text-muted">
              Everything is above its reorder level.
            </p>
          ) : (
            <ul className="max-h-80 overflow-y-auto">
              {products.map((product) => (
                <li key={product.productId}>
                  <Link
                    href={`/products/${encodeURIComponent(product.productId)}`}
                    onClick={() => setIsOpen(false)}
                    className="flex items-center gap-3 border-t border-line px-4 py-2.5 hover:bg-canvas"
                  >
                    <ProductImage
                      src={product.imageUrl}
                      alt=""
                      className="h-9 w-9"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">
                        {product.name}
                      </span>
                      <StockMeter {...product} className="mt-1.5" />
                    </span>
                    <span
                      className={`w-16 text-right text-xs font-semibold ${
                        product.stockQuantity === 0
                          ? "text-danger"
                          : "text-warn"
                      }`}
                    >
                      {product.stockQuantity === 0
                        ? "Out"
                        : `${product.stockQuantity} of ${product.reorderLevel}`}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {count > products.length && (
            <Link
              href="/inventory"
              onClick={() => setIsOpen(false)}
              className="block border-t border-line px-4 py-2.5 text-center font-semibold text-brand hover:bg-canvas"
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
