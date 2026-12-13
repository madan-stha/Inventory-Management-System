"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { DataGrid, GridColDef, GridPaginationModel } from "@mui/x-data-grid";
import { ArrowLeft, Minus, PackagePlus, ShoppingCart } from "lucide-react";
import {
  adjustmentReasonLabels,
  type AdjustmentReason,
  type MovementType,
  type StockMovement,
} from "@inventory/shared";
import Header from "@/app/(components)/Header";
import Rating from "@/app/(components)/Rating";
import { useGetProductMovementsQuery, useGetProductQuery } from "@/state/api";
import StockMovementModal, { MovementMode } from "./StockMovementModal";

const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});
const dateTime = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeStyle: "short",
});

const typeStyles: Record<MovementType, { label: string; className: string }> = {
  SALE: { label: "Sale", className: "bg-blue-100 text-blue-800" },
  PURCHASE: { label: "Purchase", className: "bg-green-100 text-green-800" },
  ADJUSTMENT: { label: "Adjustment", className: "bg-amber-100 text-amber-800" },
};

const columns: GridColDef<StockMovement>[] = [
  {
    field: "createdAt",
    headerName: "Date",
    width: 180,
    valueFormatter: (value: string) => dateTime.format(new Date(value)),
  },
  {
    field: "type",
    headerName: "Type",
    width: 120,
    renderCell: ({ value }) => {
      const style = typeStyles[value as MovementType];
      return (
        <span
          className={`px-2 py-0.5 rounded-full text-xs font-medium ${style.className}`}
        >
          {style.label}
        </span>
      );
    },
  },
  {
    field: "quantityChange",
    headerName: "Change",
    width: 100,
    type: "number",
    renderCell: ({ value }) => (
      <span
        className={
          value > 0 ? "text-green-700 font-medium" : "text-red-700 font-medium"
        }
      >
        {value > 0 ? `+${value.toLocaleString()}` : value.toLocaleString()}
      </span>
    ),
  },
  {
    field: "stockAfter",
    headerName: "Stock after",
    width: 120,
    type: "number",
  },
  {
    field: "unitAmount",
    headerName: "Unit price / cost",
    width: 140,
    type: "number",
    valueFormatter: (value: number | null) =>
      value == null ? "" : currency.format(value),
  },
  {
    field: "totalAmount",
    headerName: "Total",
    width: 130,
    type: "number",
    valueFormatter: (value: number | null) =>
      value == null ? "" : currency.format(value),
  },
  {
    field: "reason",
    headerName: "Details",
    flex: 1,
    minWidth: 200,
    valueGetter: (_value, row) =>
      [
        row.reason
          ? adjustmentReasonLabels[row.reason as AdjustmentReason]
          : null,
        row.note,
      ]
        .filter(Boolean)
        .join(" · "),
  },
];

const ProductDetail = () => {
  const { productId } = useParams<{ productId: string }>();
  const [modal, setModal] = useState<MovementMode | null>(null);
  const [paginationModel, setPaginationModel] = useState<GridPaginationModel>({
    page: 0,
    pageSize: 10,
  });

  const {
    data: product,
    isLoading,
    isError,
    error,
  } = useGetProductQuery(productId);
  const movements = useGetProductMovementsQuery({
    productId,
    page: paginationModel.page + 1,
    pageSize: paginationModel.pageSize,
  });

  if (isLoading) return <div className="py-4">Loading...</div>;

  if (isError || !product) {
    const notFound = (error as { status?: number })?.status === 404;
    return (
      <div className="py-10 text-center">
        <p className="text-red-500">
          {notFound ? "This product doesn't exist." : "Failed to load product."}
        </p>
        <Link
          href="/products"
          className="mt-4 inline-block text-blue-600 hover:underline"
        >
          Back to products
        </Link>
      </div>
    );
  }

  const actionButton =
    "flex items-center gap-2 px-3 py-2 rounded text-sm font-medium text-white";

  return (
    <div className="flex flex-col gap-6 pb-8">
      <Link
        href="/products"
        className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 w-fit"
      >
        <ArrowLeft className="w-4 h-4" /> Products
      </Link>

      {/* SUMMARY */}
      <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
        <div>
          <Header name={product.name} />
          <p className="mt-1 text-xs text-gray-400 break-all">
            {product.productId}
          </p>
          {product.rating != null && (
            <div className="mt-2">
              <Rating rating={product.rating} />
            </div>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setModal("sale")}
            disabled={product.stockQuantity === 0}
            title={product.stockQuantity === 0 ? "Out of stock" : undefined}
            className={`${actionButton} bg-blue-500 hover:bg-blue-700 disabled:opacity-50`}
          >
            <ShoppingCart className="w-4 h-4" /> Record sale
          </button>
          <button
            type="button"
            onClick={() => setModal("purchase")}
            className={`${actionButton} bg-green-600 hover:bg-green-800`}
          >
            <PackagePlus className="w-4 h-4" /> Record purchase
          </button>
          <button
            type="button"
            onClick={() => setModal("adjustment")}
            className={`${actionButton} bg-gray-500 hover:bg-gray-700`}
          >
            <Minus className="w-4 h-4" /> Adjust stock
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { label: "In stock", value: product.stockQuantity.toLocaleString() },
          { label: "Price", value: currency.format(product.price) },
          {
            label: "Stock value",
            value: currency.format(product.price * product.stockQuantity),
          },
        ].map((stat) => (
          <div key={stat.label} className="bg-white shadow rounded-lg p-4">
            <p className="text-sm text-gray-500">{stat.label}</p>
            <p className="mt-1 text-2xl font-semibold text-gray-800">
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      {/* HISTORY */}
      <div>
        <h2 className="text-lg font-semibold text-gray-700 mb-3">
          Stock history
        </h2>
        {movements.isError ? (
          <p className="text-red-500">Failed to load stock history.</p>
        ) : (
          <DataGrid
            rows={movements.data?.items ?? []}
            columns={columns}
            getRowId={(row) => row.movementId}
            rowCount={movements.data?.total ?? 0}
            loading={movements.isFetching}
            paginationMode="server"
            paginationModel={paginationModel}
            onPaginationModelChange={setPaginationModel}
            pageSizeOptions={[10, 25, 50]}
            disableColumnSorting
            disableColumnFilter
            disableRowSelectionOnClick
            autoHeight
            localeText={{
              noRowsLabel:
                "No stock movements yet. Record a sale or purchase to start the history.",
            }}
            className="bg-white shadow rounded-lg border border-gray-200 !text-gray-700"
          />
        )}
      </div>

      {modal && (
        <StockMovementModal
          key={modal}
          mode={modal}
          product={product}
          onClose={() => setModal(null)}
        />
      )}
    </div>
  );
};

export default ProductDetail;
