import { useGetProductsQuery } from "@/state/api";

/**
 * Products at or below their reorder level, emptiest first. Everything that
 * shows low stock shares this one cached query; it carries the "Products" tag,
 * so sales, purchases and edits refresh it.
 */
export const useLowStockProducts = () => {
  const { data, isLoading, isError, refetch } = useGetProductsQuery({
    lowStock: "true",
    sortBy: "stockQuantity",
    sortOrder: "asc",
    pageSize: 8,
  });
  return {
    products: data?.items ?? [],
    count: data?.total ?? 0,
    isLoading,
    isError,
    refetch,
  };
};
