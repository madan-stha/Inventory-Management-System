-- CreateEnum
CREATE TYPE "OrderStatus" AS ENUM ('DRAFT', 'ORDERED', 'RECEIVED', 'CANCELLED');

-- AlterTable
ALTER TABLE "Purchases" ADD COLUMN     "orderId" TEXT;

-- CreateTable
CREATE TABLE "PurchaseOrders" (
    "orderId" TEXT NOT NULL,
    "number" SERIAL NOT NULL,
    "supplierId" TEXT NOT NULL,
    "status" "OrderStatus" NOT NULL DEFAULT 'DRAFT',
    "note" TEXT,
    "createdBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "orderedAt" TIMESTAMP(3),
    "receivedAt" TIMESTAMP(3),
    "cancelledAt" TIMESTAMP(3),

    CONSTRAINT "PurchaseOrders_pkey" PRIMARY KEY ("orderId")
);

-- CreateTable
CREATE TABLE "PurchaseOrderItems" (
    "orderId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "quantity" INTEGER NOT NULL,
    "unitCost" DECIMAL(12,2) NOT NULL,
    "receivedQuantity" INTEGER,

    CONSTRAINT "PurchaseOrderItems_pkey" PRIMARY KEY ("orderId","productId")
);

-- CreateIndex
CREATE UNIQUE INDEX "PurchaseOrders_number_key" ON "PurchaseOrders"("number");

-- CreateIndex
CREATE INDEX "PurchaseOrders_supplierId_idx" ON "PurchaseOrders"("supplierId");

-- CreateIndex
CREATE INDEX "PurchaseOrders_status_idx" ON "PurchaseOrders"("status");

-- CreateIndex
CREATE INDEX "PurchaseOrderItems_productId_idx" ON "PurchaseOrderItems"("productId");

-- CreateIndex
CREATE INDEX "Purchases_orderId_idx" ON "Purchases"("orderId");

-- AddForeignKey
ALTER TABLE "Purchases" ADD CONSTRAINT "Purchases_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "PurchaseOrders"("orderId") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PurchaseOrders" ADD CONSTRAINT "PurchaseOrders_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "Suppliers"("supplierId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PurchaseOrders" ADD CONSTRAINT "PurchaseOrders_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "Users"("userId") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PurchaseOrderItems" ADD CONSTRAINT "PurchaseOrderItems_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "PurchaseOrders"("orderId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PurchaseOrderItems" ADD CONSTRAINT "PurchaseOrderItems_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Products"("productId") ON DELETE RESTRICT ON UPDATE CASCADE;


ALTER TABLE "PurchaseOrderItems" ADD CONSTRAINT "PurchaseOrderItems_quantity_positive" CHECK ("quantity" > 0),
ADD CONSTRAINT "PurchaseOrderItems_receivedQuantity_nonnegative" CHECK ("receivedQuantity" >= 0);
