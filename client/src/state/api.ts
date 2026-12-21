import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import type {
  CreateProductRequest,
  DashboardMetrics,
  DashboardRange,
  Expense,
  Paginated,
  PaginationQueryInput,
  Product,
  ProductQueryInput,
  RecordPurchaseInput,
  RecordSaleInput,
  StockAdjustmentInput,
  StockMovement,
  Supplier,
  UpdateProductInput,
} from "@inventory/shared";

export type { Product } from "@inventory/shared";

export type NewProduct = CreateProductRequest;

export interface User {
  userId: string;
  name: string;
  email: string;
}

export interface StockChangeResult {
  product: Product;
  movement: StockMovement;
}

// A stock change affects the product, its history, product lists and the
// dashboard (popular products are ranked by stock), so refresh all of them.
const stockChangeTags = (
  result: StockChangeResult | undefined,
  _error: unknown,
  arg: { productId: string }
) => [
  { type: "Product" as const, id: arg.productId },
  { type: "Movements" as const, id: arg.productId },
  "Products" as const,
  "DashboardMetrics" as const,
];

// Editing, archiving or restoring a product changes lists, categories, the
// low-stock alerts and the dashboard's inventory figures.
const productChangeTags = (productId: string) => [
  { type: "Product" as const, id: productId },
  "Products" as const,
  "Categories" as const,
  "DashboardMetrics" as const,
];

export const api = createApi({
  baseQuery: fetchBaseQuery({ baseUrl: process.env.NEXT_PUBLIC_API_BASE_URL }),
  reducerPath: "api",
  tagTypes: [
    "DashboardMetrics",
    "Products",
    "Product",
    "Movements",
    "Categories",
    "Suppliers",
    "Users",
    "Expenses",
  ],
  endpoints: (build) => ({
    getDashboardMetrics: build.query<DashboardMetrics, DashboardRange>({
      query: (range) => ({ url: "/dashboard", params: { range } }),
      providesTags: ["DashboardMetrics"],
    }),
    getProducts: build.query<Paginated<Product>, ProductQueryInput | void>({
      query: (params) => ({
        url: "/products",
        // Drop empty values so the server applies its defaults.
        params: Object.fromEntries(
          Object.entries(params ?? {}).filter(
            ([, value]) => value !== undefined && value !== ""
          )
        ),
      }),
      providesTags: ["Products"],
    }),
    createProduct: build.mutation<Product, NewProduct>({
      query: (newProduct) => ({
        url: "/products",
        method: "POST",
        body: newProduct,
      }),
      invalidatesTags: ["Products", "Categories", "DashboardMetrics"],
    }),
    updateProduct: build.mutation<
      Product,
      { productId: string; changes: UpdateProductInput }
    >({
      query: ({ productId, changes }) => ({
        url: `/products/${encodeURIComponent(productId)}`,
        method: "PATCH",
        body: changes,
      }),
      invalidatesTags: (_result, _error, { productId }) =>
        productChangeTags(productId),
    }),
    archiveProduct: build.mutation<Product, string>({
      query: (productId) => ({
        url: `/products/${encodeURIComponent(productId)}`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, _error, productId) =>
        productChangeTags(productId),
    }),
    restoreProduct: build.mutation<Product, string>({
      query: (productId) => ({
        url: `/products/${encodeURIComponent(productId)}/restore`,
        method: "POST",
      }),
      invalidatesTags: (_result, _error, productId) =>
        productChangeTags(productId),
    }),
    getCategories: build.query<string[], void>({
      query: () => "/products/categories",
      providesTags: ["Categories"],
    }),
    getSuppliers: build.query<Supplier[], void>({
      query: () => "/suppliers",
      providesTags: ["Suppliers"],
    }),
    getProduct: build.query<Product, string>({
      query: (productId) => `/products/${encodeURIComponent(productId)}`,
      providesTags: (_result, _error, productId) => [
        { type: "Product", id: productId },
      ],
    }),
    getProductMovements: build.query<
      Paginated<StockMovement>,
      { productId: string } & PaginationQueryInput
    >({
      query: ({ productId, ...params }) => ({
        url: `/products/${encodeURIComponent(productId)}/movements`,
        params,
      }),
      providesTags: (_result, _error, { productId }) => [
        { type: "Movements", id: productId },
      ],
    }),
    recordSale: build.mutation<StockChangeResult, RecordSaleInput>({
      query: (body) => ({ url: "/sales", method: "POST", body }),
      invalidatesTags: stockChangeTags,
    }),
    recordPurchase: build.mutation<StockChangeResult, RecordPurchaseInput>({
      query: (body) => ({ url: "/purchases", method: "POST", body }),
      invalidatesTags: stockChangeTags,
    }),
    adjustStock: build.mutation<StockChangeResult, StockAdjustmentInput>({
      query: (body) => ({ url: "/stock-adjustments", method: "POST", body }),
      invalidatesTags: stockChangeTags,
    }),
    getUsers: build.query<User[], void>({
      query: () => "/users",
      providesTags: ["Users"],
    }),
    getExpenses: build.query<Expense[], void>({
      query: () => "/expenses",
      providesTags: ["Expenses"],
    }),
  }),
});

export const {
  useGetDashboardMetricsQuery,
  useGetProductsQuery,
  useCreateProductMutation,
  useUpdateProductMutation,
  useArchiveProductMutation,
  useRestoreProductMutation,
  useGetCategoriesQuery,
  useGetSuppliersQuery,
  useGetProductQuery,
  useGetProductMovementsQuery,
  useRecordSaleMutation,
  useRecordPurchaseMutation,
  useAdjustStockMutation,
  useGetUsersQuery,
  useGetExpensesQuery,
} = api;
