import { isValidSlug } from "./catalog";
import {
  analyzeBuild,
  categoryPathOfRole,
  PART_ROLES,
  roleOfCategoryPath,
  type BuildPart,
  type PartRole,
} from "./compatibility";

/**
 * The PC Builder's choice of parts. It lives in the address (`?cpu=slug&ram=slug~2&storage=a,b`), so a build can be
 * shared, bookmarked and opened without an account, and nothing is stored on the device. Text from an address is
 * untrusted: unknown roles, bad slugs and extra parts are dropped.
 */
/** Things around the PC. They share the picker, the link and the total, but no rule checks them and none is ever missing (ADR 0066). */
export const EXTRA_ROLES = ["monitor", "keyboard", "mouse", "headset"] as const;
export type ExtraRole = (typeof EXTRA_ROLES)[number];
export type BuilderRole = PartRole | ExtraRole;
export const BUILDER_ROLES = [...PART_ROLES, ...EXTRA_ROLES] as const;
const EXTRA_PATHS: Readonly<Record<ExtraRole, string>> = {
  monitor: "monitors",
  keyboard: "peripherals/keyboards",
  mouse: "peripherals/mice",
  headset: "peripherals/headsets",
};
export const isExtra = (role: BuilderRole): role is ExtraRole =>
  (EXTRA_ROLES as readonly string[]).includes(role);
export const builderRoleOf = (path: string): BuilderRole | null =>
  roleOfCategoryPath(path) ??
  EXTRA_ROLES.find((r) => path === EXTRA_PATHS[r] || path.startsWith(`${EXTRA_PATHS[r]}/`)) ??
  null;
export const categoryPathOfBuilderRole = (role: BuilderRole): string =>
  isExtra(role) ? EXTRA_PATHS[role] : categoryPathOfRole(role);
/** The parts the compatibility rules know. */
export const withoutExtras = <T extends { role: BuilderRole }>(
  parts: readonly T[],
): (T & { role: PartRole })[] => parts.filter((p): p is T & { role: PartRole } => !isExtra(p.role));

export type Choice = { slug: string; quantity: number };
export type BuildChoice = Partial<Record<BuilderRole, Choice[]>>;

/** Different products allowed per role, and units of one product. */
export const maxProducts = (role: BuilderRole): number => (role === "storage" ? 3 : 1);
export const maxUnits = (role: BuilderRole): number =>
  role === "ram" || role === "storage" ? 4 : role === "monitor" ? 3 : 1;
/** A PC does not start without these. Many processors have their own graphics and cooler. */
export const REQUIRED_ROLES: readonly PartRole[] = [
  "cpu",
  "motherboard",
  "ram",
  "storage",
  "psu",
  "case",
];

export function parseBuild(
  query: Readonly<Record<string, string | string[] | undefined>>,
): BuildChoice {
  const out: BuildChoice = {};
  for (const role of BUILDER_ROLES) {
    const raw = query[role];
    if (typeof raw !== "string" || raw.length > 500) continue;
    const seen = new Set<string>();
    const list = raw.split(",").flatMap((entry) => {
      const [slug = "", units = "1"] = entry.split("~");
      if (!isValidSlug(slug) || seen.has(slug)) return [];
      seen.add(slug);
      const n = /^\d$/.test(units) ? Number(units) : 1;
      return [{ slug, quantity: Math.min(Math.max(n, 1), maxUnits(role)) }];
    });
    if (list.length > 0) out[role] = list.slice(0, maxProducts(role));
  }
  return out;
}

export function buildQuery(build: BuildChoice): string {
  return BUILDER_ROLES.flatMap((role) =>
    build[role]?.length
      ? [
          `${role}=${build[role].map((c) => (c.quantity > 1 ? `${c.slug}~${c.quantity}` : c.slug)).join(",")}`,
        ]
      : [],
  ).join("&");
}

