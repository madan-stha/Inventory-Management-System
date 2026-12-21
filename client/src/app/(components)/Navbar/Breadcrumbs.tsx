"use client";

import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import { skipToken } from "@reduxjs/toolkit/query";
import { ChevronRight } from "lucide-react";
import { isActivePath, navGroups } from "@/app/(components)/navigation";
import { useGetProductQuery } from "@/state/api";

const Breadcrumbs = () => {
  const pathname = usePathname();
  const { productId } = useParams<{ productId?: string }>();
  // The product page makes the same request, so this comes from the cache.
  const { data: product } = useGetProductQuery(productId ?? skipToken);
  const section = navGroups
    .flatMap((group) => group.items)
    .find((item) => isActivePath(pathname, item.href));
  if (!section) return null;

  return (
    <nav aria-label="Breadcrumb" className="hidden min-w-0 md:block">
      <ol className="flex items-center gap-1.5">
        {productId ? (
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
              <span className="truncate font-semibold">
                {product?.name ?? "Product"}
              </span>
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
