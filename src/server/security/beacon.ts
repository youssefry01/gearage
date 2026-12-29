import type { ZodType } from "zod";
import type { RateLimitPolicy } from "@/domain/rate-limit";
import { limitRequest } from "./rate-limit/http";

const MAX_BODY_BYTES = 512;
export const noContent = () =>
  new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });

/**
 * The first half of an endpoint that only counts something: same origin, few per address, small and well formed. Gives the
 * body, or the answer to send. What happened to a valid message is never said.
 */
export async function readBeacon<T>(
  request: Request,
  policy: RateLimitPolicy,
  schema: ZodType<T>,
): Promise<{ data: T } | { answer: Response }> {
  const origin = request.headers.get("origin");
  if (origin !== null && origin !== new URL(request.url).origin) return { answer: noContent() };
  const limited = await limitRequest(request, policy);
  if (limited) return { answer: limited };
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) return { answer: new Response(null, { status: 413 }) };
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    json = null;
  }
  return { data: schema.parse(json) };
}
