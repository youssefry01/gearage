import { LegalPage, legalMetadata } from "@/features/content/legal-page";

export const generateMetadata = legalMetadata("SHIPPING");

export default function Page({ params }: { params: Promise<{ locale: string }> }) {
  return <LegalPage type="SHIPPING" params={params} />;
}
