"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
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
import { ExportButton } from "@/app/(components)/ExportDialog";
import ErrorState from "@/app/(components)/ErrorState";
import LiveNumber from "@/app/(components)/LiveNumber";
import ProductImage from "@/app/(components)/ProductImage";
import StockBadge, { isLowStock } from "@/app/(components)/StockBadge";
import StockMeter from "@/app/(components)/StockMeter";
import { inputClass } from "@/app/(components)/Field";
import { formatCurrency } from "@/lib/currency";
import { useLowStockProducts } from "@/lib/useLowStockProducts";

const StatusPill = ({ product }: { product: Product }) => {
  if (product.deletedAt) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-sunken px-2 py-0.5 text-xs font-semibold text-muted">
        <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden />
        Archived
      </span>
    );
  }
  if (isLowStock(product)) return <StockBadge {...product} />;
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-2 py-0.5 text-xs font-semibold text-brand">
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden />
      In stock
    </span>
  );
};

const columns: GridColDef<Product>[] = [
  {
    field: "sku",
    headerName: "SKU",
    width: 110,
    renderCell: ({ value }) => (
      <span className="font-mono text-xs text-muted">{value}</span>
    ),
  },
  {
    field: "name",
    headerName: "Product",
    flex: 1,
    minWidth: 230,
    renderCell: ({ row }) => (
      <Link
        href={`/products/${encodeURIComponent(row.productId)}`}
        className="flex h-full items-center gap-2.5 font-semibold text-ink hover:text-brand"
      >
        <ProductImage src={row.imageUrl} alt="" className="h-8 w-8" />
        <span className="truncate">{row.name}</span>
      </Link>
    ),
  },
  {
    field: "category",
    headerName: "Category",
    width: 140,
    sortable: false,
    valueFormatter: (value: string | null) => value ?? "",
  },
  {
    field: "supplier",
    headerName: "Supplier",
    width: 180,
    sortable: false,
    valueGetter: (_value, row) => row.supplier?.name ?? "",
    renderCell: ({ value }) => <span className="text-muted">{value}</span>,
  },
  {
    field: "price",
    headerName: "Price",
    width: 110,
    type: "number",
    valueFormatter: (value: number) => formatCurrency(value),
  },
  {
    field: "stockQuantity",
    headerName: "Stock",
    width: 130,
    renderCell: ({ row }) => (
      <span className="flex h-full items-center gap-2.5">
        <span className="w-8 font-semibold tabular-nums">
          <LiveNumber value={row.stockQuantity} />
        </span>
        <StockMeter {...row} className="w-14" />
      </span>
    ),
  },
  {
    field: "reorderLevel",
    headerName: "Reorder at",
    width: 100,
    type: "number",
    sortable: false,
  },
  {
    field: "status",
    headerName: "Status",
    width: 130,
    sortable: false,
    renderCell: ({ row }) => <StatusPill product={row} />,
  },
];

const isSortField = (field: string): field is ProductSortField =>
  (productSortFields as readonly string[]).includes(field);

type View = "all" | "low" | "archived";

const views: { value: View; label: string }[] = [
  { value: "all", label: "All" },
  { value: "low", label: "Low stock" },
  { value: "archived", label: "Archived" },
];

const Inventory = () => {
  const [paginationModel, setPaginationModel] = useState<GridPaginationModel>({
    page: 0,
    pageSize: 25,
  });
  const [sortModel, setSortModel] = useState<GridSortModel>([
    { field: "name", sort: "asc" },
  ]);
  const [view, setView] = useState<View>("all");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");

  const resetPage = () =>
    setPaginationModel((model) => ({ ...model, page: 0 }));

  // Wait for a pause in typing before asking the server.
  useEffect(() => {
    const timer = setTimeout(() => {
      const next = searchInput.trim();
      if (next !== search) {
        setSearch(next);
        resetPage();
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput, search]);

  const status: ProductStatus = view === "archived" ? "archived" : "active";
  const sort = sortModel[0];
  // Paging, sorting and counting all happen on the server.
  const { data, currentData, isError, isFetching, refetch } =
    useGetProductsQuery({
      page: paginationModel.page + 1, // DataGrid pages are 0-based, the API's are 1-based
      pageSize: paginationModel.pageSize,
      sortBy: sort && isSortField(sort.field) ? sort.field : undefined,
      sortOrder: sort?.sort ?? undefined,
      status,
      lowStock: view === "low" ? "true" : undefined,
      search: search || undefined,
    });

  // The same cached query as the bell and the sidebar badge.
  const { count: lowStockCount, isLoading: lowStockLoading } =
    useLowStockProducts();

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-end justify-between gap-3">
        <div>
          <Header name="Inventory" />
          <p className="mt-1 min-h-5 text-muted">
            {data &&
              `${data.total.toLocaleString()} ${
                view === "archived" ? "archived " : ""
              }${data.total === 1 ? "product" : "products"}${
                search || view === "low" ? " match" : ""
              }`}
          </p>
        </div>
        <ExportButton />
      </div>

      {isError ? (
        <ErrorState title="Couldn't load the inventory." onRetry={refetch} />
      ) : (
        <div className="overflow-hidden rounded-card border border-line bg-surface">
          <div className="flex flex-wrap items-center gap-2 border-b border-line p-3">
            <label className="relative w-full sm:w-72">
              <span className="sr-only">Search by name or SKU</span>
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint"
                aria-hidden
              />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search by name or SKU"
                className={`${inputClass()} pl-9`}
              />
            </label>
            <div
              role="group"
              aria-label="Show"
              className="flex flex-wrap gap-1.5"
            >
              {views.map((option) => {
                const active = option.value === view;
                return (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setView(option.value);
                      resetPage();
                    }}
                    className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-[13px] font-medium md:h-8 ${
                      active
                        ? "border-ink bg-ink text-canvas"
                        : "border-line bg-surface text-muted hover:text-ink"
                    }`}
                  >
                    {option.label}
                    {option.value === "low" && !lowStockLoading && (
                      <span
                        className={`text-xs ${active ? "opacity-70" : "text-faint"}`}
                      >
                        {lowStockCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
          <DataGrid
            rows={data?.items ?? []}
            columns={columns}
            getRowId={(row) => row.productId}
            rowCount={data?.total ?? 0}
            loading={isFetching && !currentData}
            paginationMode="server"
            sortingMode="server"
            paginationModel={paginationModel}
            onPaginationModelChange={setPaginationModel}
            sortModel={sortModel}
            onSortModelChange={setSortModel}
            pageSizeOptions={[10, 25, 50, 100]}
            disableColumnFilter
            disableRowSelectionOnClick
            autoHeight
            localeText={{
              noRowsLabel:
                view === "archived"
                  ? "No archived products."
                  : "No products match.",
            }}
            sx={{ border: 0, borderRadius: 0 }}
          />
        </div>
      )}
    </div>
  );
};

export default Inventory;
