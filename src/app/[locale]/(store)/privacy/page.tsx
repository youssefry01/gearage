import { LegalPage, legalMetadata } from "@/features/content/legal-page";

export const generateMetadata = legalMetadata("PRIVACY");

export default function Page({ params }: { params: Promise<{ locale: string }> }) {
  return <LegalPage type="PRIVACY" params={params} />;
}
