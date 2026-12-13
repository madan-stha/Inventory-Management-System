import { Router } from "express";
import {
  createProductSchema,
  paginationQuerySchema,
  productQuerySchema,
} from "@inventory/shared";
import {
  getProducts,
  getProduct,
  createProduct,
} from "../controllers/productController";
import { getProductMovements } from "../controllers/stockController";
import { validate } from "../middleware/validate";

const router = Router();

router.get("/", validate({ query: productQuerySchema }), getProducts);
router.post("/", validate({ body: createProductSchema }), createProduct);
router.get("/:productId", getProduct);
router.get(
  "/:productId/movements",
  validate({ query: paginationQuerySchema }),
  getProductMovements
);

export default router;
