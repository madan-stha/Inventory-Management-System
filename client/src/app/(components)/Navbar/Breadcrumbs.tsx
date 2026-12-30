"use client";

import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import { skipToken } from "@reduxjs/toolkit/query";
import { ChevronRight } from "lucide-react";
import { formatOrderNumber } from "@inventory/shared";
import { isActivePath, navGroups } from "@/app/(components)/navigation";
import {
  useGetProductQuery,
  useGetPurchaseOrderQuery,
  useGetSupplierQuery,
} from "@/state/api";

const staticPages: Record<string, string> = {
  "/purchase-orders/new": "New order",
  "/products/import": "Import",
};

const Breadcrumbs = () => {
  const pathname = usePathname();
  const { productId, supplierId, orderId } = useParams<{
    productId?: string;
    supplierId?: string;
    orderId?: string;
  }>();
  // The page itself makes the same request, so this comes from the cache.
  const { data: product } = useGetProductQuery(productId ?? skipToken);
  const { data: supplier } = useGetSupplierQuery(supplierId ?? skipToken);
  const { data: order } = useGetPurchaseOrderQuery(orderId ?? skipToken);
  // The name of the page below the section, if it is one.
  const detail = productId
    ? (product?.name ?? "Product")
    : supplierId
      ? (supplier?.name ?? "Supplier")
      : orderId
        ? order
          ? formatOrderNumber(order.number)
          : "Order"
        : (staticPages[pathname] ?? null);
  const section = navGroups
    .flatMap((group) => group.items)
    .find((item) => isActivePath(pathname, item.href));
  if (!section) return null;

  return (
    <nav aria-label="Breadcrumb" className="hidden min-w-0 md:block">
      <ol className="flex items-center gap-1.5">
        {detail ? (
          <>
            <li>
              <Link href={section.href} className="text-muted hover:text-ink">
                {section.label}
              </Link>
            </li>
            <li
              className="flex min-w-0 items-center gap-1.5"
              aria-current="page"
            >
              <ChevronRight
                className="h-3.5 w-3.5 shrink-0 text-faint"
                aria-hidden
              />
              <span className="truncate font-semibold">{detail}</span>
            </li>
          </>
        ) : (
          <li className="font-semibold" aria-current="page">
            {section.label}
          </li>
        )}
      </ol>
    </nav>
  );
};

export default Breadcrumbs;
