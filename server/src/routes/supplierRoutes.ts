import { Router } from "express";
import { prisma } from "../lib/prisma";
import { asyncHandler } from "../lib/asyncHandler";

const router = Router();

// Read-only for now: managing suppliers comes with purchase orders.
router.get(
  "/",
  asyncHandler(async (_req, res) => {
    res.json(await prisma.suppliers.findMany({ orderBy: { name: "asc" } }));
  })
);

export default router;
