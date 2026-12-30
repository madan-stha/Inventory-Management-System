import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { TAB_HEADER } from "@inventory/shared";
import type {
  ChangePasswordInput,
  CreateProductRequest,
  CreateUserInput,
  DashboardMetrics,
  DashboardRange,
  Expense,
  ImportProductsInput,
  ImportResult,
  LoginInput,
  ManagedUser,
  MovementQueryInput,
  Paginated,
  Product,
  ProductQueryInput,
  PurchaseOrder,
  PurchaseOrderQueryInput,
  PurchaseOrderSummary,
  ReceivePurchaseOrderInput,
  RecordPurchaseInput,
  RecordSaleInput,
  SavePurchaseOrderInput,
  SaveSupplierInput,
  SignInOptions,
  StockAdjustmentInput,
  StockMovement,
  Supplier,
  SupplierDetail,
  SupplierSummary,
  UpdateProductInput,
  UpdateUserInput,
  User,
} from "@inventory/shared";

export type { Product } from "@inventory/shared";

export type NewProduct = CreateProductRequest;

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
  "Suppliers" as const,
  "DashboardMetrics" as const,
];

// Editing, archiving or restoring a product changes lists, categories, the
// low-stock alerts and the dashboard's inventory figures.
const productChangeTags = (productId: string) => [
  { type: "Product" as const, id: productId },
  "Products" as const,
  "Categories" as const,
  "Suppliers" as const,
  "PurchaseOrders" as const,
  "DashboardMetrics" as const,
];

const orderUrl = (orderId: string) =>
  `/purchase-orders/${encodeURIComponent(orderId)}`;

/** So this tab isn't told about its own changes (useLiveUpdates). */
export const tabId = Math.random().toString(36).slice(2);

// Requests go to this site, which forwards them to the API (next.config.mjs),
// so the session cookie belongs to this site.
const rawBaseQuery = fetchBaseQuery({
  baseUrl: "/api",
  prepareHeaders: (headers) => headers.set(TAB_HEADER, tabId),
});

/** When the session has ended, go to the sign-in page. */
const baseQuery: typeof rawBaseQuery = async (args, queryApi, extra) => {
  const result = await rawBaseQuery(args, queryApi, extra);
  if (
    result.error?.status === 401 &&
    queryApi.endpoint !== "logIn" &&
    queryApi.endpoint !== "getCurrentUser" &&
    window.location.pathname !== "/login"
  ) {
    const page = window.location.pathname + window.location.search;
    // A full load, so nothing the user saw stays in memory.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign(`/login?next=${encodeURIComponent(page)}`);
  }
  return result;
};

