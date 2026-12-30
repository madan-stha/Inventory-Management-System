"use client";

import { useState } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import {
  orderStatuses,
  orderStatusLabels,
  type OrderStatus,
} from "@inventory/shared";
import { buttonClass } from "@/app/(components)/Button";
import ErrorState from "@/app/(components)/ErrorState";
import { inputClass } from "@/app/(components)/Field";
import FilterPills from "@/app/(components)/FilterPills";
import Header from "@/app/(components)/Header";
import Pagination from "@/app/(components)/Pagination";
import Skeleton from "@/app/(components)/Skeleton";
import { useHasRole } from "@/lib/useCurrentUser";
import { useGetPurchaseOrdersQuery, useGetSuppliersQuery } from "@/state/api";
import OrdersTable from "./OrdersTable";

const statusOptions = [
  { value: undefined, label: "All" },
  ...orderStatuses.map((value) => ({ value, label: orderStatusLabels[value] })),
];

const PurchaseOrders = () => {
  const canManage = useHasRole("MANAGER");
  const [status, setStatus] = useState<OrderStatus | undefined>();
  const [supplierId, setSupplierId] = useState("");
  const [page, setPage] = useState(1);
  const { data: suppliers = [] } = useGetSuppliersQuery();
  const { data, currentData, isFetching, isError, refetch } =
    useGetPurchaseOrdersQuery({
      status,
      supplierId: supplierId || undefined,
      page,
    });
  // Not while the same list is refreshed in the background.
  const isChanging = isFetching && !currentData;
  const isFiltered = Boolean(status || supplierId);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-end justify-between gap-3">
        <div>
          <Header name="Purchase orders" />
          <p className="mt-1 min-h-5 text-muted">
            {data &&
              `${data.total.toLocaleString()} ${
                data.total === 1 ? "order" : "orders"
              }${isFiltered ? " match" : ""}`}
          </p>
        </div>
        {canManage && (
          <Link href="/purchase-orders/new" className={buttonClass("primary")}>
            <Plus className="h-4 w-4" aria-hidden />
            New order
          </Link>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <select
          aria-label="Supplier"
          value={supplierId}
          onChange={(e) => {
            setSupplierId(e.target.value);
            setPage(1);
          }}
          className={`${inputClass()} sm:!w-56`}
        >
          <option value="">All suppliers</option>
          {suppliers.map((supplier) => (
            <option key={supplier.supplierId} value={supplier.supplierId}>
              {supplier.name}
            </option>
          ))}
        </select>
        <FilterPills<OrderStatus | undefined>
          label="Status"
          value={status}
          options={statusOptions}
          onChange={(value) => {
            setStatus(value);
            setPage(1);
          }}
        />
      </div>

      {isError ? (
        <ErrorState title="Couldn't load purchase orders." onRetry={refetch} />
      ) : !data ? (
        <Skeleton className="h-64" />
      ) : data.items.length === 0 ? (
        <p className="rounded-card border border-line bg-surface px-4 py-10 text-center text-muted">
          {isFiltered ? "No orders match." : "No purchase orders yet."}
        </p>
      ) : (
        <>
          <div
            aria-busy={isChanging}
            className="overflow-x-auto rounded-card border border-line bg-surface"
          >
            <OrdersTable orders={data.items} />
          </div>
          <Pagination {...data} disabled={isChanging} onChange={setPage} />
        </>
      )}
    </div>
  );
};

export default PurchaseOrders;
