import { Router } from "express";
import {
  createProductSchema,
  paginationQuerySchema,
  productQuerySchema,
  updateProductSchema,
} from "@inventory/shared";
import {
  archiveProduct,
  createProduct,
  getCategories,
  getProduct,
  getProducts,
  restoreProduct,
  updateProduct,
} from "../controllers/productController";
import { getProductMovements } from "../controllers/stockController";
import { validate } from "../middleware/validate";

const router = Router();

router.get("/", validate({ query: productQuerySchema }), getProducts);
router.post("/", validate({ body: createProductSchema }), createProduct);
// Before /:productId, so "categories" isn't read as a product id.
router.get("/categories", getCategories);
router.get("/:productId", getProduct);
router.patch(
  "/:productId",
  validate({ body: updateProductSchema }),
  updateProduct
);
router.delete("/:productId", archiveProduct);
router.post("/:productId/restore", restoreProduct);
router.get(
  "/:productId/movements",
  validate({ query: paginationQuerySchema }),
  getProductMovements
);

export default router;
