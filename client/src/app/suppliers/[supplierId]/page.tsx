"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Pencil, Plus } from "lucide-react";
import Button, { buttonClass } from "@/app/(components)/Button";
import Card from "@/app/(components)/Card";
import ErrorState from "@/app/(components)/ErrorState";
import Header from "@/app/(components)/Header";
import NotFound from "@/app/(components)/NotFound";
import Pagination from "@/app/(components)/Pagination";
import Skeleton from "@/app/(components)/Skeleton";
import StockBadge from "@/app/(components)/StockBadge";
import OrdersTable from "@/app/purchase-orders/OrdersTable";
import { formatCurrency } from "@/lib/currency";
import { useHasRole } from "@/lib/useCurrentUser";
import { useGetPurchaseOrdersQuery, useGetSupplierQuery } from "@/state/api";
import SupplierFormDialog from "../SupplierFormDialog";

const headClass = "px-4 py-2.5 font-semibold";

const SupplierPage = () => {
  const { supplierId } = useParams<{ supplierId: string }>();
  const canManage = useHasRole("MANAGER");
  const [isEditing, setIsEditing] = useState(false);
  const [page, setPage] = useState(1);
  const {
    currentData: supplier,
    isError,
    error,
    refetch,
  } = useGetSupplierQuery(supplierId);
  const orders = useGetPurchaseOrdersQuery({ supplierId, page, pageSize: 10 });

  if (isError && (error as { status?: number })?.status === 404) {
    return (
      <NotFound
        title="This supplier doesn't exist"
        href="/suppliers"
        linkLabel="Back to suppliers"
      />
    );
  }
  // A failed refresh keeps what's on screen, and any open form.
  if (isError && !supplier) {
    return <ErrorState title="Couldn't load the supplier." onRetry={refetch} />;
  }
  if (!supplier) {
    return (
      <div className="flex flex-col gap-5">
        <Skeleton className="h-20" />
        <Skeleton className="h-64" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Header name={supplier.name} />
          <p className="mt-1 flex flex-wrap gap-x-4 text-muted">
            {supplier.email && (
              <a
                href={`mailto:${supplier.email}`}
                className="hover:text-brand hover:underline"
              >
                {supplier.email}
              </a>
            )}
            {supplier.phone && (
              <a
                href={`tel:${supplier.phone.replace(/[^\d+]/g, "")}`}
                className="hover:text-brand hover:underline"
              >
                {supplier.phone}
              </a>
            )}
            {!supplier.email && !supplier.phone && "No contact details"}
          </p>
        </div>
        {canManage && (
          <div className="flex gap-2">
            <Button onClick={() => setIsEditing(true)}>
              <Pencil className="h-4 w-4" aria-hidden />
              Edit
            </Button>
            <Link
              href={`/purchase-orders/new?supplierId=${encodeURIComponent(supplierId)}`}
              className={buttonClass("primary")}
            >
              <Plus className="h-4 w-4" aria-hidden />
              New order
            </Link>
          </div>
        )}
      </div>

      <Card title="Products" className="overflow-hidden">
        {supplier.products.length === 0 ? (
          <p className="border-t border-line px-4 py-6 text-muted">
            No products have this supplier yet. Edit a product to set its
            supplier.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="bg-sunken text-xs text-muted">
                <tr>
                  <th scope="col" className={headClass}>
                    Name
                  </th>
                  <th scope="col" className={`${headClass} text-right`}>
                    In stock
                  </th>
                  <th
                    scope="col"
                    className={`${headClass} hidden text-right sm:table-cell`}
                  >
                    Reorder at
                  </th>
                  <th scope="col" className={`${headClass} text-right`}>
                    On order
                  </th>
                  <th
                    scope="col"
                    className={`${headClass} hidden text-right sm:table-cell`}
                  >
                    Last cost
                  </th>
                </tr>
              </thead>
              <tbody>
                {supplier.products.map((product) => (
                  <tr
                    key={product.productId}
                    className="border-t border-line hover:bg-canvas"
                  >
                    <td className="px-4 py-3">
                      <span className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/products/${encodeURIComponent(product.productId)}`}
                          className="font-semibold hover:text-brand hover:underline"
                        >
                          {product.name}
                        </Link>
                        <StockBadge {...product} />
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {product.stockQuantity.toLocaleString()}
                    </td>
                    <td className="hidden px-4 py-3 text-right tabular-nums sm:table-cell">
                      {product.reorderLevel.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {product.onOrder.toLocaleString()}
                    </td>
                    <td className="hidden px-4 py-3 text-right tabular-nums sm:table-cell">
                      {product.lastCost == null
                        ? "–"
                        : formatCurrency(product.lastCost)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card title="Purchase orders" className="overflow-hidden">
        {orders.isError ? (
          <div className="px-4 pb-4">
            <ErrorState
              title="Couldn't load purchase orders."
              onRetry={orders.refetch}
            />
          </div>
        ) : !orders.data ? (
          <div className="px-4 pb-4">
            <Skeleton className="h-24" />
          </div>
        ) : orders.data.items.length === 0 ? (
          <p className="border-t border-line px-4 py-6 text-muted">
            No orders with this supplier yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <OrdersTable orders={orders.data.items} showSupplier={false} />
          </div>
        )}
      </Card>
      {orders.data && orders.data.totalPages > 1 && (
        <Pagination
          {...orders.data}
          disabled={orders.isFetching}
          onChange={setPage}
        />
      )}

      {isEditing && (
        <SupplierFormDialog
          supplier={supplier}
          onClose={() => setIsEditing(false)}
        />
      )}
    </div>
  );
};

export default SupplierPage;
