"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import type { ProductStatus } from "@inventory/shared";
import { FileUp, LayoutGrid, List, Plus, Search, Sprout } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/redux";
import Button, { buttonClass } from "@/app/(components)/Button";
import ErrorState from "@/app/(components)/ErrorState";
import { ExportButton } from "@/app/(components)/ExportDialog";
import { inputClass } from "@/app/(components)/Field";
import Header from "@/app/(components)/Header";
import Pagination from "@/app/(components)/Pagination";
import Skeleton from "@/app/(components)/Skeleton";
import { useHasRole } from "@/lib/useCurrentUser";
import { setProductView, type ProductView } from "@/state";
import {
  useGetCategoriesQuery,
  useGetProductsQuery,
  useGetSuppliersQuery,
} from "@/state/api";
import { ProductCard, ProductRow } from "./ProductCard";
import ProductFormModal from "./ProductFormModal";

const PAGE_SIZE = 12;
const gridClass =
  "grid gap-4 grid-cols-1 min-[480px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4";

const views: { value: ProductView; label: string; icon: typeof List }[] = [
  { value: "grid", label: "Show as cards", icon: LayoutGrid },
  { value: "list", label: "Show as a list", icon: List },
];

type Filters = {
  search: string;
  category: string;
  supplierId: string;
  status: ProductStatus;
  lowStockOnly: boolean;
};
const noFilters: Filters = {
  search: "",
  category: "",
  supplierId: "",
  status: "active",
  lowStockOnly: false,
};

