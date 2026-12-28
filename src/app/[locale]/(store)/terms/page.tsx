import { LegalPage, legalMetadata } from "@/features/content/legal-page";

export const generateMetadata = legalMetadata("TERMS");

export default function Page({ params }: { params: Promise<{ locale: string }> }) {
  return <LegalPage type="TERMS" params={params} />;
}
