"use client";

import { useState } from "react";
import Link from "next/link";
import {
  NewProduct,
  useCreateProductMutation,
  useGetProductsQuery,
} from "@/state/api";
import {
  ChevronLeft,
  ChevronRight,
  PlusCircleIcon,
  Search,
} from "lucide-react";
import Header from "@/app/(components)/Header";
import Rating from "@/app/(components)/Rating";
import CreateProductModal from "./CreateProductModal";

const PAGE_SIZE = 12;

const Products = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [page, setPage] = useState(1);

  const { data, isLoading, isFetching, isError } = useGetProductsQuery({
    search: searchTerm,
    page,
    pageSize: PAGE_SIZE,
  });
  const products = data?.items;

  const [createProduct] = useCreateProductMutation();
  // unwrap() rethrows API errors so the modal can show them.
  const handleCreateProduct = async (productData: NewProduct) => {
    await createProduct(productData).unwrap();
  };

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
              <div className="flex flex-col items-center">
                img
                <h3 className="text-lg text-gray-900 font-semibold">
                  {product.name}
                </h3>
                <p className="text-gray-800">${product.price.toFixed(2)}</p>
                <div className="text-sm text-gray-600 mt-1">
                  Stock: {product.stockQuantity}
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
            No products match &ldquo;{searchTerm}&rdquo;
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
      <CreateProductModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onCreate={handleCreateProduct}
      />
    </div>
  );
};

export default Products;
