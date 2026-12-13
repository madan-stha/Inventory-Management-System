import { Router } from "express";
import { dashboardQuerySchema } from "@inventory/shared";
import { getDashboardMetrics } from "../controllers/dashboardController";
import { validate } from "../middleware/validate";

const router = Router();

router.get("/", validate({ query: dashboardQuerySchema }), getDashboardMetrics);

export default router;
