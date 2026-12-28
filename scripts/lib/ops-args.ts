/** Argument parsing for `npm run ops` (M8b-2). Pure, so it is unit-tested; money is parsed as text, never as a float. */

export function parseEgp(text: string): number {
  const m = /^(\d{1,8})(?:\.(\d{1,2}))?$/.exec(text.trim());
  if (!m) throw new Error(`"${text}" is not an amount in EGP (for example 1234.50).`);
  const piastres = Number(m[1]) * 100 + Number((m[2] ?? "").padEnd(2, "0"));
  if (piastres <= 0) throw new Error("The amount must be more than zero.");
  return piastres;
}

export function parseNumber(text: string | undefined, what: string): number {
  if (!text || !/^[1-9]\d{0,8}$/.test(text)) throw new Error(`Give the ${what} number.`);
  return Number(text);
}

export type Args = { words: string[]; flags: Map<string, string | true> };

const VALUE_FLAGS = new Set(["note", "amount", "method", "ref", "return", "carrier", "tracking"]);
const SWITCHES = new Set(["restock", "no-restock", "production"]);

export function parseArgs(argv: readonly string[]): Args {
  const words: string[] = [];
  const flags = new Map<string, string | true>();
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i] as string;
    if (!a.startsWith("--")) {
      words.push(a);
      continue;
    }
    const name = a.slice(2);
    if (SWITCHES.has(name)) flags.set(name, true);
    else if (VALUE_FLAGS.has(name)) {
      const value = argv[++i];
      if (value === undefined || value.startsWith("--")) throw new Error(`${a} needs a value.`);
      flags.set(name, value);
    } else throw new Error(`Unknown option ${a}.`);
  }
  return { words, flags };
}
