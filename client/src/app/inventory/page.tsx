"use client";

import { useState } from "react";
import Link from "next/link";
import {
  DataGrid,
  GridColDef,
  GridPaginationModel,
  GridSortModel,
} from "@mui/x-data-grid";
import {
  productSortFields,
  type ProductSortField,
  type ProductStatus,
} from "@inventory/shared";
import { Product, useGetProductsQuery } from "@/state/api";
import Header from "@/app/(components)/Header";
import StockBadge from "@/app/(components)/StockBadge";

const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

const columns: GridColDef<Product>[] = [
  { field: "sku", headerName: "SKU", width: 120 },
  {
    field: "name",
    headerName: "Product Name",
    flex: 1,
    minWidth: 200,
    renderCell: ({ row }) => (
      <Link
        href={`/products/${encodeURIComponent(row.productId)}`}
        className="text-blue-600 hover:underline"
      >
        {row.name}
      </Link>
    ),
  },
  {
    field: "category",
    headerName: "Category",
    width: 150,
    sortable: false,
    valueFormatter: (value: string | null) => value ?? "",
  },
  {
    field: "supplier",
    headerName: "Supplier",
    width: 190,
    sortable: false,
    valueGetter: (_value, row) => row.supplier?.name ?? "",
  },
  {
    field: "price",
    headerName: "Price",
    width: 140,
    type: "number",
    valueFormatter: (value: number) => currency.format(value),
  },
  {
    field: "rating",
    headerName: "Rating",
    width: 120,
    type: "number",
    valueFormatter: (value: number | null) => value ?? "N/A",
  },
  {
    field: "stockQuantity",
    headerName: "Stock",
    width: 100,
    type: "number",
  },
  {
    field: "reorderLevel",
    headerName: "Reorder at",
    width: 110,
    type: "number",
    sortable: false,
  },
  {
    field: "status",
    headerName: "Status",
    width: 130,
    sortable: false,
    renderCell: ({ row }) =>
      row.deletedAt ? (
        <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-gray-200 text-gray-700">
          Archived
        </span>
      ) : (
        <StockBadge {...row} />
      ),
  },
];

const isSortField = (field: string): field is ProductSortField =>
  (productSortFields as readonly string[]).includes(field);

const Inventory = () => {
  const [paginationModel, setPaginationModel] = useState<GridPaginationModel>({
    page: 0,
    pageSize: 25,
  });
  const [sortModel, setSortModel] = useState<GridSortModel>([
    { field: "name", sort: "asc" },
  ]);

  const [status, setStatus] = useState<ProductStatus>("active");
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const resetPage = () =>
    setPaginationModel((model) => ({ ...model, page: 0 }));

  const sort = sortModel[0];
  // Paging, sorting and counting all happen on the server.
  const { data, isError, isLoading, isFetching } = useGetProductsQuery({
    page: paginationModel.page + 1, // DataGrid pages are 0-based, the API's are 1-based
    pageSize: paginationModel.pageSize,
    sortBy: sort && isSortField(sort.field) ? sort.field : undefined,
    sortOrder: sort?.sort ?? undefined,
    status,
    lowStock: lowStockOnly ? "true" : undefined,
  });

  if (isLoading) {
    return <div className="py-4">Loading...</div>;
  }

  if (isError || !data) {
    return (
      <div className="text-center text-red-500 py-4">
        Failed to fetch products
      </div>
    );
  }

  return (
    <div className="flex flex-col">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Header name="Inventory" />
        <div className="flex flex-wrap items-center gap-4 text-sm text-gray-700">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={lowStockOnly}
              onChange={(e) => {
                setLowStockOnly(e.target.checked);
                resetPage();
              }}
            />
            Low stock only
          </label>
          <label className="flex items-center gap-2">
            Show
            <select
              className="border border-gray-300 bg-white p-2 rounded"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value as ProductStatus);
                resetPage();
              }}
            >
              <option value="active">Active products</option>
              <option value="archived">Archived products</option>
              <option value="all">All products</option>
            </select>
          </label>
        </div>
      </div>
      <DataGrid
        rows={data.items}
        columns={columns}
        getRowId={(row) => row.productId}
        rowCount={data.total}
        loading={isFetching}
        paginationMode="server"
        sortingMode="server"
        paginationModel={paginationModel}
        onPaginationModelChange={setPaginationModel}
        sortModel={sortModel}
        onSortModelChange={setSortModel}
        pageSizeOptions={[10, 25, 50, 100]}
        disableColumnFilter
        checkboxSelection
        className="bg-white shadow rounded-lg border border-gray-200 mt-5 !text-gray-700"
      />
    </div>
  );
};

export default Inventory;
