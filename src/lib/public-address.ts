/**
 * The store's own address: APP_URL, or on Vercel the project's main domain when APP_URL is left out (Vercel sets it, and
 * it follows the domain if one is added later).
 */
export function publicAddress(source: NodeJS.ProcessEnv = process.env): string | undefined {
  const chosen = source.APP_URL?.trim();
  if (chosen) return chosen;
  const host = source.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  return host ? `https://${host}` : undefined;
}
