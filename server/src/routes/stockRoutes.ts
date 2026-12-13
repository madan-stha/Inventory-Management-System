import { Router } from "express";
import {
  recordPurchaseSchema,
  recordSaleSchema,
  stockAdjustmentSchema,
} from "@inventory/shared";
import {
  createAdjustment,
  createPurchase,
  createSale,
} from "../controllers/stockController";
import { validate } from "../middleware/validate";

// Every route here changes stock inside a single database transaction.
const router = Router();

router.post("/sales", validate({ body: recordSaleSchema }), createSale);
router.post(
  "/purchases",
  validate({ body: recordPurchaseSchema }),
  createPurchase
);
router.post(
  "/stock-adjustments",
  validate({ body: stockAdjustmentSchema }),
  createAdjustment
);

export default router;
