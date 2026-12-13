-- CreateEnum
CREATE TYPE "MovementType" AS ENUM ('SALE', 'PURCHASE', 'ADJUSTMENT');

-- CreateTable
CREATE TABLE "StockMovements" (
    "movementId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "type" "MovementType" NOT NULL,
    "quantityChange" INTEGER NOT NULL,
    "stockAfter" INTEGER NOT NULL,
    "reason" TEXT,
    "note" TEXT,
    "performedBy" TEXT,
    "saleId" TEXT,
    "purchaseId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StockMovements_pkey" PRIMARY KEY ("movementId")
);

-- CreateIndex
CREATE UNIQUE INDEX "StockMovements_saleId_key" ON "StockMovements"("saleId");

-- CreateIndex
CREATE UNIQUE INDEX "StockMovements_purchaseId_key" ON "StockMovements"("purchaseId");

-- CreateIndex
CREATE INDEX "StockMovements_productId_createdAt_idx" ON "StockMovements"("productId", "createdAt");

-- CreateIndex
CREATE INDEX "StockMovements_createdAt_idx" ON "StockMovements"("createdAt");

-- AddForeignKey
ALTER TABLE "StockMovements" ADD CONSTRAINT "StockMovements_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Products"("productId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockMovements" ADD CONSTRAINT "StockMovements_saleId_fkey" FOREIGN KEY ("saleId") REFERENCES "Sales"("saleId") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockMovements" ADD CONSTRAINT "StockMovements_purchaseId_fkey" FOREIGN KEY ("purchaseId") REFERENCES "Purchases"("purchaseId") ON DELETE SET NULL ON UPDATE CASCADE;


-- Stock can never go negative, whatever code path writes it.
ALTER TABLE "Products" ADD CONSTRAINT "Products_stockQuantity_nonnegative" CHECK ("stockQuantity" >= 0);
