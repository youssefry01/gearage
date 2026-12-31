import { randomBytes } from "node:crypto";
import type { z } from "zod";
import { adminRoutes } from "@/config/admin-routes";
import { policies } from "@/domain/rate-limit";
import type { contactSchema } from "@/domain/store-content";
import type { Locale } from "@/i18n/locales";
import { AppError } from "@/lib/errors";
import { getEnv } from "@/lib/env";
import { logger } from "@/lib/logger";
import { getDb } from "@/server/db";
import { hmacHex } from "@/server/security/keys";
import { dispatchAfterResponse } from "@/server/services/after-response";
import { enqueueEmail } from "@/server/services/email.service";
import { enforceLimit } from "@/server/services/enforce-limit";
import { mayMailStranger, takeStrangerMail } from "@/server/services/protection.service";
import { getContactSettings } from "@/server/services/store-settings.service";

const site = () => getEnv().APP_URL.replace(/\/+$/, "");

/** Where the store reads its mail: the address in the settings, else the reply address of the emails it sends. */
export async function storeMailbox(): Promise<string | null> {
  const env = getEnv();
  return (await getContactSettings()).email ?? env.EMAIL_REPLY_TO ?? env.EMAIL_FROM ?? null;
}

/**
 * Stores a message and answers with its number. The sender gets a receipt and the store a copy. A filled-in hidden field
 * means a robot: it is told "thank you" and nothing happens.
 */
export async function sendContactMessage(
  input: z.output<typeof contactSchema>,
  now = new Date(),
): Promise<{ number: number | null }> {
  const { website, ...data } = input;
  if (website) {
    logger.info("contact_robot_dropped");
    return { number: null };
  }
  await enforceLimit(policies.contactEmail, data.email);
  // During an attack the message is still taken and waits under Messages; only its two emails are left out (ADR 0063).
  const mail = await mayMailStranger();
  const to = await storeMailbox();
  const { number, ids } = await getDb().$transaction(async (tx) => {
    const m = await tx.contactMessage.create({ data: { ...data, createdAt: now, updatedAt: now } });
    if (!mail) return { number: m.number, ids: [] };
    const sent = [
      await enqueueEmail(
        {
          template: "contact-received",
          to: data.email,
          locale: data.locale,
          payload: { number: m.number, name: data.name },
        },
        { db: tx, now },
      ),
    ];
    if (to)
      sent.push(
        await enqueueEmail(
          {
            template: "contact-notify",
            to,
            locale: "en",
            payload: {
              number: m.number,
              name: data.name,
              email: data.email,
              topic: data.topic,
              body: data.body,
              adminUrl: `${site()}/en${adminRoutes.message(m.number)}`,
            },
          },
          { db: tx, now },
        ),
      );
    return { number: m.number, ids: sent };
  });
  dispatchAfterResponse(ids);
  return { number };
}

// --- Newsletter (double opt-in) --------------------------------------------------------------------------------------

const tokenHash = (token: string) => hmacHex("newsletter", token);

/** Always gives the same answer, so nobody can learn who is on the list. Only a confirmed address is ever written to. */
export async function subscribe(rawEmail: string, locale: Locale, now = new Date()): Promise<void> {
  const email = rawEmail.trim().toLowerCase();
  await enforceLimit(policies.newsletterEmail, email);
  await takeStrangerMail();
  const id = await getDb().$transaction(async (tx) => {
    const known = await tx.newsletterSubscriber.findUnique({ where: { email } });
    if (known?.status === "CONFIRMED") return null;
    const token = randomBytes(24).toString("base64url");
    const data = {
      locale,
      status: "PENDING" as const,
      tokenHash: tokenHash(token),
      createdAt: now,
      confirmedAt: null,
      unsubscribedAt: null,
    };
    await tx.newsletterSubscriber.upsert({
      where: { email },
      create: { email, ...data },
      update: data,
    });
    return enqueueEmail(
      {
        template: "newsletter-confirm",
        to: email,
        locale,
        payload: { confirmUrl: `${site()}/${locale}/newsletter#token=${token}` },
      },
      { db: tx, now },
    );
  });
  if (id) dispatchAfterResponse([id]);
}

/** The link's page sends the token by POST, so a mail scanner that opens links confirms nothing. */
export async function useNewsletterToken(
  token: string,
  action: "confirm" | "unsubscribe",
  now = new Date(),
): Promise<void> {
  const where = { tokenHash: tokenHash(token) };
  const row = token.length > 100 ? null : await getDb().newsletterSubscriber.findUnique({ where });
  if (!row) throw new AppError("NOT_FOUND", "Unknown link", { details: { issue: "link_unknown" } });
  if (action === "confirm" && row.status === "PENDING")
    await getDb().newsletterSubscriber.update({
      where,
      data: { status: "CONFIRMED", confirmedAt: now },
    });
  if (action === "unsubscribe" && row.status !== "UNSUBSCRIBED")
    await getDb().newsletterSubscriber.update({
      where,
      data: { status: "UNSUBSCRIBED", unsubscribedAt: now },
    });
}

/**
 * Keeps what the privacy policy promises: sign-ups never confirmed go after a month, unsubscribed ones after a year and
 * closed messages after two years.
 */
export async function pruneContactData(now = new Date()): Promise<void> {
  const ago = (days: number) => new Date(now.getTime() - days * 86_400_000);
  await getDb().newsletterSubscriber.deleteMany({
    where: {
      OR: [
        { status: "PENDING", createdAt: { lt: ago(30) } },
        { status: "UNSUBSCRIBED", unsubscribedAt: { lt: ago(365) } },
      ],
    },
  });
  await getDb().contactMessage.deleteMany({
    where: { status: "CLOSED", createdAt: { lt: ago(730) } },
  });
}
