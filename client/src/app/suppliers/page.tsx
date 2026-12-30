"use client";

import { useState } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import Button from "@/app/(components)/Button";
import ErrorState from "@/app/(components)/ErrorState";
import Header from "@/app/(components)/Header";
import Skeleton from "@/app/(components)/Skeleton";
import { useHasRole } from "@/lib/useCurrentUser";
import { useGetSuppliersQuery } from "@/state/api";
import SupplierFormDialog from "./SupplierFormDialog";

const headClass = "px-4 py-2.5 font-semibold";

const Suppliers = () => {
  const canManage = useHasRole("MANAGER");
  const { data: suppliers, isError, refetch } = useGetSuppliersQuery();
  const [isCreating, setIsCreating] = useState(false);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-end justify-between gap-3">
        <div>
          <Header name="Suppliers" />
          <p className="mt-1 min-h-5 text-muted">
            {suppliers &&
              `${suppliers.length.toLocaleString()} ${
                suppliers.length === 1 ? "supplier" : "suppliers"
              }`}
          </p>
        </div>
        {canManage && (
          <Button variant="primary" onClick={() => setIsCreating(true)}>
            <Plus className="h-4 w-4" aria-hidden />
            New supplier
          </Button>
        )}
      </div>

      {isError ? (
        <ErrorState title="Couldn't load suppliers." onRetry={refetch} />
      ) : !suppliers ? (
        <Skeleton className="h-64" />
      ) : suppliers.length === 0 ? (
        <p className="rounded-card border border-line bg-surface px-4 py-10 text-center text-muted">
          No suppliers yet.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-card border border-line bg-surface">
          <table className="w-full text-left text-[13px]">
            <thead className="bg-sunken text-xs text-muted">
              <tr>
                <th scope="col" className={headClass}>
                  Name
                </th>
                <th scope="col" className={`${headClass} hidden md:table-cell`}>
                  Contact
                </th>
                <th scope="col" className={`${headClass} text-right`}>
                  Products
                </th>
                <th scope="col" className={`${headClass} text-right`}>
                  Low on stock
                </th>
              </tr>
            </thead>
            <tbody>
              {suppliers.map((supplier) => (
                <tr
                  key={supplier.supplierId}
                  className="border-t border-line hover:bg-canvas"
                >
                  <td className="px-4 py-3">
                    <Link
                      href={`/suppliers/${encodeURIComponent(supplier.supplierId)}`}
                      className="font-semibold hover:text-brand hover:underline"
                    >
                      {supplier.name}
                    </Link>
                  </td>
                  <td className="hidden px-4 py-3 text-muted md:table-cell">
                    {[supplier.email, supplier.phone]
                      .filter(Boolean)
                      .join(", ")}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {supplier.productCount}
                  </td>
                  <td
                    className={`px-4 py-3 text-right tabular-nums ${
                      supplier.lowStockCount > 0
                        ? "font-semibold text-warn"
                        : "text-muted"
                    }`}
                  >
                    {supplier.lowStockCount}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {isCreating && (
        <SupplierFormDialog onClose={() => setIsCreating(false)} />
      )}
    </div>
  );
};

export default Suppliers;
