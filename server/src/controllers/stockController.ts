import type {
  MovementQuery,
  RecordPurchaseInput,
  RecordSaleInput,
  StockAdjustmentInput,
} from "@inventory/shared";
import { asyncHandler } from "../lib/asyncHandler";
import { currentUser } from "../middleware/auth";
import {
  adjustStock,
  listMovements,
  recordPurchase,
  recordSale,
} from "../services/stockService";

// Request data below has already been checked by the validate() middleware.

export const createSale = asyncHandler(async (req, res) => {
  res
    .status(201)
    .json(
      await recordSale(req.body as RecordSaleInput, currentUser(res).userId)
    );
});

export const createPurchase = asyncHandler(async (req, res) => {
  res
    .status(201)
    .json(
      await recordPurchase(
        req.body as RecordPurchaseInput,
        currentUser(res).userId
      )
    );
});

export const createAdjustment = asyncHandler(async (req, res) => {
  res
    .status(201)
    .json(
      await adjustStock(
        req.body as StockAdjustmentInput,
        currentUser(res).userId
      )
    );
});

export const getProductMovements = asyncHandler(async (req, res) => {
  const query = req.query as unknown as MovementQuery;
  res.json(await listMovements(String(req.params.productId), query));
});
