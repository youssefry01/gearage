# Images and brand assets

## What the demo uses

All product, category, brand and showcase images in the seed are **generated SVG placeholders** (`prisma/seed/placeholders/`).
They are simple grey line drawings on white, labelled "Illustration", and show no real product, photo, trade dress or
manufacturer logo. Brand tiles are plain text wordmarks. After a change to the drawings, `npm run hosting -- pictures drawings`
brings them to a hosted store.

**Brand marks** on the home page come from [Simple Icons](https://simpleicons.org) 16.42.0 (CC0), kept as plain paths in
`src/config/brand-logos.ts` and drawn in one color beside the name. CC0 covers the drawing, not the trademark: they only say whose
products are sold. Brands without a mark there show their initial.

**No product has a photo at the moment.** Nine openly licensed snapshots were used for a day and taken out: next to drawn
placeholders they looked uneven. `prisma/seed/data/photos.ts` stays ready for licensed product pictures.

**The hosted demo shows official pictures for 37 products**, from [Open Icecat](https://icecat.com/structured-data-content-users/),
the free part of a catalogue shops take manufacturer data from. `scripts/lib/icecat.ts` lists the products and part numbers;
the pictures themselves are **never in this repository**.

- `npm run hosting -- pictures` fetches all open pictures of these products (at most 12 each) with your own free account
  (`ICECAT_USERNAME` in `.env.hosting`) into the store's storage, and `npm run hosting -- pictures remove` takes them out again.
  Products whose pictures or showcase staff changed are left alone. It can be stopped and repeated at any time.
- The same command writes the descriptions of `prisma/seed/data/descriptions.ts` where a product has none, and removes the sample
  showcase blocks of the seed. The words are the store's own: makers' texts did not always match the version sold here.
- `scripts/lib/product-sheets.ts` puts open pictures of single features beside such words, for products that have good ones. Pictures
  are named by Icecat's own number. Banners from a maker's website are **not** open and must not be copied; with a maker's permission,
  staff can build the same kind of sheet in the product editor (picture-and-text blocks).
- Icecat's [Open Content License](https://iceclog.com/open-content-license/) asks for its notice next to every copy: it is
  under each picture, and the About page adds the warranty text and the licence. Pictures are made smaller, and trimmed for a sheet;
  nothing in them is changed.
- Permissions can be withdrawn or limited by a brand, and brands may reserve pictures: those are skipped. The licence says
  nothing about demo stores, and asks that works made from its content share its terms. Have it checked before selling for real.
- Never use these pictures to train or feed image generators: that ends the licence.

## Real product images

Real images come from one of two places: **official brand or distributor media kits, used with permission**, or **openly
licensed photos** whose licence allows both selling and changing (CC0, public domain, CC BY, CC BY-SA, Free Art License; never
"NC" or "ND"). Do not scrape retailer or manufacturer sites and do not hotlink. An open photo must show the exact model: a
similar version shows shoppers something they will not receive. Doubt a file that looks like a studio picture uploaded as
"own work". For each image keep the permission with it:

- The product editor has **Photo credit** under each picture: name, source, licence and its link. It is shown to shoppers.
- The showcase block has **credit/source** and **license/permission note** fields; fill both when you add official content.
- Prefer assets the manufacturer explicitly offers for resellers (press kits, partner portals). Read the terms: many allow
  resale listings but not editing, cropping logos off, or reuse in advertising.
- Keep the original file or its licence email so you can prove permission.

## How images are stored

Images are uploaded to **our own storage** through the storage provider interface (`src/server/storage`): local disk in
development, Supabase Storage or Cloudinary (free tiers) in production. Product pages render them with `next/image` (optimized,
lazy-loaded, with `sizes`) and localized alt text. Uploads are validated (type sniffing, size and pixel limits) and re-encoded;
SVG uploads are refused for admins. The seed is the **only** writer of SVG, through an explicit `allowSvg` option, because
SVGs can carry scripts. Plain SVGs shown through `<img>` cannot run them, but they also bypass `next/image` optimization; real
photos will be raster and optimized.

## Swapping placeholders for real images

1. Upload in the product editor or write the file with the storage provider.
2. Replace the product's image rows (`ProductImage.storageKey`) and alt texts. The placeholders live under the `seed/` key prefix,
   so they are easy to find and delete.
3. Re-running `npm run db:seed` restores placeholders for seeded products (it owns their image rows); remove a product from the
   seed data or stop seeding once you manage the catalog yourself.

## Brand assets

The logo files in `public/brand/` and their derivatives are documented in [BRAND.md](BRAND.md).
