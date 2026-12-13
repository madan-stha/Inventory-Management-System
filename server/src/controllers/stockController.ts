import type {
  PaginationQuery,
  RecordPurchaseInput,
  RecordSaleInput,
  StockAdjustmentInput,
} from "@inventory/shared";
import { asyncHandler } from "../lib/asyncHandler";
import {
  adjustStock,
  listMovements,
  recordPurchase,
  recordSale,
} from "../services/stockService";

// Request data below has already been checked by the validate() middleware.

export const createSale = asyncHandler(async (req, res) => {
  res.status(201).json(await recordSale(req.body as RecordSaleInput));
});

export const createPurchase = asyncHandler(async (req, res) => {
  res.status(201).json(await recordPurchase(req.body as RecordPurchaseInput));
});

export const createAdjustment = asyncHandler(async (req, res) => {
  res.status(201).json(await adjustStock(req.body as StockAdjustmentInput));
});

export const getProductMovements = asyncHandler(async (req, res) => {
  const { page, pageSize } = req.query as unknown as PaginationQuery;
  res.json(await listMovements(String(req.params.productId), page, pageSize));
});