const Products = ({ initialSearch }: { initialSearch: string }) => {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const canManage = useHasRole("MANAGER");
  const view = useAppSelector((state) => state.global.productView);
  const [isCreating, setIsCreating] = useState(false);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<Filters>({
    ...noFilters,
    search: initialSearch,
  });
  const updateFilters = (changes: Partial<Filters>) => {
    setFilters((current) => ({ ...current, ...changes }));
    setPage(1);
  };

  const clearFilters = () => {
    updateFilters(noFilters);
    // Otherwise a reload would bring the search back.
    if (initialSearch) router.replace("/products");
  };

  const { data: categories = [] } = useGetCategoriesQuery();
  const { data: suppliers = [] } = useGetSuppliersQuery();
  const { lowStockOnly, ...query } = filters;
  // While new results load, `data` is still the previous ones.
  const { data, currentData, isFetching, isError, refetch } =
    useGetProductsQuery({
      ...query,
      lowStock: lowStockOnly ? "true" : undefined,
      page,
      pageSize: PAGE_SIZE,
    });
  // Not while the same list is refreshed in the background.
  const isChanging = isFetching && !currentData;
  const isFiltered = (Object.keys(noFilters) as (keyof Filters)[]).some(
    (key) => filters[key] !== noFilters[key]
  );

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Header name="Products" />
          <p className="mt-1 min-h-5 text-muted">
            {data &&
              `${data.total.toLocaleString()} ${
                data.total === 1 ? "product" : "products"
              }${isFiltered ? " match" : ""}`}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <ExportButton />
          {canManage && (
            <>
              <Link href="/products/import" className={buttonClass()}>
                <FileUp className="h-4 w-4" aria-hidden />
                Import
              </Link>
              <Button variant="primary" onClick={() => setIsCreating(true)}>
                <Plus className="h-4 w-4" aria-hidden />
                New product
              </Button>
            </>
          )}
        </div>
      </div>

      {/* FILTERS */}
      <div className="flex flex-col gap-3">
        <div className="grid grid-cols-2 items-center gap-2.5 md:flex md:flex-wrap">
          <div className="relative col-span-2 md:w-64">
            <Search
              className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-faint"
              aria-hidden
            />
            <input
              type="search"
              aria-label="Filter by name or SKU"
              placeholder="Filter by name or SKU"
              value={filters.search}
              onChange={(e) => updateFilters({ search: e.target.value })}
              className={`${inputClass()} !pl-9`}
            />
          </div>
          <select
            aria-label="Supplier"
            value={filters.supplierId}
            onChange={(e) => updateFilters({ supplierId: e.target.value })}
            className={`${inputClass()} md:!w-48`}
          >
            <option value="">All suppliers</option>
            {suppliers.map((supplier) => (
              <option key={supplier.supplierId} value={supplier.supplierId}>
                {supplier.name}
              </option>
            ))}
          </select>
          <select
            aria-label="Status"
            value={filters.status}
            onChange={(e) =>
              updateFilters({ status: e.target.value as ProductStatus })
            }
            className={`${inputClass()} md:!w-36`}
          >
            <option value="active">Active</option>
            <option value="archived">Archived</option>
            <option value="all">All products</option>
          </select>
          <label className="flex h-10 cursor-pointer items-center gap-2 font-medium">
            <input
              type="checkbox"
              role="switch"
              checked={lowStockOnly}
              onChange={(e) =>
                updateFilters({ lowStockOnly: e.target.checked })
              }
              className="peer sr-only"
            />
            <span
              className="relative h-5 w-9 rounded-full bg-faint transition-colors after:absolute after:left-0.5 after:top-0.5 after:h-4 after:w-4 after:rounded-full after:bg-surface after:transition-transform after:content-[''] peer-checked:bg-brand peer-checked:after:translate-x-4 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand"
              aria-hidden
            />
            Low stock only
          </label>
          <div
            role="group"
            aria-label="Layout"
            className="flex gap-0.5 justify-self-end rounded-control bg-sunken p-1 md:ml-auto"
          >
            {views.map(({ value, label, icon: Icon }) => (
              <button
                key={value}
                type="button"
                aria-label={label}
                title={label}
                aria-pressed={view === value}
                onClick={() => dispatch(setProductView(value))}
                className={`flex h-8 w-10 items-center justify-center rounded-md ${
                  view === value
                    ? "bg-surface text-ink shadow-sm"
                    : "text-muted hover:text-ink"
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden />
              </button>
            ))}
          </div>
        </div>
        <div
          role="group"
          aria-label="Category"
          className="-mx-4 flex gap-2 overflow-x-auto px-4 py-0.5 md:mx-0 md:flex-wrap md:px-0"
        >
          {["", ...categories].map((category) => (
            <button
              key={category}
              type="button"
              aria-pressed={filters.category === category}
              onClick={() => updateFilters({ category })}
              className={`h-9 shrink-0 rounded-full border px-3.5 text-[13px] font-medium ${
                filters.category === category
                  ? "border-ink bg-ink text-canvas"
                  : "border-line bg-surface text-muted hover:text-ink"
              }`}
            >
              {category || "All"}
            </button>
          ))}
        </div>
      </div>

      {/* RESULTS */}
      {isError ? (
        <ErrorState title="Couldn't load products." onRetry={refetch} />
      ) : !data ? (
        <div className={gridClass}>
          {Array.from({ length: 8 }, (_, i) => (
            <Skeleton key={i} className="h-72" />
          ))}
        </div>
      ) : data.total === 0 ? (
        <div className="flex flex-col items-center rounded-card border border-line bg-surface px-6 py-14 text-center">
          <Sprout className="h-12 w-12 text-brand" aria-hidden />
          <p className="mt-3 font-display text-xl font-semibold">
            {isFiltered ? "No products match" : "No products yet"}
          </p>
          <p className="mb-5 mt-1 text-muted">
            {isFiltered
              ? "Try another name or SKU, or clear the filters."
              : canManage
                ? "Add the first one to start tracking its stock."
                : "A manager can add the first one."}
          </p>
          {(isFiltered || canManage) && (
            <Button
              onClick={() =>
                isFiltered ? clearFilters() : setIsCreating(true)
              }
            >
              {isFiltered ? "Clear filters" : "New product"}
            </Button>
          )}
        </div>
      ) : (
        <div
          aria-busy={isChanging}
          className={`transition-opacity ${isChanging ? "opacity-60" : ""}`}
        >
          {view === "grid" ? (
            <div className={gridClass}>
              {data.items.map((product) => (
                <ProductCard key={product.productId} product={product} />
              ))}
            </div>
          ) : (
            <ul className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
              {data.items.map((product) => (
                <li key={product.productId}>
                  <ProductRow product={product} />
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {data && !isError && data.total > 0 && (
        <Pagination {...data} disabled={isChanging} onChange={setPage} />
      )}

      {isCreating && <ProductFormModal onClose={() => setIsCreating(false)} />}
    </div>
  );
};

// The header search links here with ?search=; a new term starts the list afresh.
const ProductsFromUrl = () => {
  const search = useSearchParams().get("search") ?? "";
  return <Products key={search} initialSearch={search} />;
};

const ProductsPage = () => (
  <Suspense>
    <ProductsFromUrl />
  </Suspense>
);

export default ProductsPage;
