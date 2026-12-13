import Link from "next/link";
import type { DashboardRange } from "@inventory/shared";
import { useGetDashboardMetricsQuery } from "@/state/api";
import { ShoppingBag } from "lucide-react";
import Rating from "../(components)/Rating/index";
import { formatCurrency } from "./format";

const CardPopularProducts = ({ range }: { range: DashboardRange }) => {
  const { data, isLoading, isError } = useGetDashboardMetricsQuery(range);
  return (
    <div className="row-span-3 xl:row-span-6 bg-white shadow-md rounded-2xl pb-16">
      {isError ? (
        <div className="m-5">Failed to fetch data</div>
      ) : isLoading || !data ? (
        <div className="m-5">Loading...</div>
      ) : (
        <>
          <h3 className="text-lg font-semibold px-7 pt-5 pb-2">
            Popular Products
          </h3>
          <hr />
          <div className="overflow-auto h-full">
            {data.popularProducts.length === 0 && (
              <p className="px-7 py-5 text-sm text-gray-500">
                No sales in this period.
              </p>
            )}
            {data.popularProducts.map((product) => (
              <Link
                href={`/products/${encodeURIComponent(product.productId)}`}
                className="flex items-center justify-between gap-3 px-5 py-7 border-b hover:bg-gray-50"
                key={product.productId}
              >
                <div className="flex items-center gap-3">
                  <div className="">img</div>
                  <div className="flex flex-col justify-between gap-1">
                    <div className="font-bold text-gray-700">
                      {product.name}
                    </div>
                    <div className="flex text-sm items-center">
                      <span className="font-bold text-blue-500 text-xs">
                        {formatCurrency(product.price)}
                      </span>
                      <span className="mx-2">|</span>
                      <Rating rating={product.rating || 0} />
                    </div>
                  </div>
                </div>
                <div className="text-xs flex items-center whitespace-nowrap">
                  <span className="p-2 rounded-full bg-blue-100 text-blue-600 mr-2">
                    <ShoppingBag className="w-4 h-4" aria-hidden />
                  </span>
                  {product.unitsSold.toLocaleString()} sold
                </div>
              </Link>
            ))}
          </div>
        </>
      )}
    </div>
  );
};

export default CardPopularProducts;
