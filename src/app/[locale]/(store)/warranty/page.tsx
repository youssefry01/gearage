import { LegalPage, legalMetadata } from "@/features/content/legal-page";

export const generateMetadata = legalMetadata("WARRANTY");

export default function Page({ params }: { params: Promise<{ locale: string }> }) {
  return <LegalPage type="WARRANTY" params={params} />;
}
