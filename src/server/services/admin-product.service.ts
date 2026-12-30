import { z } from "zod";
import { parsePounds, poundsText } from "@/domain/admin-input";
import { normalizeSku, PRODUCT_STATUSES, slugify } from "@/domain/catalog";
import { csvRecords, toCsv } from "@/domain/csv";
import {
  EDITABLE_TYPES,
  PRODUCT_CSV_COLUMNS,
  readSpecs,
  type ProductInput,
  type ShowcaseInput,
  type ProductImageInput,
} from "@/domain/product-admin";
import { parseSpecs } from "@/domain/specs";
import type { StaffActor } from "@/domain/staff";
import { AppError } from "@/lib/errors";
import { getDb } from "@/server/db";
import type { Prisma } from "@/generated/prisma/client";
import * as repo from "@/server/repositories/admin-catalog.repository";
import { imageKey } from "@/server/storage/images";
import { fillsFrame } from "@/server/storage/fills-frame";
import { getStorage } from "@/server/storage";
import {
  ADMIN_PAGE_SIZE,
  pageOf,
  pagesOf,
  pickOf,
  textOf,
  type RawQuery,
} from "@/server/services/admin-order.service";
import { recordAudit } from "@/server/services/audit.service";
import { getAvailability } from "@/server/services/catalog.service";
import { getSpecDefinitions } from "@/server/services/category.service";
import { adjustStock } from "@/server/services/inventory.service";

const UUID = z.uuid();
const fieldError = (field: string, issue: string) =>
  new AppError("CONFLICT", `${field}: ${issue}`, { details: { field, issue } });

export async function listAdminProducts(query: RawQuery) {
  const filter: repo.ProductFilter = {
    q: textOf(query, "q") || undefined,
    status: pickOf(query, "status", PRODUCT_STATUSES),
    type: pickOf(query, "type", EDITABLE_TYPES),
    categoryPath: textOf(query, "category") || undefined,
  };
  const page = pageOf(query);
  const { rows, total } = await repo.listProducts(filter, {
    skip: (page - 1) * ADMIN_PAGE_SIZE,
    take: ADMIN_PAGE_SIZE,
  });
  const ids = rows.map((r) => r.id);
  const [stock, prices] = await Promise.all([getAvailability(ids), repo.effectivePrices(ids)]);
  return {
    filter,
    page,
    total,
    pages: pagesOf(total),
    rows: rows.map((r) => ({
      ...r,
      available: stock.get(r.id) ?? 0,
      effectivePrice: prices.get(r.id) ?? r.price,
    })),
  };
}

/** Everything the editor needs to draw itself, for a new product or an existing one. */
export async function getEditor(id: string | null) {
  if (id !== null && !UUID.safeParse(id).success) return null;
  const [product, categories, brands, tags, parts] = await Promise.all([
    id ? repo.findProduct(id) : null,
    repo.listCategories(),
    repo.listBrands(),
    repo.listTags(),
    repo.listParts(),
  ]);
  if (id && !product) return null;
  const specs = Object.fromEntries(
    await Promise.all(
      categories.map(async (c) => [c.id, await getSpecDefinitions(c.path)] as const),
    ),
  );
  return { product, categories, brands, tags, parts, specs };
}
export type Editor = NonNullable<Awaited<ReturnType<typeof getEditor>>>;

