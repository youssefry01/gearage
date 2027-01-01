# Changelog

What each milestone added, newest first. The milestones are listed in [HANDOFF.md](HANDOFF.md#2-milestones), the reasons behind a decision in the [ADRs](docs/adr).

## M16 — Protection, more products and live orders (2027-01-01)

- **Order pages update by themselves:** the overview, orders and returns in the back office, and an order on its way for the customer. They never move while somebody is using them, and a Live button pauses them (ADR 0067).
- **Sign-ups** are limited for the whole store, not only per connection, and half of the daily emails are kept for customers (ADR 0063).
- **Unpaid orders** of new customers have limits: how many at a time, up to which amount, and how many in an hour for the whole store. Customers who bought before hardly notice.
- **Under attack:** one switch in Settings. You get an email when a limit is reached.
- **Cleaning up:** select fake orders, cancel them together without sending emails, and stop those accounts from ordering.
- **Owner:** one administrator nobody else can change, remove or lock out, and who alone adds and removes administrators. A table on the Staff page shows what each role can do (ADR 0064).
- **Fixed questions on product pages:** answers the store wrote, chosen in the back office with one tick, with their own set for gift cards. Customers no longer ask in public (ADR 0065).
- **15 more Redragon products:** mice, headsets, keyboards, a microphone, a webcam and a mouse pad, at the prices Egyptian shops ask. `npm run hosting -- products` adds new sample products to a running store.
- **Search results open in a new tab** with a middle click, Ctrl or Cmd, and from the browser's menu, like any link.
- **Controllers:** a category of their own with 13 models for PlayStation, Xbox, PC and phones, and filters for what they work with.
- **15 more products:** processors, a graphics card, memory, storage, a motherboard, cases, cooling, a power supply, a monitor, mice and headsets.
- **Extras in the PC Builder:** monitor, keyboard, mouse and headset in one line that folds out (ADR 0066).
- **Without your phone:** the back office opens with a recovery code too, the sign-in page says so, and **Your sign-in** gives new codes and moves the code app to a new phone (ADR 0068).
- **Keyboard:** closing the list of parts in the PC Builder, or the window before a gift card code, returns to the button that opened it.
- **Official pictures** for the Lenovo LOQ 15IRX9 and eight of the new products.
- **Bot check** by Cloudflare on the sign-up form, when its free keys are set.

## M15 — Speed gift cards and questions (2026-12-30)

- **Faster pages:** what categories and products read from the database is kept in a shared cache, and a change shows at once (ADR 0058).
- **Gift cards** (ADR 0059) for Valorant, League of Legends, Riot Games, Steam, Roblox and PlayStation, with a choice of region and amount. Paid orders get their codes at once, in the order's page and never by email.
- **What a card gives:** Valorant Points, Riot Points and Robux are in the name, on the picture and next to the price. Staff can change the numbers per card (ADR 0062).
- **Global cards:** Roblox in dollars, with the Robux by region of the account, Roblox in Robux, and Steam in dollars.
- **Current prices:** products, bundles and gift cards follow what Egyptian shops asked at the end of December 2026. The invented "was" prices are gone: the deals are the bundles until there is a real sale.
- **Codes in the back office:** upload a list with a reference for each, see what is left, withdraw one, and get a warning when a card runs out. Codes are encrypted and every look is written down.
- **When a code does not work:** the buyer reports it from the order with a recording, and staff send another code, the money or an answer.
- **Payment methods** can be switched off and on. Transfers (InstaPay, wallet, bank) are new: staff confirm the money and the order goes on by itself.
- **Daily limit** for codes per person, and larger orders can wait for a look.
- **Questions on product pages** (ADR 0061): customers ask, staff answer in the back office, and both appear on the page and by email.
- **Ready for more languages:** a new one is an entry in a list and a file of translations (ADR 0060).

## M14 — New look (2026-12-29)

- **Calmer and smaller** (ADR 0052): black, white and grey, with orange kept for the logo, the cart count and the running slide. Discounts are black tags. Text, pictures and page width are sized for a normal desktop screen instead of filling it.
- **Home page:** a slider with a pause button, categories as icons, five products per row and brands with their marks.
- **Cart preview:** pointing at the cart shows what is in it, with links to the cart and the checkout. Quantities can be changed and products removed right there.
- **Quantity** is one control everywhere: minus, a number that can also be typed, and plus. Product cards have it too, next to "Add".
- **Sections** are easy to tell apart: open rows and flat blocks take turns, on the home page and on product pages.
- **The slider** has no end in either direction, and can be pulled with the mouse as well as swiped.
- **Buttons, menus, tabs and status labels** have one modern style in the store and the back office.
- **Product page in tabs:** Description, Specifications and Reviews (and what a bundle contains), with a bar that stays in view. Links to the reviews open the right tab, and a product nobody described starts with its specifications.
- **Gallery:** several pictures to swipe or pull with the mouse, round and round, a strip of small ones, and a large view that opens by pressing the picture, with the same strip.
- **Descriptions** in both languages for 36 more products, with lists and small headings, and feature sheets for three products.
- **Product page:** a smaller picture, one clear button, and one full-width panel when there are no reviews yet. A bundle shows the photos of its parts.
- **Empty pages, errors and "not found"** share one centred design.
- **Reviews** are written by customers who received the product (ADR 0054). Everyone else reads when they can write one.
- **Account menu:** My account, Orders and Sign out, plus the back office for an administrator. The rest are tabs of the account pages.
- **Light and dark** fade into each other.
- **Product editor:** a preview of the long description, a button that makes a picture the main one, a choice between space around a picture and edge to edge, and small pictures in the showcase. A new picture no longer discards what was typed but not saved.
- **Shop similar:** a product's key specifications and tags open the products that share them (ADR 0056).
- **Pausing orders** for one product, many, or the whole store, with a message of the owner's own (ADR 0055).
- **Search engines:** the sitemap tells when products changed and lists their photos, large picture previews are allowed, shared links show the product, and Settings has a place for Google's ownership code.
- **Visitors** in the back office: people per day, where they come from, the most viewed pages and searches that found nothing. Counted without cookies (ADR 0057).
- **The wishlist heart** answers a press with a small jump and a ring.
- **Drawn placeholders** are quiet lines on white, so they sit next to real photos.
- **Fixed:** the comparison bar showed no pictures on the hosted store, and ten pages had the home page's title in search results.
- **Fixed:** swiping back on the first product picture left the page, saving a product without a price failed without saying why, and importing official pictures again would have undone changes made in the back office.
- **Fixed:** many boxes had square corners because their style did not exist, the agreement sentence at checkout broke into columns, and the review summary showed more filled stars than the rating.

## M13 — Hardening (2026-12-28)

- **Content Security Policy.** Account, checkout and admin pages trust only scripts with that answer's nonce. Cached public pages allow no script, frame or picture from an origin that is not listed. Plus HSTS, frame, referrer and permission headers (ADR 0049).
- **Error reporting** to Sentry without an SDK, off unless `SENTRY_DSN` is set, with addresses and long numbers removed.
- **Statistics** (Vercel Web Analytics) load only when switched on and after the visitor agreed.
- **Product pictures in Supabase Storage** for hosts with a read-only disk (ADR 0048), checked at startup. `npm run db:seed:demo` fills an empty hosted database with the sample catalog.
- **Product feed** for Google Merchant Center in both languages, an app manifest, and swipeable product rows on the home page.
- **Shopping flow** (ADR 0050): add to the cart from any product card, a small panel that confirms it, and a buy bar on phones.
- **Home page:** products with a photo come first in every row (each row still shows the same products), and a PC bundle is shown by the photos of its parts.
- **Official product pictures** for 37 products on the hosted demo, from Open Icecat, with its notice under each one (`npm run hosting -- pictures`). They are not part of this repository.
- **Picture credits:** the product page names the owner, the source and the licence of a picture, and the product editor has fields for them. The catalog itself uses drawn placeholders again.
- **Quieter header:** one link to the other language and one icon for the theme.
- **Online as a demo** at [gearage-store.vercel.app](https://gearage-store.vercel.app). A release with a wrong database or picture address is stopped before it is built.
- **Fixed:** the refund form refused the payment service's own reference when it contained a long number.
- **Clearer for visitors:** the Deals page is called Deals, the store's first information line also shows on phones, filter and sort share one row there, and the contact page only lists other ways to reach the store when there are any.
- **Jobs no longer wait for an outside schedule:** visits start overdue ones, and an unpaid order whose time is up is closed when it is opened (ADR 0007).
- **Card refunds record themselves** (ADR 0051): a refund made in Paymob closes the order and emails the customer. Anything unclear is shown to staff with the amount filled in.
- **Paymob test mode,** proven with a real test payment on the hosted demo: the checkout says when no real money moves and which test card works. Test and live keys cannot be mixed, and live keys are refused while the catalog is a demo.
- **Guided hosting:** `npm run hosting` prepares the settings, checks the accounts, creates the tables and the picture bucket, and names the first administrator. Connections to Supabase are encrypted and verified, and its public data API is shut out of the tables.
- Dependency updates are proposed monthly.

## M12 — Trust pages (2026-12-28)

- Terms, privacy, cookies, returns, shipping and warranty pages; contact form; questions and answers; about; branches with opening hours and a map that loads only when asked; newsletter with confirmation by email.
- **Serial numbers** per unit on an order, found by search, and the end of the warranty on the customer's order page.
- Every "coming soon" page is gone: each link in the store leads to a real page.

## M11 — Running the store (2026-12-28)

- Back office screens for promo codes, shipping zones, customers, reviews, messages, newsletter, branches, questions, store settings, staff and the activity log.
- **Versioned legal texts** (ADR 0047): drafts, a comparison with the live text, preview, scheduled publishing, and versions the database refuses to change. Every new version of the terms or the privacy policy asks customers to agree again; an important one is announced by email two weeks ahead. Each agreement is stored with a hash of the text.
- Contact messages, newsletter and agreements are part of the data export and of account deletion.

## M10 — Catalog and PC Builder (2026-12-28)

- Products, bundles with live price and margin, pictures (re-encoded on upload), showcase blocks, categories with their specs, brands, tags, and CSV import with a check before anything is saved. Renamed products redirect from their old address.
- **PC Builder:** choose parts and see at once whether they fit. The build lives in the address, so it can be shared, and goes into the cart in one step. Product and bundle pages open it with their parts chosen.

## M9 — Back office (2026-12-28)

- Roles, sign-in in two steps with a code app and recovery codes, and an activity log that cannot be edited (ADR 0046).
- Orders from new to delivered with tracking, cancellation, refused parcels, returns, refunds, packing slips, stock counts with reasons, a daily low stock email and an overview with sales.

## M8 — After the order (2026-12-13 to 2026-12-27)

- **Reviews** with stars, a "verified purchase" badge, helpful votes and a rating summary (ADR 0039). Ratings on every product card, a "Top rated" sort and a "4 stars and up" filter (ADR 0040).
- **Wishlist** and **back-in-stock emails**, sent once per request (ADR 0042).
- **Notification choices** with a history of every change, and an email when an order is cancelled (ADR 0041).
- **Your data:** export as a file, and account deletion (ADR 0043).
- **Returns and refunds** per part, 14 days for a change of mind and 30 for a fault. A paid order can be cancelled while it waits (ADR 0044).
- **Invoices and credit notes** in both languages, printed or saved as PDF from the browser (ADR 0045).
- **Fixed:** signing in with a filled guest cart could show an empty cart until the page was loaded again.

## M7 — Card payments and status (2026-12-05 to 2026-12-13)

- **Card payment** through Paymob, with a stand-in gateway for development. Only a signed message from the gateway marks an order as paid; late, double and after-cancel payments each have a defined outcome (ADR 0036).
- Paying at checkout, coming back from the gateway, and "Pay now" on a waiting order (ADR 0037).
- **Status page** for the website, ordering, store data, email and payments (ADR 0038).

## M6 — Cart, checkout and orders (2026-11-26 to 2026-12-05)

- **Shipping zones** by governorate, with a fee, an estimate and a free-delivery threshold (ADR 0030).
- **Cart** in the browser for guests and in the account when signed in, merged at sign-in, with notes when a price or the stock changed (ADR 0031).
- **Promo codes** in percent or a fixed amount, with limits, dates and categories (ADR 0032).
- **Cash on Delivery checkout** in one transaction: price, stock, promo and delivery are settled together or not at all (ADR 0033, 0034), and a confirmation email.
- **Order pages** with a timeline, tracking and cancellation (ADR 0035).

## M5 — Accounts (2026-10-30 to 2026-11-17)

- **Sign-up and sign-in** with an emailed code, a lockout that grows with wrong tries, and password reset by link. No answer tells whether an address has an account (ADR 0024).
- **Groundwork:** password hashing with a pepper (ADR 0003), rate limits (ADR 0021), an email outbox with retries (ADR 0022) and anonymous product view counts (ADR 0023).
- **Account area:** profile, password, signed-in devices and security activity (ADR 0025), a header menu on pages that stay cached (ADR 0028) and an address book (ADR 0029).
- **Changing the email address** needs the password and a code, tells the old address (ADR 0026), and can be undone for 7 days (ADR 0027).

## M4 — Search and discovery

- Full-text and typo-tolerant search in English and Arabic with synonyms and suggestions (ADR 0019).
- Comparison of up to four products and a recently viewed shelf (ADR 0020).

## M3 — Browsing

- Category pages with filters from each category's specs (ADR 0016), the home page (ADR 0018), product and bundle pages with gallery, showcase and structured data (ADR 0017).

## M2 — Catalog

- Schema, prices and stock with row locks, bundles whose price and stock are derived from their parts (ADR 0008, 0010, 0014), compatibility rules, and an idempotent seed with drawn placeholders (ADR 0015).

## M1 — Foundations

- Next.js, TypeScript, PostgreSQL, tests and CI; design tokens, light and dark themes, English and Arabic; header, footer, menus and cookie choice (ADR 0001, 0006, 0012).
