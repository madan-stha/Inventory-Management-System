import type {
  PurchaseOrderQuery,
  ReceivePurchaseOrderInput,
  SavePurchaseOrderInput,
} from "@inventory/shared";
import { asyncHandler } from "../lib/asyncHandler";
import { currentUser } from "../middleware/auth";
import * as orderService from "../services/purchaseOrderService";
import * as supplierService from "../services/supplierService";

const orderIdParam = (params: Record<string, string>) => String(params.orderId);

export const getOrders = asyncHandler(async (req, res) => {
  res.json(
    await orderService.listOrders(req.query as unknown as PurchaseOrderQuery)
  );
});

export const getOnOrder = asyncHandler(async (_req, res) => {
  res.json(await supplierService.getOnOrder());
});

export const getOrder = asyncHandler(async (req, res) => {
  res.json(await orderService.getOrder(orderIdParam(req.params)));
});

export const createOrder = asyncHandler(async (req, res) => {
  const order = await orderService.createOrder(
    req.body as SavePurchaseOrderInput,
    currentUser(res).userId
  );
  res.status(201).json(order);
});

export const updateOrder = asyncHandler(async (req, res) => {
  res.json(
    await orderService.updateOrder(
      orderIdParam(req.params),
      req.body as SavePurchaseOrderInput
    )
  );
});

export const placeOrder = asyncHandler(async (req, res) => {
  res.json(await orderService.placeOrder(orderIdParam(req.params)));
});

export const cancelOrder = asyncHandler(async (req, res) => {
  res.json(await orderService.cancelOrder(orderIdParam(req.params)));
});

export const receiveOrder = asyncHandler(async (req, res) => {
  res.json(
    await orderService.receiveOrder(
      orderIdParam(req.params),
      req.body as ReceivePurchaseOrderInput,
      currentUser(res).userId
    )
  );
});
