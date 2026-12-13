import { randomUUID } from "crypto";
import { Prisma } from "@prisma/client";
import type {
  CreateProductInput,
  Paginated,
  ProductQuery,
} from "@inventory/shared";
import { prisma } from "../lib/prisma";
import { asyncHandler } from "../lib/asyncHandler";
import { HttpError } from "../lib/httpError";

// Request data below has already been checked by the validate() middleware.

export const getProducts = asyncHandler(async (req, res) => {
  const { search, page, pageSize, sortBy, sortOrder } =
    req.query as unknown as ProductQuery;

  const where: Prisma.ProductsWhereInput = search
    ? { name: { contains: search, mode: "insensitive" } }
    : {};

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

export const getProduct = asyncHandler(async (req, res) => {
  const product = await prisma.products.findUnique({
    where: { productId: String(req.params.productId) },
  });
  if (!product) throw new HttpError(404, "Product not found");
  res.json(product);
});

export const createProduct = asyncHandler(async (req, res) => {
  const { productId, name, price, rating, stockQuantity } =
    req.body as CreateProductInput;
  const product = await prisma.products.create({
    data: {
      productId: productId ?? randomUUID(),
      name,
      price,
      rating,
      stockQuantity,
    },
  });
  res.status(201).json(product);
});
