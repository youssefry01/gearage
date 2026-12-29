/**
 * Pages to build before anyone asks for them, so the first visitor does not wait. Without a database (the build in CI)
 * and in test builds there are none; every page is then made on its first visit.
 */
export async function buildAhead<T>(list: () => Promise<T[]>): Promise<T[]> {
  if (!process.env.DATABASE_URL || process.env.TEST_MODE === "1") return [];
  return list();
}
