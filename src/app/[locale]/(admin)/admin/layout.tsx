import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";

/** Never indexed, never cached: every page below reads the session. */
export const metadata: Metadata = { robots: { index: false, follow: false } };

/** Adds the admin texts, which the store's pages never download. */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { Admin, Common, Auth, Pagination } = await getMessages();
  return (
    <NextIntlClientProvider messages={{ Admin, Common, Auth, Pagination }}>
      {children}
    </NextIntlClientProvider>
  );
}
