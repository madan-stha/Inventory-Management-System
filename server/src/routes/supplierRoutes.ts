import { Router } from "express";
import { saveSupplierSchema, type SaveSupplierInput } from "@inventory/shared";
import { asyncHandler } from "../lib/asyncHandler";
import { requireRole } from "../middleware/auth";
import { validate } from "../middleware/validate";
import * as supplierService from "../services/supplierService";

const router = Router();
const canManage = requireRole("MANAGER");

router.get(
  "/",
  asyncHandler(async (_req, res) => {
    res.json(await supplierService.listSuppliers());
  })
);
router.post(
  "/",
  canManage,
  validate({ body: saveSupplierSchema }),
  asyncHandler(async (req, res) => {
    res
      .status(201)
      .json(
        await supplierService.createSupplier(req.body as SaveSupplierInput)
      );
  })
);
router.get(
  "/:supplierId",
  asyncHandler(async (req, res) => {
    res.json(await supplierService.getSupplier(String(req.params.supplierId)));
  })
);
router.put(
  "/:supplierId",
  canManage,
  validate({ body: saveSupplierSchema }),
  asyncHandler(async (req, res) => {
    res.json(
      await supplierService.updateSupplier(
        String(req.params.supplierId),
        req.body as SaveSupplierInput
      )
    );
  })
);

export default router;