/** Creates or updates a product, its tags and (for a bundle) its parts, all or nothing. */
export async function saveProduct(
  input: ProductInput,
  actor: StaffActor,
  now = new Date(),
): Promise<{ id: string }> {
  const { id, type, tagIds, specs: rawSpecs, bundle, ...fields } = input;
  const existing = id ? await repo.findProduct(id) : null;
  if (id && !existing) throw new AppError("NOT_FOUND", "No such product");
  if (existing && existing.type !== type) throw fieldError("type", "type_fixed");
  const category = await getDb().category.findUnique({
    where: { id: fields.categoryId },
    select: { path: true },
  });
  if (!category) throw fieldError("categoryId", "required");
  const defs = type === "BUNDLE" ? [] : await getSpecDefinitions(category.path);
  const parsed = parseSpecs(defs, readSpecs(defs, rawSpecs));
  // A draft may be incomplete; what is there must still be right.
  const problems = parsed.success
    ? []
    : parsed.issues.filter((i) => fields.status !== "DRAFT" || rawSpecs[i.key.split(".")[0]!]);
  if (problems[0]) throw fieldError(`specs.${problems[0].key.split(".")[0]}`, "spec");
  const specs = parsed.success ? parsed.data : readSpecs(defs, rawSpecs);
  for (const field of ["slug", "sku", "ean"] as const)
    if (fields[field] && (await repo.isTaken(field, fields[field], id)))
      throw fieldError(field, "taken");
  const derived = type === "BUNDLE" && bundle?.mode !== "FIXED";
  return getDb().$transaction(async (tx) => {
    if (existing && fields.status === "ARCHIVED" && existing.status !== "ARCHIVED")
      await refuseIfInLiveBundle(tx, existing.id);
    const saved = await repo.saveProduct(
      id,
      {
        ...fields,
        type,
        specs: specs as Prisma.InputJsonValue,
        price: derived ? null : fields.price,
        cost: type === "BUNDLE" ? null : fields.cost,
        bundlePricingMode: type === "BUNDLE" ? bundle!.mode : null,
        bundleDiscountBps:
          bundle?.mode === "DISCOUNT_PERCENT" ? Math.round((bundle.percent ?? 0) * 100) : null,
        bundleDiscountAmount: bundle?.mode === "DISCOUNT_FIXED" ? bundle.discount : null,
        updatedAt: now,
        ...(id ? {} : { createdAt: now }),
      },
      tx,
    );
    await repo.replaceTags(saved.id, tagIds, tx);
    if (type === "BUNDLE") await repo.replaceBundleItems(saved.id, bundle!.items, tx);
    else if (!id)
      await tx.inventory.create({ data: { productId: saved.id, onHand: 0, updatedAt: now } });
    const changed = existing
      ? Object.fromEntries(
          (["status", "ordersPaused", "price", "compareAtPrice", "cost", "slug", "sku"] as const)
            .filter((k) => existing[k] !== saved[k])
            .map((k) => [k, { from: existing[k], to: saved[k] }]),
        )
      : undefined;
    await recordAudit(
      tx,
      actor,
      {
        action: id ? "product.updated" : "product.created",
        entityType: "product",
        entityId: saved.id,
        label: saved.titleEn,
        details: changed,
      },
      now,
    );
    return { id: saved.id };
  });
}

async function refuseIfInLiveBundle(tx: Prisma.TransactionClient, productId: string) {
  const live = await tx.bundleItem.count({
    where: { componentId: productId, bundle: { status: "ACTIVE", deletedAt: null } },
  });
  if (live > 0) throw fieldError("status", "in_bundle");
}

