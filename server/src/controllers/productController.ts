import { randomUUID } from "crypto";
import { Prisma } from "@prisma/client";
import type {
  CreateProductInput,
  ImportProductsInput,
  Paginated,
  ProductQuery,
  UpdateProductInput,
} from "@inventory/shared";
import { prisma } from "../lib/prisma";
import { asyncHandler } from "../lib/asyncHandler";
import { HttpError } from "../lib/httpError";
import { generateSku } from "../lib/sku";
import { currentUser } from "../middleware/auth";
import * as importService from "../services/importService";

// Request data below has already been checked by the validate() middleware.

/** Every product response includes its supplier's id and name. */
const productInclude = {
  supplier: { select: { supplierId: true, name: true } },
} satisfies Prisma.ProductsInclude;

const productIdParam = (params: Record<string, string>) =>
  String(params.productId);

const findProductOr404 = async (productId: string) => {
  const product = await prisma.products.findUnique({
    where: { productId },
    include: productInclude,
  });
  if (!product) throw new HttpError(404, "Product not found");
  return product;
};

/** A clear 400 against the field, rather than a foreign key error. */
const assertSupplierExists = async (supplierId: string | null | undefined) => {
  if (!supplierId) return;
  const supplier = await prisma.suppliers.findUnique({ where: { supplierId } });
  if (!supplier) {
    throw new HttpError(400, "Supplier not found", {
      fieldErrors: { supplierId: ["Supplier not found"] },
    });
  }
};

export const getProducts = asyncHandler(async (req, res) => {
  const {
    search,
    category,
    supplierId,
    status,
    lowStock,
    page,
    pageSize,
    sortBy,
    sortOrder,
  } = req.query as unknown as ProductQuery;

  const where: Prisma.ProductsWhereInput = {
    deletedAt:
      status === "active"
        ? null
        : status === "archived"
          ? { not: null }
          : undefined,
    ...(search && {
      OR: [
        { name: { contains: search, mode: "insensitive" } },
        { sku: { contains: search, mode: "insensitive" } },
      ],
    }),
    ...(category && { category: { equals: category, mode: "insensitive" } }),
    ...(supplierId && { supplierId }),
    // Compares two columns of the same row.
    ...(lowStock && {
      stockQuantity: { lte: prisma.products.fields.reorderLevel },
    }),
  };

  // rating is nullable: keep unrated products at the end in both directions.
  // productId is a tiebreaker so pages stay stable when sort values repeat.
  const orderBy: Prisma.ProductsOrderByWithRelationInput[] = [
    sortBy === "rating"
      ? { rating: { sort: sortOrder, nulls: "last" } }
      : { [sortBy]: sortOrder },
    { productId: "asc" },
  ];

  const [items, total] = await prisma.$transaction([
    prisma.products.findMany({
      where,
      orderBy,
      include: productInclude,
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.products.count({ where }),
  ]);

  const body: Paginated<(typeof items)[number]> = {
    items,
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
  res.json(body);
});

/** Distinct categories of active products, for filters and the product form. */
export const getCategories = asyncHandler(async (_req, res) => {
  const rows = await prisma.products.findMany({
    where: { deletedAt: null, category: { not: null } },
    distinct: ["category"],
    select: { category: true },
    orderBy: { category: "asc" },
  });
  res.json(rows.map((row) => row.category));
});

export const getProduct = asyncHandler(async (req, res) => {
  res.json(await findProductOr404(productIdParam(req.params)));
});

export const createProduct = asyncHandler(async (req, res) => {
  const { productId, sku, stockQuantity, ...fields } =
    req.body as CreateProductInput;
  const id = productId ?? randomUUID();
  await assertSupplierExists(fields.supplierId);

  const product = await prisma.$transaction(async (tx) => {
    const created = await tx.products.create({
      data: {
        ...fields,
        productId: id,
        sku: sku ?? generateSku(),
        stockQuantity,
      },
      include: productInclude,
    });
    // Opening stock goes in the history like any other change.
    if (stockQuantity > 0) {
      await tx.stockMovements.create({
        data: {
          productId: id,
          type: "ADJUSTMENT",
          reason: "OPENING_STOCK",
          quantityChange: stockQuantity,
          stockAfter: stockQuantity,
          performedBy: currentUser(res).userId,
        },
      });
    }
    return created;
  });
  res.status(201).json(product);
});

export const importProducts = asyncHandler(async (req, res) => {
  const result = await importService.importProducts(
    req.body as ImportProductsInput,
    currentUser(res).userId
  );
  res.status(result.created > 0 ? 201 : 200).json(result);
});

export const updateProduct = asyncHandler(async (req, res) => {
  const productId = productIdParam(req.params);
  const existing = await findProductOr404(productId);
  if (existing.deletedAt) {
    throw new HttpError(409, "This product is archived. Restore it first.");
  }
  await assertSupplierExists((req.body as UpdateProductInput).supplierId);
  const product = await prisma.products.update({
    where: { productId },
    data: req.body as UpdateProductInput,
    include: productInclude,
  });
  res.json(product);
});

/**
 * Soft delete: the product disappears from lists and can't be sold or
 * restocked, but its sales, purchases and history stay intact.
 */
export const archiveProduct = asyncHandler(async (req, res) => {
  const productId = productIdParam(req.params);
  const existing = await findProductOr404(productId);
  const product = existing.deletedAt
    ? existing
    : await prisma.products.update({
        where: { productId },
        data: { deletedAt: new Date() },
        include: productInclude,
      });
  res.json(product);
});

export const restoreProduct = asyncHandler(async (req, res) => {
  const productId = productIdParam(req.params);
  await findProductOr404(productId);
  const product = await prisma.products.update({
    where: { productId },
    data: { deletedAt: null },
    include: productInclude,
  });
  res.json(product);
});
