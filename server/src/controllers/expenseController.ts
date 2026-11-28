import { prisma } from "../lib/prisma";
import { asyncHandler } from "../lib/asyncHandler";

export const getExpensesByCategory = asyncHandler(async (_req, res) => {
  const expenses = await prisma.expenseByCategory.findMany({
    orderBy: { date: "desc" },
  });
  res.json(expenses);
});