/** Changes many products at once: status, pausing orders, or a percentage on the price. Each product is audited by name. */
export async function bulkEdit(
  input: {
    ids: string[];
    change:
      | { kind: "status"; status: (typeof PRODUCT_STATUSES)[number] }
      | { kind: "orders"; paused: boolean }
      | { kind: "price"; percent: number };
  },
  actor: StaffActor,
  now = new Date(),
) {
  return getDb().$transaction(async (tx) => {
    const rows = await tx.product.findMany({ where: { id: { in: input.ids }, deletedAt: null } });
    let changed = 0;
    for (const p of rows) {
      if (input.change.kind === "status") {
        const to = input.change.status;
        if (p.status === to) continue;
        if (to === "ARCHIVED") await refuseIfInLiveBundle(tx, p.id);
        if (
          to === "ACTIVE" &&
          p.price === null &&
          (p.type !== "BUNDLE" || p.bundlePricingMode === "FIXED")
        )
          throw fieldError("status", "no_price");
        await tx.product.update({ where: { id: p.id }, data: { status: to, updatedAt: now } });
        await recordAudit(
          tx,
          actor,
          {
            action: "product.updated",
            entityType: "product",
            entityId: p.id,
            label: p.titleEn,
            details: { status: { from: p.status, to } },
          },
          now,
        );
      } else if (input.change.kind === "orders") {
        const to = input.change.paused;
        if (p.ordersPaused === to) continue;
        await tx.product.update({
          where: { id: p.id },
          data: { ordersPaused: to, updatedAt: now },
        });
        await recordAudit(
          tx,
          actor,
          {
            action: "product.updated",
            entityType: "product",
            entityId: p.id,
            label: p.titleEn,
            details: { ordersPaused: { from: p.ordersPaused, to } },
          },
          now,
        );
      } else {
        if (p.price === null) continue;
        // Whole pounds, like every price in the shop. The old price is kept as "was" only for a reduction.
        const price = Math.max(
          100,
          Math.round((p.price * (100 + input.change.percent)) / 10_000) * 100,
        );
        if (price === p.price) continue;
        const compareAtPrice =
          input.change.percent < 0
            ? Math.max(p.compareAtPrice ?? 0, p.price)
            : p.compareAtPrice && p.compareAtPrice > price
              ? p.compareAtPrice
              : null;
        await tx.product.update({
          where: { id: p.id },
          data: { price, compareAtPrice, updatedAt: now },
        });
        await recordAudit(
          tx,
          actor,
          {
            action: "product.updated",
            entityType: "product",
            entityId: p.id,
            label: p.titleEn,
            details: { price: { from: p.price, to: price } },
          },
          now,
        );
      }
      changed += 1;
    }
    return { changed };
  });
}

/** Takes a product out of the shop for good. It stays in the database because orders and reviews point to it. */
export async function deleteProduct(id: string, actor: StaffActor, now = new Date()) {
  await getDb().$transaction(async (tx) => {
    const p = await tx.product.findFirst({ where: { id, deletedAt: null } });
    if (!p) throw new AppError("NOT_FOUND", "No such product");
    if (
      (await tx.bundleItem.count({ where: { componentId: id, bundle: { deletedAt: null } } })) > 0
    )
      throw fieldError("status", "in_bundle");
    await tx.product.update({
      where: { id },
      data: { status: "ARCHIVED", deletedAt: now, updatedAt: now },
    });
    await recordAudit(
      tx,
      actor,
      { action: "product.deleted", entityType: "product", entityId: id, label: p.titleEn },
      now,
    );
  });
}

// --- Images ------------------------------------------------------------------------------------------------------

/**
 * Re-encodes an upload to WebP at a sensible size: whatever was hidden in the file (location, a second format, a script)
 * does not survive. Identical pictures get the same key and are stored once.
 */
export async function storeUpload(
  scope: "products" | "showcase" | "brands" | "categories",
  bytes: Uint8Array,
) {
  const { default: sharp } = await import("sharp");
  let out: { data: Buffer; info: { width: number; height: number } };
  try {
    const image = sharp(bytes, { limitInputPixels: 50_000_000, failOn: "error" });
    const { format } = await image.metadata();
    if (!format || !["jpeg", "png", "webp", "avif", "heif"].includes(format))
      throw new Error("format");
    out = await image
      .rotate()
      .resize({ width: 2000, height: 2000, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 86 })
      .toBuffer({ resolveWithObject: true });
  } catch {
    throw new AppError("BAD_REQUEST", "Not an image", { details: { issue: "bad_image" } });
  }
  const body = new Uint8Array(out.data);
  const key = imageKey(scope, body, "webp");
  await getStorage().put({ key, body, contentType: "image/webp", overwrite: true });
  return {
    key,
    width: out.info.width,
    height: out.info.height,
    fillsFrame: await fillsFrame(body),
  };
}

