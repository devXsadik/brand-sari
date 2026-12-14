-- AlterTable: single (un-bundled) cart lines use '' so the unique index works
UPDATE "CartItem" SET "bundleId" = '' WHERE "bundleId" IS NULL;
ALTER TABLE "CartItem" ALTER COLUMN "bundleId" SET NOT NULL,
ALTER COLUMN "bundleId" SET DEFAULT '';

-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "accessKey" TEXT NOT NULL,
ADD COLUMN     "area" TEXT,
ADD COLUMN     "orderNo" TEXT NOT NULL,
ADD COLUMN     "paidAt" TIMESTAMP(3),
ADD COLUMN     "stockDeducted" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "valId" TEXT;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "tokenVersion" INTEGER NOT NULL DEFAULT 0;

-- CreateIndex
CREATE UNIQUE INDEX "Order_orderNo_key" ON "Order"("orderNo");

-- CreateIndex
CREATE INDEX "Order_userId_idx" ON "Order"("userId");
