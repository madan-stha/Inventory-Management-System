import { Router } from "express";
import {
  purchaseOrderQuerySchema,
  receivePurchaseOrderSchema,
  savePurchaseOrderSchema,
} from "@inventory/shared";
import {
  cancelOrder,
  createOrder,
  getOnOrder,
  getOrder,
  getOrders,
  placeOrder,
  receiveOrder,
  updateOrder,
} from "../controllers/purchaseOrderController";
import { requireRole } from "../middleware/auth";
import { validate } from "../middleware/validate";

const router = Router();
const canManage = requireRole("MANAGER");
const validateOrder = validate({ body: savePurchaseOrderSchema });

router.get("/", validate({ query: purchaseOrderQuerySchema }), getOrders);
router.post("/", canManage, validateOrder, createOrder);
// Before /:orderId, so "on-order" isn't read as an order id.
router.get("/on-order", getOnOrder);
router.get("/:orderId", getOrder);
router.put("/:orderId", canManage, validateOrder, updateOrder);
router.post("/:orderId/place", canManage, placeOrder);
router.post("/:orderId/cancel", canManage, cancelOrder);
// Staff too: they already record purchases as stock arrives.
router.post(
  "/:orderId/receive",
  validate({ body: receivePurchaseOrderSchema }),
  receiveOrder
);

export default router;
