-- AlterTable
ALTER TABLE "ExpenseByCategory" ALTER COLUMN "amount" SET DATA TYPE DECIMAL(12,2);

-- AlterTable
ALTER TABLE "ExpenseSummary" ALTER COLUMN "totalExpenses" SET DATA TYPE DECIMAL(12,2);

-- AlterTable
ALTER TABLE "Expenses" ALTER COLUMN "amount" SET DATA TYPE DECIMAL(12,2);

-- AlterTable
ALTER TABLE "Products" ALTER COLUMN "price" SET DATA TYPE DECIMAL(12,2);

-- AlterTable
ALTER TABLE "PurchaseSummary" ALTER COLUMN "totalPurchased" SET DATA TYPE DECIMAL(12,2);

-- AlterTable
ALTER TABLE "Purchases" ALTER COLUMN "unitCost" SET DATA TYPE DECIMAL(12,2),
ALTER COLUMN "totalCost" SET DATA TYPE DECIMAL(12,2);

-- AlterTable
ALTER TABLE "Sales" ALTER COLUMN "unitPrice" SET DATA TYPE DECIMAL(12,2),
ALTER COLUMN "totalAmount" SET DATA TYPE DECIMAL(12,2);

-- AlterTable
ALTER TABLE "SalesSummary" ALTER COLUMN "totalValue" SET DATA TYPE DECIMAL(12,2);

-- CreateIndex
CREATE INDEX "ExpenseByCategory_expenseSummaryId_idx" ON "ExpenseByCategory"("expenseSummaryId");

-- CreateIndex
CREATE INDEX "ExpenseByCategory_date_idx" ON "ExpenseByCategory"("date");

-- CreateIndex
CREATE INDEX "ExpenseSummary_date_idx" ON "ExpenseSummary"("date");

-- CreateIndex
CREATE INDEX "Expenses_timestamp_idx" ON "Expenses"("timestamp");

-- CreateIndex
CREATE INDEX "Expenses_category_idx" ON "Expenses"("category");

-- CreateIndex
CREATE INDEX "Products_name_idx" ON "Products"("name");

-- CreateIndex
CREATE INDEX "PurchaseSummary_date_idx" ON "PurchaseSummary"("date");

-- CreateIndex
CREATE INDEX "Purchases_productId_idx" ON "Purchases"("productId");

-- CreateIndex
CREATE INDEX "Purchases_timestamp_idx" ON "Purchases"("timestamp");

-- CreateIndex
CREATE INDEX "Sales_productId_idx" ON "Sales"("productId");

-- CreateIndex
CREATE INDEX "Sales_timestamp_idx" ON "Sales"("timestamp");

-- CreateIndex
CREATE INDEX "SalesSummary_date_idx" ON "SalesSummary"("date");

