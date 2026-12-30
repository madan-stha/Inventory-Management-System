import { Router, type Response } from "express";
import { exportQuerySchema, type ExportQuery } from "@inventory/shared";
import { asyncHandler } from "../lib/asyncHandler";
import { validate } from "../middleware/validate";
import * as exportService from "../services/exportService";

const router = Router();

const sendCsv = (res: Response, fileName: string, csv: string) =>
  res.type("text/csv").attachment(fileName).send(csv);

router.get(
  "/products.csv",
  asyncHandler(async (_req, res) => {
    const today = new Date().toISOString().slice(0, 10);
    sendCsv(res, `products-${today}.csv`, await exportService.exportProducts());
  })
);

for (const [name, exportRows] of [
  ["sales", exportService.exportSales],
  ["purchases", exportService.exportPurchases],
] as const) {
  router.get(
    `/${name}.csv`,
    validate({ query: exportQuerySchema }),
    asyncHandler(async (req, res) => {
      const range = req.query as unknown as ExportQuery;
      sendCsv(
        res,
        `${name}-${range.from}-to-${range.to}.csv`,
        await exportRows(range)
      );
    })
  );
}

export default router;
