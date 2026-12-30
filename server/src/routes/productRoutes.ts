import { Router } from "express";
import {
  createProductSchema,
  importProductsSchema,
  movementQuerySchema,
  productQuerySchema,
  updateProductSchema,
} from "@inventory/shared";
import {
  archiveProduct,
  createProduct,
  getCategories,
  getProduct,
  getProducts,
  importProducts,
  restoreProduct,
  updateProduct,
} from "../controllers/productController";
import { getProductMovements } from "../controllers/stockController";
import { requireRole } from "../middleware/auth";
import { validate } from "../middleware/validate";

const router = Router();
const canManage = requireRole("MANAGER");

router.get("/", validate({ query: productQuerySchema }), getProducts);
router.post(
  "/",
  canManage,
  validate({ body: createProductSchema }),
  createProduct
);
router.post(
  "/import",
  canManage,
  validate({ body: importProductsSchema }),
  importProducts
);
// Before /:productId, so "categories" isn't read as a product id.
router.get("/categories", getCategories);
router.get("/:productId", getProduct);
router.patch(
  "/:productId",
  canManage,
  validate({ body: updateProductSchema }),
  updateProduct
);
router.delete("/:productId", canManage, archiveProduct);
router.post("/:productId/restore", canManage, restoreProduct);
router.get(
  "/:productId/movements",
  validate({ query: movementQuerySchema }),
  getProductMovements
);

export default router;