export const api = createApi({
  baseQuery,
  reducerPath: "api",
  tagTypes: [
    "CurrentUser",
    "DashboardMetrics",
    "Products",
    "Product",
    "Movements",
    "Categories",
    "Suppliers",
    "PurchaseOrders",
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
      invalidatesTags: [
        "Products",
        "Categories",
        "Suppliers",
        "DashboardMetrics",
      ],
    }),
    /** With dryRun, only checks the rows. */
    importProducts: build.mutation<ImportResult, ImportProductsInput>({
      query: (body) => ({ url: "/products/import", method: "POST", body }),
      invalidatesTags: (result) =>
        result && result.created > 0
          ? ["Products", "Categories", "Suppliers", "DashboardMetrics"]
          : [],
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
    getSuppliers: build.query<SupplierSummary[], void>({
      query: () => "/suppliers",
      providesTags: ["Suppliers"],
    }),
    getSupplier: build.query<SupplierDetail, string>({
      query: (supplierId) => `/suppliers/${encodeURIComponent(supplierId)}`,
      providesTags: ["Suppliers"],
    }),
    createSupplier: build.mutation<Supplier, SaveSupplierInput>({
      query: (body) => ({ url: "/suppliers", method: "POST", body }),
      invalidatesTags: ["Suppliers"],
    }),
    updateSupplier: build.mutation<
      Supplier,
      { supplierId: string; body: SaveSupplierInput }
    >({
      query: ({ supplierId, body }) => ({
        url: `/suppliers/${encodeURIComponent(supplierId)}`,
        method: "PUT",
        body,
      }),
      // Products and orders show the supplier's name.
      invalidatesTags: ["Suppliers", "Products", "Product", "PurchaseOrders"],
    }),
    getPurchaseOrders: build.query<
      Paginated<PurchaseOrderSummary>,
      PurchaseOrderQueryInput
    >({
      query: (params) => ({ url: "/purchase-orders", params }),
      providesTags: ["PurchaseOrders"],
    }),
    getPurchaseOrder: build.query<PurchaseOrder, string>({
      query: orderUrl,
      providesTags: ["PurchaseOrders"],
    }),
    /** Units on their way, by product id. */
    getOnOrder: build.query<Record<string, number>, void>({
      query: () => "/purchase-orders/on-order",
      providesTags: ["PurchaseOrders"],
    }),
    createPurchaseOrder: build.mutation<PurchaseOrder, SavePurchaseOrderInput>({
      query: (body) => ({ url: "/purchase-orders", method: "POST", body }),
      invalidatesTags: ["PurchaseOrders"],
    }),
    updatePurchaseOrder: build.mutation<
      PurchaseOrder,
      { orderId: string; body: SavePurchaseOrderInput }
    >({
      query: ({ orderId, body }) => ({
        url: orderUrl(orderId),
        method: "PUT",
        body,
      }),
      invalidatesTags: ["PurchaseOrders"],
    }),
    // Placing and cancelling change what's on order, which suppliers show.
    // Refreshed after a refusal too: someone else changed the order first.
    placePurchaseOrder: build.mutation<PurchaseOrder, string>({
      query: (orderId) => ({
        url: `${orderUrl(orderId)}/place`,
        method: "POST",
      }),
      invalidatesTags: ["PurchaseOrders", "Suppliers"],
    }),
    cancelPurchaseOrder: build.mutation<PurchaseOrder, string>({
      query: (orderId) => ({
        url: `${orderUrl(orderId)}/cancel`,
        method: "POST",
      }),
      invalidatesTags: ["PurchaseOrders", "Suppliers"],
    }),
    receivePurchaseOrder: build.mutation<
      PurchaseOrder,
      { orderId: string; body: ReceivePurchaseOrderInput }
    >({
      query: ({ orderId, body }) => ({
        url: `${orderUrl(orderId)}/receive`,
        method: "POST",
        body,
      }),
      invalidatesTags: [
        "PurchaseOrders",
        "Suppliers",
        "Products",
        "Product",
        "Movements",
        "DashboardMetrics",
      ],
    }),
    getProduct: build.query<Product, string>({
      query: (productId) => `/products/${encodeURIComponent(productId)}`,
      providesTags: (_result, _error, productId) => [
        { type: "Product", id: productId },
      ],
    }),
    getProductMovements: build.query<
      Paginated<StockMovement>,
      { productId: string } & MovementQueryInput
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
    /** Null when nobody is signed in. */
    getCurrentUser: build.query<User | null, void>({
      queryFn: async (_arg, _api, _extra, fetchWithBQ) => {
        const { data, error } = await fetchWithBQ("/auth/me");
        if (error?.status === 401) return { data: null };
        return error ? { error } : { data: data as User };
      },
      providesTags: ["CurrentUser"],
    }),
    logIn: build.mutation<User, LoginInput>({
      query: (body) => ({ url: "/auth/login", method: "POST", body }),
      invalidatesTags: (user) => (user ? ["CurrentUser"] : []),
    }),
    getSignInOptions: build.query<SignInOptions, void>({
      query: () => "/auth/options",
    }),
    openDemo: build.mutation<User, void>({
      query: () => ({ url: "/auth/demo", method: "POST" }),
      invalidatesTags: (user) => (user ? ["CurrentUser"] : []),
    }),
    logOut: build.mutation<void, void>({
      query: () => ({ url: "/auth/logout", method: "POST" }),
    }),
    changePassword: build.mutation<void, ChangePasswordInput>({
      query: (body) => ({ url: "/auth/password", method: "POST", body }),
    }),
    getUsers: build.query<ManagedUser[], void>({
      query: () => "/users",
      providesTags: ["Users"],
    }),
    createUser: build.mutation<ManagedUser, CreateUserInput>({
      query: (body) => ({ url: "/users", method: "POST", body }),
      invalidatesTags: ["Users"],
    }),
    updateUser: build.mutation<
      ManagedUser,
      { userId: string; changes: UpdateUserInput }
    >({
      query: ({ userId, changes }) => ({
        url: `/users/${encodeURIComponent(userId)}`,
        method: "PATCH",
        body: changes,
      }),
      invalidatesTags: ["Users", "CurrentUser"],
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
  useImportProductsMutation,
  useUpdateProductMutation,
  useArchiveProductMutation,
  useRestoreProductMutation,
  useGetCategoriesQuery,
  useGetSuppliersQuery,
  useGetSupplierQuery,
  useCreateSupplierMutation,
  useUpdateSupplierMutation,
  useGetPurchaseOrdersQuery,
  useGetPurchaseOrderQuery,
  useGetOnOrderQuery,
  useCreatePurchaseOrderMutation,
  useUpdatePurchaseOrderMutation,
  usePlacePurchaseOrderMutation,
  useCancelPurchaseOrderMutation,
  useReceivePurchaseOrderMutation,
  useGetProductQuery,
  useGetProductMovementsQuery,
  useRecordSaleMutation,
  useRecordPurchaseMutation,
  useAdjustStockMutation,
  useGetCurrentUserQuery,
  useLogInMutation,
  useGetSignInOptionsQuery,
  useOpenDemoMutation,
  useLogOutMutation,
  useChangePasswordMutation,
  useGetUsersQuery,
  useCreateUserMutation,
  useUpdateUserMutation,
  useGetExpensesQuery,
} = api;
