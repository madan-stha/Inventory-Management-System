import type { DashboardQuery } from "@inventory/shared";
import { asyncHandler } from "../lib/asyncHandler";
import { getDashboardMetrics as computeMetrics } from "../services/dashboardService";

export const getDashboardMetrics = asyncHandler(async (req, res) => {
  const { range } = req.query as unknown as DashboardQuery;
  res.json(await computeMetrics(range));
});
