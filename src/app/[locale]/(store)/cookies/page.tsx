import { LegalPage, legalMetadata } from "@/features/content/legal-page";

export const generateMetadata = legalMetadata("COOKIES");

export default function Page({ params }: { params: Promise<{ locale: string }> }) {
  return <LegalPage type="COOKIES" params={params} />;
}
