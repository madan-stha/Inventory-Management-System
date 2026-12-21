"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useGetCategoriesQuery, useGetProductsQuery } from "@/state/api";
import {
  ChevronLeft,
  ChevronRight,
  PlusCircleIcon,
  Search,
} from "lucide-react";
import Header from "@/app/(components)/Header";
import ProductImage from "@/app/(components)/ProductImage";
import Rating from "@/app/(components)/Rating";
import StockBadge from "@/app/(components)/StockBadge";
import ProductFormModal from "./ProductFormModal";

const PAGE_SIZE = 12;

const Products = ({ initialSearch }: { initialSearch: string }) => {
  const [searchTerm, setSearchTerm] = useState(initialSearch);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [category, setCategory] = useState("");
  const [lowStockOnly, setLowStockOnly] = useState(false);

  const { data: categories = [] } = useGetCategoriesQuery();
  const { data, isLoading, isFetching, isError } = useGetProductsQuery({
    search: searchTerm,
    category,
    lowStock: lowStockOnly ? "true" : undefined,
    page,
    pageSize: PAGE_SIZE,
  });
  const products = data?.items;
  const filtered = Boolean(searchTerm || category || lowStockOnly);

  if (isLoading) {
    return <div className="py-4">Loading...</div>;
  }

  if (isError || !data || !products) {
    return (
      <div className="text-center text-red-500 py-4">
        Failed to fetch products
      </div>
    );
  }
  return (
    <div className="mx-auto pb-5 w-full">
      {/* SEARCH BAR */}
      <div className="mb-6">
        <div className="flex items-center bottom-2 border-gray-200 rounded">
          <Search className="w-5 h-5 text-gray-500 m-2" />
          <input
            className="w-full py-2 px-4 rounded bg-white"
            placeholder="Search products ..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setPage(1);
            }}
          />
        </div>
      </div>

      {/* FILTERS */}
      <div className="flex flex-wrap items-center gap-4 mb-6 text-sm text-gray-700">
        <label className="flex items-center gap-2">
          Category
          <select
            className="border border-gray-300 bg-white p-2 rounded"
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All categories</option>
            {categories.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={lowStockOnly}
            onChange={(e) => {
              setLowStockOnly(e.target.checked);
              setPage(1);
            }}
          />
          Low stock only
        </label>
      </div>

      {/* HEADER BAR */}
      <div className="flex justify-between items-center mb-6">
        <Header name="Products" />
        <button
          className="flex items-center bg-blue-500 hover:bg-blue-700 text-gray-200 font-bold py-2 px-2 rounded"
          onClick={() => setIsModalOpen(true)}
        >
          <PlusCircleIcon className="w-5 h-5 mr-2 !text-gray-200" /> Create
          Product
        </button>
      </div>

      {/* BODY PRODUCTS LIST */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-10 justify-between">
        {isLoading ? (
          <div className="">Loading</div>
        ) : (
          products?.map((product) => (
            <Link
              href={`/products/${encodeURIComponent(product.productId)}`}
              className="block border shadow rounded-md p-4 max-w-full w-full mx-auto hover:shadow-md hover:border-blue-300 transition-shadow"
              key={product.productId}
            >
              <div className="flex flex-col items-center text-center">
                <ProductImage
                  src={product.imageUrl}
                  alt={product.name}
                  className="w-24 h-24 mb-3"
                />
                <h3 className="text-lg text-gray-900 font-semibold">
                  {product.name}
                </h3>
                <p className="text-xs text-gray-500">
                  {product.sku}
                  {product.category && ` · ${product.category}`}
                </p>
                <p className="text-gray-800 mt-1">
                  ${product.price.toFixed(2)}
                </p>
                <div className="flex items-center gap-2 text-sm text-gray-600 mt-1">
                  Stock: {product.stockQuantity}
                  <StockBadge {...product} />
                </div>
                {product.rating != null && (
                  <div className="flex items-center mt-2">
                    <Rating rating={product.rating} />
                  </div>
                )}
              </div>
            </Link>
          ))
        )}
        {products.length === 0 && (
          <div className="col-span-full text-center text-gray-500 py-10">
            {filtered
              ? "No products match these filters."
              : "No products yet. Create one to get started."}
          </div>
        )}
      </div>

      {/* PAGINATION */}
      {data.total > 0 && (
        <div className="flex items-center justify-between mt-8 text-sm text-gray-600">
          <span>
            Showing {(data.page - 1) * data.pageSize + 1}–
            {Math.min(data.page * data.pageSize, data.total)} of {data.total}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPage((p) => p - 1)}
              disabled={data.page <= 1 || isFetching}
              className="flex items-center px-3 py-1 rounded border bg-white hover:bg-gray-100 disabled:opacity-40"
              aria-label="Previous page"
            >
              <ChevronLeft className="w-4 h-4" /> Prev
            </button>
            <span>
              Page {data.page} of {data.totalPages}
            </span>
            <button
              type="button"
              onClick={() => setPage((p) => p + 1)}
              disabled={data.page >= data.totalPages || isFetching}
              className="flex items-center px-3 py-1 rounded border bg-white hover:bg-gray-100 disabled:opacity-40"
              aria-label="Next page"
            >
              Next <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* MODAL */}
      {isModalOpen && (
        <ProductFormModal onClose={() => setIsModalOpen(false)} />
      )}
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
