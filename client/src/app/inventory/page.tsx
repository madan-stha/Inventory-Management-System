"use client";

import { useState } from "react";
import Link from "next/link";
import {
  DataGrid,
  GridColDef,
  GridPaginationModel,
  GridSortModel,
} from "@mui/x-data-grid";
import { productSortFields, type ProductSortField } from "@inventory/shared";
import { Product, useGetProductsQuery } from "@/state/api";
import Header from "@/app/(components)/Header";

const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

const columns: GridColDef<Product>[] = [
  { field: "productId", headerName: "ID", width: 320, sortable: false },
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
    headerName: "Stock Quantity",
    width: 160,
    type: "number",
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

  const sort = sortModel[0];
  // Paging, sorting and counting all happen on the server.
  const { data, isError, isLoading, isFetching } = useGetProductsQuery({
    page: paginationModel.page + 1, // DataGrid pages are 0-based, the API's are 1-based
    pageSize: paginationModel.pageSize,
    sortBy: sort && isSortField(sort.field) ? sort.field : undefined,
    sortOrder: sort?.sort ?? undefined,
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
      <Header name="Inventory" />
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
