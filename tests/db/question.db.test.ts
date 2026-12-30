import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { WAITING_MAX } from "@/domain/questions";
import { db, makeProduct, resetData } from "./helpers";

vi.mock("@/server/security/rate-limit/limiter", () => ({
  getLimiter: () => ({
    hit: async () => ({ allowed: true, retryAfterSec: 60, unavailable: false }),
  }),
}));
const svc = await import("@/server/services/question.service");

const NOW = new Date("2026-12-30T10:00:00Z");
const ACTOR = { id: randomUUID(), label: "Staff" };
async function makeUser(emailVerified = true) {
  const { id } = await db().user.create({
    data: {
      name: "Mona Hassan",
      email: `${randomUUID().slice(0, 8)}@example.test`,
      emailVerified,
      firstName: "Mona",
      lastName: "Hassan",
      phone: "+201012345678",
      termsAcceptedAt: NOW,
      termsVersion: "test",
      privacyAcceptedAt: NOW,
      privacyVersion: "test",
      createdAt: NOW,
      updatedAt: NOW,
    },
  });
  return { id, emailVerified };
}
const ask = (viewer: { id: string; emailVerified: boolean }, productId: string, n = 1) =>
  svc.askQuestion(viewer, { productId, question: `Does it fit my case ${n}?` }, "ar", NOW);
const waiting = async () => (await svc.listQuestions({})).rows;

beforeEach(resetData);

describe("questions about a product", () => {
  it("appear only with their answer, which also goes to the asker once, in their language", async () => {
    const [u, p] = [await makeUser(), await makeProduct()];
    await ask(u, p.id);
    expect(await svc.getQuestions(p.slug, p.id)).toEqual([]);
    const [q] = await waiting();
    await svc.answerQuestion(q!.id, "Yes, up to 330 mm.", ACTOR, NOW);
    expect(await svc.getQuestions(p.slug, p.id)).toEqual([
      {
        id: q!.id,
        question: "Does it fit my case 1?",
        answer: "Yes, up to 330 mm.",
        asker: "Mona H.",
        answeredAt: NOW.toISOString(),
      },
    ]);
    await svc.answerQuestion(q!.id, "Yes, up to 335 mm.", ACTOR, NOW);
    const mails = await db().emailOutbox.findMany({ where: { template: "question-answered" } });
    expect(mails).toHaveLength(1);
    expect(mails[0]).toMatchObject({ locale: "ar" });
    expect(await waiting()).toEqual([]);
  });

  it("need a proved email, a product on sale, and leave room for others", async () => {
    const [u, p] = [await makeUser(), await makeProduct()];
    await expect(ask(await makeUser(false), p.id)).rejects.toMatchObject({
      details: { issue: "email_unverified" },
    });
    const draft = await makeProduct({ status: "DRAFT" });
    await expect(ask(u, draft.id)).rejects.toMatchObject({ code: "NOT_FOUND" });
    const all = await Promise.allSettled(
      Array.from({ length: WAITING_MAX + 3 }, (_, i) => ask(u, p.id, i)),
    );
    expect(all.filter((r) => r.status === "fulfilled")).toHaveLength(WAITING_MAX);
  });

  it("can be hidden, before or after the answer, and shown again", async () => {
    const [u, p] = [await makeUser(), await makeProduct()];
    await ask(u, p.id);
    const [q] = await waiting();
    await svc.hideQuestion(q!.id, true, ACTOR, NOW);
    expect(await waiting()).toEqual([]);
    await svc.answerQuestion(q!.id, "Yes.", ACTOR, NOW);
    await svc.hideQuestion(q!.id, true, ACTOR, NOW);
    expect(await svc.getQuestions(p.slug, p.id)).toEqual([]);
    await svc.hideQuestion(q!.id, false, ACTOR, NOW);
    expect(await svc.getQuestions(p.slug, p.id)).toHaveLength(1);
  });
});
