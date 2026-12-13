import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import type {
  CreateProductInput,
  Paginated,
  PaginationQueryInput,
  ProductQueryInput,
  RecordPurchaseInput,
  RecordSaleInput,
  StockAdjustmentInput,
  StockMovement,
} from "@inventory/shared";

export interface Product {
  productId: string;
  name: string;
  price: number;
  rating?: number;
  stockQuantity: number;
}

export type NewProduct = CreateProductInput;

export interface SalesSummary {
  salesSummaryId: string;
  totalValue: number;
  changePercentage?: number;
  date: string;
}

export interface PurchaseSummary {
  purchaseSummaryId: string;
  totalPurchased: number;
  changePercentage?: number;
  date: string;
}

export interface ExpenseSummary {
  expenseSummaryId: string;
  totalExpenses: number;
  date: string;
}

export interface ExpenseByCategorySummary {
  expenseByCategoryId: string;
  category: string;
  amount: number;
  date: string;
}

export interface DashboardMetrics {
  popularProducts: Product[];
  salesSummary: SalesSummary[];
  purchaseSummary: PurchaseSummary[];
  expenseSummary: ExpenseSummary[];
  expenseByCategorySummary: ExpenseByCategorySummary[];
}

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

export const api = createApi({
  baseQuery: fetchBaseQuery({ baseUrl: process.env.NEXT_PUBLIC_API_BASE_URL }),
  reducerPath: "api",
  tagTypes: [
    "DashboardMetrics",
    "Products",
    "Product",
    "Movements",
    "Users",
    "Expenses",
  ],
  endpoints: (build) => ({
    getDashboardMetrics: build.query<DashboardMetrics, void>({
      query: () => "/dashboard",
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
      invalidatesTags: ["Products"],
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
    getExpenseByCategory: build.query<ExpenseByCategorySummary[], void>({
      query: () => "/expenses",
      providesTags: ["Expenses"],
    }),
  }),
});

export const {
  useGetDashboardMetricsQuery,
  useGetProductsQuery,
  useCreateProductMutation,
  useGetProductQuery,
  useGetProductMovementsQuery,
  useRecordSaleMutation,
  useRecordPurchaseMutation,
  useAdjustStockMutation,
  useGetUsersQuery,
  useGetExpenseByCategoryQuery,
} = api;
