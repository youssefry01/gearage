import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import { getEnv } from "./src/lib/env";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

// A release with missing or unsafe settings must fail here, while the previous one stays online.
if (process.env.VERCEL_ENV === "production") getEnv();

/** Product images may live on another host (Supabase Storage). Only that host and folder may be resized. */
const storage = process.env.STORAGE_PUBLIC_BASE_URL;
const remotePatterns = storage?.startsWith("https://")
  ? [new URL(`${storage.replace(/\/+$/, "")}/**`)]
  : [];

/** For every answer. The Content Security Policy of pages is set in src/proxy.ts because it differs per page. */
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  },
  // Browsers ignore this over plain http, so local development is not affected.
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];

const nextConfig: NextConfig = {
  // Every picture on a page starts with this address, so the browser may know it too (the compare list checks against it).
  env: { NEXT_PUBLIC_PICTURES: storage?.startsWith("https://") ? storage.replace(/\/+$/, "") : "" },
  reactStrictMode: true,
  // Keeps `next dev` from writing files of its own into the project.
  agentRules: false,
  experimental: { agentUpgrade: false },
  poweredByHeader: false,
  // A cached page may be shown while a new one is made, but never when it is older than a day (ADR 0058).
  expireTime: 60 * 60 * 24,
  // Native addons must not be bundled: pg (optional native bindings) and the Argon2 binary (.node files).
  serverExternalPackages: ["pg", "@node-rs/argon2"],
  images: {
    remotePatterns,
    // Image keys change with their content, so a resized copy stays right for a month.
    minimumCacheTTL: 60 * 60 * 24 * 31,
    // Free hosting counts every size of every picture that is made. Fewer steps look the same and are made far less often.
    deviceSizes: [640, 828, 1200, 1920],
    imageSizes: [96, 256, 384],
  },
  headers: async () => [
    { source: "/:path*", headers: securityHeaders },
    {
      // Uploaded files and data are never pages: nothing in them may run, whatever they contain.
      source: "/:kind(uploads|api)/:path*",
      headers: [
        {
          key: "Content-Security-Policy",
          value: "default-src 'none'; style-src 'unsafe-inline'; sandbox",
        },
      ],
    },
  ],
};

export default withNextIntl(nextConfig);