export async function addImage(
  productId: string,
  image: { key: string; width: number; height: number; fillsFrame: boolean },
  actor: StaffActor,
  now = new Date(),
) {
  return getDb().$transaction(async (tx) => {
    const p = await tx.product.findFirst({
      where: { id: productId, deletedAt: null },
      include: { _count: { select: { images: true } } },
    });
    if (!p) throw new AppError("NOT_FOUND", "No such product");
    if (p._count.images >= 12)
      throw new AppError("CONFLICT", "Too many images", { details: { issue: "too_many_images" } });
    const last = await tx.productImage.aggregate({
      where: { productId },
      _max: { sortOrder: true },
    });
    await tx.productImage.create({
      data: {
        productId,
        storageKey: image.key,
        width: image.width,
        height: image.height,
        fillsFrame: image.fillsFrame,
        altEn: p.titleEn,
        altAr: p.titleAr,
        sortOrder: (last._max.sortOrder ?? -1) + 1,
        createdAt: now,
      },
    });
    await recordAudit(
      tx,
      actor,
      {
        action: "product.image_added",
        entityType: "product",
        entityId: productId,
        label: p.titleEn,
      },
      now,
    );
  });
}

/** Saves the order, the texts and the removals of a product's images in one go. Files are left in storage. */
export async function saveImages(
  productId: string,
  images: readonly ProductImageInput[],
  actor: StaffActor,
  now = new Date(),
) {
  await getDb().$transaction(async (tx) => {
    const p = await tx.product.findFirst({
      where: { id: productId, deletedAt: null },
      include: { images: { select: { id: true } } },
    });
    if (!p) throw new AppError("NOT_FOUND", "No such product");
    const known = new Set(p.images.map((i) => i.id));
    if (images.some((i) => !known.has(i.id))) throw new AppError("CONFLICT", "Stale images");
    await tx.productImage.deleteMany({
      where: { productId, id: { notIn: images.map((i) => i.id) } },
    });
    for (const [sortOrder, { id, ...data }] of images.entries())
      await tx.productImage.update({ where: { id }, data: { ...data, sortOrder } });
    await recordAudit(
      tx,
      actor,
      {
        action: "product.images_changed",
        entityType: "product",
        entityId: productId,
        label: p.titleEn,
      },
      now,
    );
  });
}

export async function saveShowcase(input: ShowcaseInput, actor: StaffActor, now = new Date()) {
  const { id, productId, ...data } = input;
  await getDb().$transaction(async (tx) => {
    const p = await tx.product.findFirst({
      where: { id: productId, deletedAt: null },
      include: { showcaseBlocks: { select: { id: true, sortOrder: true } } },
    });
    if (!p || (id && !p.showcaseBlocks.some((b) => b.id === id)))
      throw new AppError("NOT_FOUND", "No such product");
    if (id) await tx.showcaseBlock.update({ where: { id }, data: { ...data, updatedAt: now } });
    else
      await tx.showcaseBlock.create({
        data: {
          ...data,
          productId,
          sortOrder: Math.max(-1, ...p.showcaseBlocks.map((b) => b.sortOrder)) + 1,
          createdAt: now,
          updatedAt: now,
        },
      });
    await recordAudit(
      tx,
      actor,
      {
        action: "product.showcase_changed",
        entityType: "product",
        entityId: productId,
        label: p.titleEn,
      },
      now,
    );
  });
}

export async function arrangeShowcase(
  productId: string,
  ids: string[],
  actor: StaffActor,
  now = new Date(),
) {
  await getDb().$transaction(async (tx) => {
    const p = await tx.product.findFirst({
      where: { id: productId, deletedAt: null },
      include: { showcaseBlocks: { select: { id: true } } },
    });
    if (!p) throw new AppError("NOT_FOUND", "No such product");
    const known = new Set(p.showcaseBlocks.map((b) => b.id));
    if (ids.some((i) => !known.has(i))) throw new AppError("CONFLICT", "Stale blocks");
    await tx.showcaseBlock.deleteMany({ where: { productId, id: { notIn: ids } } });
    for (const [sortOrder, id] of ids.entries())
      await tx.showcaseBlock.update({ where: { id }, data: { sortOrder } });
    await recordAudit(
      tx,
      actor,
      {
        action: "product.showcase_changed",
        entityType: "product",
        entityId: productId,
        label: p.titleEn,
      },
      now,
    );
  });
}

