import { locales } from "@/i18n/locales";
import { isDemoCatalog } from "@/lib/demo-catalog";
import { handle } from "@/lib/api-response";
import { AppError } from "@/lib/errors";
import { buildProductFeed } from "@/server/services/feed.service";

export const dynamic = "force-dynamic";

/**
 * /feeds/google-en.xml and /feeds/google-ar.xml for Google Merchant Center and similar. While the catalog is sample data
 * there is no feed: made-up prices must never be published as offers. A CDN keeps an answer for an hour.
 */
export const GET = handle(
  async (_request: Request, { params }: { params: Promise<{ file: string }> }) => {
    const { file } = await params;
    const locale = locales.find((l) => file === `google-${l}.xml`);
    if (!locale || isDemoCatalog()) throw new AppError("NOT_FOUND", "No such feed");
    return new Response(await buildProductFeed(locale), {
      headers: {
        "content-type": "application/xml; charset=utf-8",
        "cache-control": "public, max-age=300, s-maxage=3600",
      },
    });
  },
);
