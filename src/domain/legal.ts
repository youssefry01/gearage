/**
 * The version of a legal text a person accepts (HANDOFF section 15). ONE function, so an order records the version
 * through a single door. Today it is backed by the constants in `domain/auth` (the same ones registration records);
 * when the legal-documents data model exists (M11) only this function's source changes, never its callers.
 */
import { CONSENT_VERSIONS } from "./auth";

export type LegalDocumentKind = "terms" | "privacy";

export function currentLegalVersion(kind: LegalDocumentKind): string {
  return CONSENT_VERSIONS[kind];
}
