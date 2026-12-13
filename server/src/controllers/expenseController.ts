import { prisma } from "../lib/prisma";
import { asyncHandler } from "../lib/asyncHandler";

export const getExpenses = asyncHandler(async (_req, res) => {
  const expenses = await prisma.expenses.findMany({
    orderBy: { timestamp: "desc" },
  });
  res.json(expenses);
});
