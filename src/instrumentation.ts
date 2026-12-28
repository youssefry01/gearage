import type { Instrumentation } from "next";

export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { validateEnvAtBoot } = await import("@/lib/env");
  validateEnvAtBoot();
  if (process.env.SENTRY_DSN && process.env.TEST_MODE !== "1") {
    const { setErrorSink } = await import("@/lib/logger");
    const { createReporter } = await import("@/server/monitoring/sentry");
    setErrorSink(createReporter(process.env.SENTRY_DSN));
  }
}

/** Errors while rendering a page (route handlers and actions log their own). The address is left out: it can name an order. */
export const onRequestError: Instrumentation.onRequestError = async (err, request, context) => {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { logger } = await import("@/lib/logger");
  logger.error("render_failed", {
    err,
    method: request.method,
    route: context.routePath,
    type: context.routeType,
    digest: (err as { digest?: string }).digest,
  });
};