// --- CSV ---------------------------------------------------------------------------------------------------------

export async function exportProducts(): Promise<string> {
  const rows = await getDb().product.findMany({
    where: { deletedAt: null, type: "PHYSICAL" },
    orderBy: { sku: "asc" },
    include: {
      category: { select: { path: true } },
      brand: { select: { slug: true } },
      inventory: { select: { onHand: true } },
    },
  });
  return toCsv(
    PRODUCT_CSV_COLUMNS,
    rows.map((p) => [
      p.sku,
      p.titleEn,
      p.titleAr,
      p.category.path,
      p.brand?.slug ?? "",
      p.status,
      poundsText(p.price),
      poundsText(p.compareAtPrice),
      poundsText(p.cost),
      p.warrantyMonths,
      p.lowStockThreshold,
      p.inventory?.onHand ?? 0,
    ]),
  );
}

export type ImportPlan = {
  creates: number;
  updates: number;
  unchanged: number;
  errors: { line: number; sku: string; issue: string; column: string }[];
};

/**
 * Reads a product file. Known SKUs are updated with the columns that are present; new ones become drafts. `apply` false
 * only checks and counts. One bad line stops the whole import: a file is applied completely or not at all.
 */
export async function importProducts(
  text: string,
  apply: boolean,
  actor: StaffActor,
  now = new Date(),
): Promise<ImportPlan> {
  const { header, records } = csvRecords(text);
  const plan: ImportPlan = { creates: 0, updates: 0, unchanged: 0, errors: [] };
  if (!header.includes("sku") || records.length === 0)
    throw new AppError("BAD_REQUEST", "No sku column", { details: { issue: "csv_header" } });
  if (records.length > 2000)
    throw new AppError("BAD_REQUEST", "Too many rows", { details: { issue: "csv_rows" } });
  const db = getDb();
  const [products, categories, brands] = await Promise.all([
    db.product.findMany({ where: { deletedAt: null }, include: { inventory: true } }),
    db.category.findMany({ select: { id: true, path: true } }),
    db.brand.findMany({ select: { id: true, slug: true } }),
  ]);
  const bySku = new Map(products.map((p) => [p.sku, p]));
  const slugs = new Set(products.map((p) => p.slug));
  const catId = new Map(categories.map((c) => [c.path, c.id]));
  const brandId = new Map(brands.map((b) => [b.slug, b.id]));
  const seen = new Set<string>();
  const work: {
    id: string | null;
    data: Record<string, unknown>;
    stock: number | null;
    title: string;
  }[] = [];

  for (const [i, r] of records.entries()) {
    const line = i + 2;
    const fail = (column: string, issue: string) =>
      plan.errors.push({ line, sku: r.sku ?? "", column, issue });
    let sku = "";
    try {
      sku = normalizeSku(r.sku ?? "");
    } catch {
      fail("sku", "sku");
      continue;
    }
    if (seen.has(sku)) {
      fail("sku", "duplicate");
      continue;
    }
    seen.add(sku);
    const before = plan.errors.length;
    const current = bySku.get(sku);
    if (current?.type === "BUNDLE") {
      fail("sku", "is_bundle");
      continue;
    }
    const data: Record<string, unknown> = {};
    const given = (c: string) => header.includes(c) && (r[c] ?? "") !== "";
    if (given("title_en")) data.titleEn = r.title_en!.slice(0, 200);
    if (given("title_ar")) data.titleAr = r.title_ar!.slice(0, 200);
    if (given("category")) {
      const id = catId.get(r.category!);
      if (id) data.categoryId = id;
      else fail("category", "unknown_value");
    }
    if (given("brand")) {
      const id = brandId.get(r.brand!);
      if (id) data.brandId = id;
      else fail("brand", "unknown_value");
    }
    if (given("status")) {
      const s = PRODUCT_STATUSES.find((x) => x === r.status!.toUpperCase());
      if (s) data.status = s;
      else fail("status", "unknown_value");
    }
    for (const [column, key] of [
      ["price", "price"],
      ["compare_at_price", "compareAtPrice"],
      ["cost", "cost"],
    ] as const)
      if (header.includes(column)) {
        if (!r[column]) {
          if (current && column === "compare_at_price") data[key] = null;
          continue;
        }
        const n = parsePounds(r[column]!);
        if (n === null) fail(column, "amount");
        else data[key] = n;
      }
    for (const [column, key, max] of [
      ["warranty_months", "warrantyMonths", 240],
      ["low_stock_threshold", "lowStockThreshold", 10_000],
    ] as const)
      if (given(column)) {
        const n = Number(r[column]);
        if (Number.isInteger(n) && n >= 0 && n <= max) data[key] = n;
        else fail(column, "number");
      }
    let stock: number | null = null;
    if (given("stock")) {
      const n = Number(r.stock);
      if (Number.isInteger(n) && n >= 0 && n <= 1_000_000) stock = n;
      else fail("stock", "number");
    }
    const price = (data.price ?? current?.price ?? null) as number | null;
    const was = (
      data.compareAtPrice === undefined ? current?.compareAtPrice : data.compareAtPrice
    ) as number | null | undefined;
    if (was && price !== null && was <= price) fail("compare_at_price", "compare_at");
    if ((data.status ?? current?.status) === "ACTIVE" && price === null) fail("price", "required");
    if (!current) {
      for (const c of ["title_en", "title_ar", "category"]) if (!given(c)) fail(c, "required");
      if (plan.errors.length > before) continue;
      let slug = "";
      try {
        slug = slugify(String(data.titleEn));
      } catch {
        fail("title_en", "slug");
        continue;
      }
      while (slugs.has(slug))
        slug = `${slug.slice(0, 70)}-${sku
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .slice(-8)
          .replace(/^-|-$/g, "")}`;
      slugs.add(slug);
      work.push({
        id: null,
        data: { ...data, sku, slug, type: "PHYSICAL", status: data.status ?? "DRAFT", specs: {} },
        stock,
        title: String(data.titleEn),
      });
      plan.creates += 1;
      continue;
    }
    if (plan.errors.length > before) continue;
    const real = Object.fromEntries(
      Object.entries(data).filter(
        ([k, v]) => (current as unknown as Record<string, unknown>)[k] !== v,
      ),
    );
    const delta = stock === null ? 0 : stock - (current.inventory?.onHand ?? 0);
    if (Object.keys(real).length === 0 && delta === 0) {
      plan.unchanged += 1;
      continue;
    }
    work.push({ id: current.id, data: real, stock, title: current.titleEn });
    plan.updates += 1;
  }
  if (!apply || plan.errors.length > 0) return plan;
  await db.$transaction(
    async (tx) => {
      for (const w of work) {
        const id =
          w.id ??
          (
            await tx.product.create({
              data: {
                ...(w.data as unknown as Prisma.ProductUncheckedCreateInput),
                createdAt: now,
                updatedAt: now,
              },
            })
          ).id;
        if (w.id && Object.keys(w.data).length > 0)
          await tx.product.update({ where: { id }, data: { ...w.data, updatedAt: now } });
        if (!w.id)
          await tx.inventory.create({ data: { productId: id, onHand: 0, updatedAt: now } });
        if (w.stock !== null) {
          const have = (await tx.inventory.findUnique({ where: { productId: id } }))?.onHand ?? 0;
          if (w.stock !== have)
            await adjustStock(
              {
                productId: id,
                delta: w.stock - have,
                reason: "COUNT",
                note: "CSV",
                actorId: actor.id,
              },
              { tx, now },
            );
        }
      }
      await recordAudit(
        tx,
        actor,
        {
          action: "product.imported",
          entityType: "product",
          entityId: "csv",
          label: "CSV",
          details: { creates: plan.creates, updates: plan.updates },
        },
        now,
      );
    },
    { maxWait: 10_000, timeout: 120_000 },
  );
  return plan;
}