/** Spec keys the rules and the short facts read, so the page sends no more than that. */
export const RULE_SPECS: Readonly<Record<BuilderRole, readonly string[]>> = {
  cpu: ["socket", "tdp_w"],
  motherboard: [
    "socket",
    "form_factor",
    "memory_type",
    "memory_slots",
    "max_memory_gb",
    "m2_slots",
  ],
  ram: ["memory_type", "capacity_gb", "modules"],
  gpu: ["tdp_w", "length_mm", "recommended_psu_w"],
  psu: ["wattage_w", "form_factor"],
  case: [
    "form_factors",
    "max_gpu_length_mm",
    "max_cooler_height_mm",
    "psu_form_factors",
    "radiator_support_mm",
  ],
  cooler: ["cooler_type", "sockets", "height_mm", "radiator_mm", "tdp_rating_w"],
  storage: ["interface", "form_factor", "capacity_gb"],
  monitor: ["screen_size_in", "resolution", "refresh_hz"],
  keyboard: ["form_factor", "connectivity"],
  mouse: ["dpi_max", "connectivity"],
  headset: ["connectivity"],
};

/** The two or three facts that tell parts of a role apart, in technical notation that reads the same in both languages. */
export function partFacts(role: BuilderRole, specs: Readonly<Record<string, unknown>>): string[] {
  const s = (k: string) => (typeof specs[k] === "string" ? (specs[k] as string) : null);
  const n = (k: string, unit: string) =>
    typeof specs[k] === "number" ? `${specs[k] as number} ${unit}` : null;
  const list = (k: string) =>
    Array.isArray(specs[k]) ? (specs[k] as unknown[]).join(" / ") : null;
  const size = (k: string) => {
    const gb = specs[k];
    return typeof gb !== "number" ? null : gb >= 1000 ? `${gb / 1000} TB` : `${gb} GB`;
  };
  const facts: Record<BuilderRole, (string | null)[]> = {
    cpu: [s("socket"), n("tdp_w", "W")],
    motherboard: [s("socket"), s("form_factor"), s("memory_type")],
    ram: [
      typeof specs["capacity_gb"] === "number" ? `${specs["capacity_gb"]} GB` : null,
      s("memory_type"),
      typeof specs["modules"] === "number" ? `×${specs["modules"]}` : null,
    ],
    gpu: [n("length_mm", "mm"), n("tdp_w", "W")],
    psu: [n("wattage_w", "W"), s("form_factor")],
    case: [list("form_factors")],
    cooler: [n("radiator_mm", "mm") ?? n("height_mm", "mm"), n("tdp_rating_w", "W")],
    storage: [size("capacity_gb"), s("interface"), s("form_factor")],
    monitor: [
      typeof specs["screen_size_in"] === "number" ? `${specs["screen_size_in"]}"` : null,
      s("resolution"),
      n("refresh_hz", "Hz"),
    ],
    keyboard: [s("form_factor"), list("connectivity")],
    mouse: [n("dpi_max", "DPI"), list("connectivity")],
    headset: [list("connectivity")],
  };
  return facts[role].filter((x): x is string => x !== null && x !== "");
}

/**
 * Why a candidate would not fit: message keys of the rules that fail WITH it and passed without it. A conflict the build
 * already had is not this part's fault, so it does not rule out every candidate.
 */
export function conflictsOf(others: readonly BuildPart[], candidate: BuildPart) {
  const before = new Set(
    analyzeBuild(others)
      .issues.filter((i) => i.severity === "fail")
      .map((i) => i.rule),
  );
  return analyzeBuild([...others, candidate]).issues.filter(
    (i) => i.severity === "fail" && !before.has(i.rule),
  );
}

/** The address that opens the PC Builder with these products chosen; empty when none of them is a build part. */
export function buildQueryOf(
  products: readonly { slug: string; categoryPath: string; quantity: number }[],
): string {
  const choice: BuildChoice = {};
  for (const p of products) {
    const role = roleOfCategoryPath(p.categoryPath);
    if (role && (choice[role]?.length ?? 0) < maxProducts(role))
      (choice[role] ??= []).push({
        slug: p.slug,
        quantity: Math.min(p.quantity, maxUnits(role)),
      });
  }
  return buildQuery(choice);
}
