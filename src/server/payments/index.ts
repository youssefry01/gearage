import type { PaymentProviderName } from "@/domain/payment";
import { paymobKeyMode } from "@/domain/paymob-mode";
import { getEnv, resolvePaymentProvider } from "@/lib/env";
import { createMockProvider } from "./mock";
import { createPaymobProvider } from "./paymob";
import type { PaymentProvider } from "./provider";

export type {
  PaymentProvider,
  SessionRequest,
  SessionResult,
  WebhookInput,
  WebhookParse,
} from "./provider";

/** Card payment is on only when a gateway is configured (or test mode selects the mock). Cash on Delivery needs none. */
export function cardPaymentsEnabled(): boolean {
  return resolvePaymentProvider(getEnv()) !== "none";
}

/** True when shoppers reach Paymob's test pages, where only its published test cards work and no money moves. */
export function cardPaymentsInTestMode(): boolean {
  const env = getEnv();
  return (
    resolvePaymentProvider(env) === "paymob" && paymobKeyMode(env.PAYMOB_PUBLIC_KEY) === "test"
  );
}

/** The configured gateway, or null when card payment is off. The environment checks guarantee Paymob's keys exist. */
export function getPaymentProvider(): PaymentProvider | null {
  const env = getEnv();
  const name = resolvePaymentProvider(env);
  if (name === "mock")
    return createMockProvider({ authSecret: env.AUTH_SECRET, appUrl: env.APP_URL });
  if (name === "paymob") {
    if (
      !env.PAYMOB_SECRET_KEY ||
      !env.PAYMOB_PUBLIC_KEY ||
      !env.PAYMOB_HMAC_SECRET ||
      !env.PAYMOB_INTEGRATION_ID
    )
      throw new Error("Paymob is selected but its keys are missing");
    return createPaymobProvider({
      secretKey: env.PAYMOB_SECRET_KEY,
      publicKey: env.PAYMOB_PUBLIC_KEY,
      hmacSecret: env.PAYMOB_HMAC_SECRET,
      integrationId: env.PAYMOB_INTEGRATION_ID,
      baseUrl: env.PAYMOB_BASE_URL,
    });
  }
  return null;
}

/** The provider for a webhook path segment, only when it is the configured one (anything else is a 404). */
export function providerForWebhook(segment: string): PaymentProvider | null {
  const provider = getPaymentProvider();
  return provider && provider.name === (segment as PaymentProviderName) ? provider : null;
}
