import { randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fromPounds } from "@/domain/money";
import { Prisma } from "@/generated/prisma/client";
import { getDb } from "@/server/db";
import { uploadCodes } from "@/server/services/gift-code-staff.service";
import type { StorageProvider } from "@/server/storage/types";
import { categoryDepth, categoryParentPath, categorySlug, keys, SEED_EPOCH } from "../derive";
import { brandTile, categoryTile } from "../placeholders/svg";
import {
  giftBrands,
  giftCards,
  giftCategories,
  giftPicture,
  giftSpecs,
  type GiftCard,
} from "./data";

const PICTURES = resolve(process.cwd(), "prisma/seed/gift-cards/pictures");
const pictureKey = (card: GiftCard) => `seed/v2/gift-cards/${giftPicture(card)}`;

/**
 * Adds the sample gift cards to a catalog (ADR 0059). Only what is missing is added, so it can be repeated and never undoes what
 * staff changed, archived or deleted. `sampleCodes` also gives every new card made-up codes, for trying the store locally;
 * a hosted store starts without any, so its cards are sold out until real codes are uploaded.
 */
export async function addGiftCards({
  storage,
  sampleCodes = 0,
}: {
  storage: StorageProvider;
  sampleCodes?: number;
}): Promise<{ added: number }> {
  const db = getDb();
  const known = new Set(
    (
      await db.product.findMany({
        where: { sku: { in: giftCards.map((c) => c.sku) } },
        select: { sku: true },
      })
    ).map((p) => p.sku),
  );
  const missing = giftCards.filter((c) => !known.has(c.sku));
  if (missing.length === 0) return { added: 0 };

  const text = new TextEncoder();
  const files = [
    ...giftCategories.map((c) => ({
      key: keys.category(c.path),
      body: text.encode(categoryTile({ name: c.name.en, kind: "gift" })),
      contentType: "image/svg+xml" as const,
    })),
    ...giftBrands.map((b) => ({
      key: keys.brand(b.slug),
      body: text.encode(brandTile(b.name)),
      contentType: "image/svg+xml" as const,
    })),
    ...(await Promise.all(
      missing.map(async (c) => ({
        key: pictureKey(c),
        body: new Uint8Array(await readFile(join(PICTURES, giftPicture(c)))),
        contentType: "image/webp" as const,
      })),
    )),
  ];
  for (let i = 0; i < files.length; i += 8)
    await Promise.all(files.slice(i, i + 8).map((f) => storage.put({ ...f, overwrite: true })));

  const added = await db.$transaction(
    async (tx) => {
      const categoryIds = new Map<string, string>();
      for (const [sortOrder, c] of giftCategories.entries()) {
        const parent = categoryParentPath(c);
        const existing = await tx.category.findUnique({
          where: { path: c.path },
          include: { _count: { select: { products: true, children: true } } },
        });
        if (existing) {
          categoryIds.set(c.path, existing.id);
          // The department was reserved long before it had anything in it.
          if (!existing.isActive && existing._count.products + existing._count.children === 0)
            await tx.category.update({
              where: { id: existing.id },
              data: {
                isActive: true,
                descriptionEn: c.description?.en ?? null,
                descriptionAr: c.description?.ar ?? null,
                imageKey: keys.category(c.path),
              },
            });
          continue;
        }
        const row = await tx.category.create({
          data: {
            path: c.path,
            slug: categorySlug(c),
            depth: categoryDepth(c),
            parentId: parent ? categoryIds.get(parent)! : null,
            nameEn: c.name.en,
            nameAr: c.name.ar,
            descriptionEn: c.description?.en ?? null,
            descriptionAr: c.description?.ar ?? null,
            imageKey: keys.category(c.path),
            sortOrder: parent ? sortOrder : 100,
            isActive: true,
          },
        });
        categoryIds.set(c.path, row.id);
      }
      const root = categoryIds.get("gift-cards")!;
      for (const [sortOrder, d] of giftSpecs.entries())
        await tx.specDefinition.upsert({
          where: { categoryId_key: { categoryId: root, key: d.key } },
          update: {},
          create: {
            categoryId: root,
            key: d.key,
            type: d.type,
            unit: d.unit ?? null,
            labelEn: d.labelEn,
            labelAr: d.labelAr,
            filterable: d.filterable,
            facet: d.facet,
            required: d.required,
            options: d.options ? (d.options as unknown as Prisma.InputJsonValue) : Prisma.DbNull,
            minValue: d.minValue ?? null,
            maxValue: d.maxValue ?? null,
            sortOrder,
          },
        });
      const brandIds = new Map<string, string>();
      const last = (await tx.brand.aggregate({ _max: { sortOrder: true } }))._max.sortOrder ?? 0;
      for (const [i, b] of giftBrands.entries()) {
        const row = await tx.brand.upsert({
          where: { slug: b.slug },
          update: {},
          create: {
            slug: b.slug,
            nameEn: b.name,
            websiteUrl: b.website ?? null,
            logoKey: keys.brand(b.slug),
            sortOrder: last + i + 1,
          },
        });
        brandIds.set(b.slug, row.id);
      }
      const ids: { id: string; card: GiftCard }[] = [];
      for (const [i, card] of missing.entries()) {
        const { id } = await tx.product.create({
          data: {
            type: "GIFT_CARD",
            status: "ACTIVE",
            sku: card.sku,
            slug: card.slug,
            brandId: brandIds.get(card.brand)!,
            categoryId: categoryIds.get(card.category)!,
            titleEn: card.title.en,
            titleAr: card.title.ar,
            shortDescriptionEn: card.family.short.en,
            shortDescriptionAr: card.family.short.ar,
            descriptionEn: card.family.about.en,
            descriptionAr: card.family.about.ar,
            price: fromPounds(card.priceEgp),
            cost: fromPounds(card.costEgp),
            // See the launch checklist: an accountant must confirm how VAT applies to vouchers.
            taxClass: "EXEMPT",
            lowStockThreshold: 3,
            specs: {
              region: card.region,
              amount: card.amount,
              currency: card.currency,
              ...card.gives,
              works_for: [...card.family.worksFor],
            },
            // Older than the parts, so the home page's "new" row stays about hardware.
            createdAt: new Date(SEED_EPOCH.getTime() - (200 + i) * 86_400_000),
            images: {
              create: {
                storageKey: pictureKey(card),
                altEn: card.title.en,
                altAr: card.title.ar,
                width: 1000,
                height: 1000,
                fillsFrame: true,
                sortOrder: 0,
              },
            },
          },
          select: { id: true },
        });
        ids.push({ id, card });
      }
      return ids;
    },
    { maxWait: 20_000, timeout: 180_000 },
  );

  if (sampleCodes > 0)
    for (const { id, card } of added)
      await uploadCodes(
        {
          productId: id,
          batch: "sample",
          text: Array.from(
            { length: sampleCodes },
            () => `SAMPLE-${randomBytes(6).toString("hex").toUpperCase()}`,
          ).join("\n"),
        },
        { id: "00000000-0000-4000-8000-000000000002", label: "Sample data" },
      ).then((done) => {
        if (!done.ok) throw new Error(`sample codes for ${card.sku} were refused`);
      });
  return { added: added.length };
}
