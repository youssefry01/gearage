-- Who made a product photo and under which licence it is used.

-- AlterTable
ALTER TABLE "product_image" ADD COLUMN     "credit" TEXT,
ADD COLUMN     "license" TEXT,
ADD COLUMN     "licenseUrl" TEXT,
ADD COLUMN     "sourceUrl" TEXT;

-- Rules Prisma does not model ---------------------------------------------------------------------------------------

-- A licence or a link without a name would credit nobody, and links are shown to shoppers, so they must be https.
ALTER TABLE "product_image" ADD CONSTRAINT "product_image_credit_check" CHECK (
  ("credit" IS NOT NULL OR ("license" IS NULL AND "licenseUrl" IS NULL AND "sourceUrl" IS NULL))
  AND ("credit" IS NULL OR length("credit") BETWEEN 1 AND 160)
  AND ("licenseUrl" IS NULL OR "licenseUrl" ~ '^https://')
  AND ("sourceUrl" IS NULL OR "sourceUrl" ~ '^https://')
);
