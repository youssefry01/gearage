/**
 * Staff tasks from a terminal (ADR 0044, 0046): the first admin, and a way to work when the site is down. The admin area
 * does the same things with an audit trail. Run on a trusted machine only: whoever
 * can read DATABASE_URL can already do all of this.
 *
 *   npm run ops -- returns [all]
 *   npm run ops -- return approve 3
 *   npm run ops -- return reject 3 --note "The seal was broken"
 *   npm run ops -- return receive 3 [--restock | --no-restock]
 *   npm run ops -- owed
 *   npm run ops -- refund 100004 --amount 1234.50 --method bank_transfer --ref TRX-991 [--return 3]
 *   npm run ops -- order 100004 delivered          (confirmed | packed | shipped | delivered)
 *   npm run ops -- order 100004 shipped --carrier Bosta --tracking 123456
 *   npm run ops -- staff grant you@example.com admin     (admin | staff | none; the account must exist and be verified)
 *   npm run ops -- staff owner you@example.com           (the one administrator nobody else can change; ADR 0064)
 *   npm run ops -- staff reset you@example.com           (phone and recovery codes lost: a new code app at the next sign-in)
 *   npm run ops -- staff list
 *   npm run ops -- seller show
 *   npm run ops -- seller set seller.json          (who invoices are from; see docs/adr/0045)
 *
 * A database that is not on this machine needs --production as well.
 */
import { readFileSync } from "node:fs";
import { config as loadEnv } from "dotenv";
import { hostOf, isLocalHost } from "../prisma/guard";
import { formatPrice } from "@/domain/money";
import { RETURN_STATUSES } from "@/domain/returns";
import { dispatchEmail } from "@/server/services/email.service";
import { COMMAND_LINE } from "@/domain/staff";
import * as staff from "@/server/services/return-staff.service";
import { readSeller, saveSeller } from "@/server/services/seller.service";
import {
  listStaff,
  makeOwner,
  resetAuthenticator,
  setStaffRole,
} from "@/server/services/staff.service";
import { parseArgs, parseEgp, parseNumber } from "./lib/ops-args";

loadEnv({ quiet: true });

const money = (n: number) => formatPrice(n, "en");

async function run(): Promise<string[]> {
  const { words, flags } = parseArgs(process.argv.slice(2));
  const host = hostOf(process.env.DATABASE_URL ?? "");
  if ((host === null || !isLocalHost(host)) && !flags.has("production"))
    throw new Error(`DATABASE_URL is not on this machine (${host ?? "unset"}). Add --production.`);
  const [command, a, b] = words;
  const text = (name: string) => {
    const value = flags.get(name);
    return typeof value === "string" ? value : undefined;
  };

  if (command === "returns") {
    const rows = await staff.listReturns(a === "all" ? RETURN_STATUSES : ["REQUESTED", "APPROVED"]);
    for (const r of rows)
      console.log(
        `#${r.number}  ${r.status.padEnd(9)} ${r.reason.padEnd(14)} order ${r.order.number} (${r.order.paymentMethod})  ${money(r.itemsRefund + r.shippingRefund)}`,
      );
    console.log(`${rows.length} return(s).`);
    return [];
  }
  if (command === "return" && (a === "approve" || a === "reject")) {
    const n = parseNumber(b, "return");
    const done = await staff.decideReturn(n, a, text("note") ?? null);
    console.log(`Return ${n}: ${a === "approve" ? "approved" : "rejected"}.`);
    return done.emailIds;
  }
  if (command === "return" && a === "receive") {
    const n = parseNumber(b, "return");
    const restock = flags.has("restock") ? true : flags.has("no-restock") ? false : undefined;
    const done = await staff.receiveReturn(n, { restock });
    console.log(
      `Return ${n}: received, ${done.restocked ? "units back in stock" : "not restocked"}. Owed on the order: ${money(done.owed)}.`,
    );
    return done.emailIds;
  }
  if (command === "owed") {
    const rows = await staff.listOwed();
    for (const r of rows) console.log(`order ${r.number} (${r.method})  ${money(r.owed)}`);
    console.log(`${rows.length} order(s) owed money.`);
    return [];
  }
  if (command === "refund") {
    const orderNumber = parseNumber(a, "order");
    const done = await staff.recordRefund({
      orderNumber,
      returnNumber: text("return") ? parseNumber(text("return"), "return") : null,
      amount: parseEgp(text("amount") ?? ""),
      method: (text("method") ?? "").toUpperCase() as staff.RecordRefundInput["method"],
      reference: text("ref") ?? "",
    });
    console.log(
      `${done.status === "recorded" ? "Recorded" : "Already recorded"}. Still owed on order ${orderNumber}: ${money(done.owed)}.`,
    );
    return done.emailIds;
  }
  if (command === "order") {
    const n = parseNumber(a, "order");
    const done = await staff.advanceOrder(
      n,
      (b ?? "").toUpperCase() as staff.OrderStep,
      {},
      { carrier: text("carrier"), number: text("tracking") },
    );
    console.log(`Order ${n} is now ${(b ?? "").toUpperCase()}.`);
    return done.emailIds;
  }
  if (command === "staff" && a === "grant") {
    const role = ({ admin: "ADMIN", staff: "STAFF", none: "CUSTOMER" } as const)[words[3] ?? ""];
    if (!b || !role) throw new Error("Use: staff grant <email> admin|staff|none");
    const done = await setStaffRole({ email: b }, role, COMMAND_LINE);
    console.log(
      done.changed ? `${b} is now ${role}. They must sign in again.` : "Nothing to change.",
    );
    return [];
  }
  if (command === "staff" && (a === "owner" || a === "reset")) {
    const person = b && (await listStaff()).find((p) => p.email === b.trim().toLowerCase());
    if (!person) throw new Error(`Use: staff ${a} <email of someone with access>`);
    if (a === "owner") await makeOwner(person.id, COMMAND_LINE);
    else await resetAuthenticator(person.id, COMMAND_LINE);
    console.log(
      a === "owner" ? `${b} is now the owner.` : `${b} sets up a new code app at the next sign-in.`,
    );
    return [];
  }
  if (command === "staff" && a === "list") {
    for (const p of await listStaff())
      console.log(
        `${(p.isOwner ? "OWNER" : p.role).padEnd(6)} ${p.email}${p.enrolled ? "" : "  (no authenticator yet)"}`,
      );
    return [];
  }
  if (command === "seller" && a === "show") {
    const seller = await readSeller();
    console.log(seller ? JSON.stringify(seller, null, 2) : "No seller details are set.");
    return [];
  }
  if (command === "seller" && a === "set") {
    if (!b) throw new Error("Give the path of a JSON file.");
    await saveSeller(JSON.parse(readFileSync(b, "utf8").replace(/^\uFEFF/, "")));
    console.log("Seller details saved. Documents issued from now on carry them.");
    return [];
  }
  throw new Error("Unknown command. See the top of scripts/ops.ts.");
}

run()
  .then(async (emailIds) => {
    // Best effort; the outbox job retries anything this misses.
    for (const id of emailIds) await dispatchEmail(id).catch(() => undefined);
    process.exit(0);
  })
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
