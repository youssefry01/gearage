import { LegalPage, legalMetadata } from "@/features/content/legal-page";

export const generateMetadata = legalMetadata("RETURNS");

export default function Page({ params }: { params: Promise<{ locale: string }> }) {
  return <LegalPage type="RETURNS" params={params} />;
}
