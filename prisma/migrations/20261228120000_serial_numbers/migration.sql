-- Serial numbers of the units that were sent, for warranty claims.

-- CreateTable
CREATE TABLE "order_item_serial" (
    "id" UUID NOT NULL,
    "componentId" UUID NOT NULL,
    "serial" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "order_item_serial_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "order_item_serial_serial_idx" ON "order_item_serial"("serial");

-- CreateIndex
CREATE UNIQUE INDEX "order_item_serial_componentId_serial_key" ON "order_item_serial"("componentId", "serial");

-- AddForeignKey
ALTER TABLE "order_item_serial" ADD CONSTRAINT "order_item_serial_componentId_fkey" FOREIGN KEY ("componentId") REFERENCES "order_item_component"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Rules Prisma does not model ---------------------------------------------------------------------------------------

ALTER TABLE "order_item_serial" ADD CONSTRAINT "order_item_serial_format_check"
  CHECK ("serial" ~ '^[A-Z0-9][A-Z0-9./_-]{2,59}$');
