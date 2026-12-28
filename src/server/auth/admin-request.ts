import { getEnv } from "@/lib/env";
import { AppError } from "@/lib/errors";
import type { Capability } from "@/domain/staff";
import { getSession } from "@/server/auth/session";
import { requireCapability } from "@/server/services/staff.service";

/**
 * For admin route handlers (uploads, downloads). The session cookie is SameSite=Lax; a request that changes something
 * must also come from our own pages, which the browser states in `Origin`.
 */
export async function requireAdminRequest(request: Request, capability: Capability) {
  if (
    request.method !== "GET" &&
    request.headers.get("origin") !== new URL(getEnv().APP_URL).origin
  )
    throw new AppError("FORBIDDEN", "Wrong origin");
  return requireCapability(await getSession(), capability);
}
