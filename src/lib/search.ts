import "server-only";
import { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";

export type Hit = {
  catalogueSlug: string;
  position: number;
  /** Text with matches wrapped in «…» (exact search) or the start of the card (fuzzy search) */
  snippet: string;
};

export type SearchResult = {
  hits: Hit[];
  /** Counting stops at COUNT_CAP, so the total may be "1000+" */
  total: number;
  capped: boolean;
};

const COUNT_CAP = 1000;

/** Words of the query, lowercased, letters and digits only; a trailing * (wildcard) is kept. */
export function tokenize(q: string): { word: string; prefix: boolean }[] {
  return q
    .toLowerCase()
    .split(/\s+/)
    .map((raw) => ({ word: raw.replace(/[^\p{L}\p{N}]/gu, ""), prefix: raw.endsWith("*") }))
    .filter((t) => t.word.length > 0)
    .slice(0, 8);
}

/**
 * Exact search: every word must occur (prefix with "fa*"). Uses the GIN index on
 * to_tsvector('simple', searchText) from the init migration.
 * Fuzzy search: every word must be similar to some word on the card (pg_trgm), which finds cards whose
 * OCR text has errors ("Ghristopher"). Uses the trigram index on lower(searchText).
 */
export async function searchCards(opts: {
  q: string;
  catalogue?: string;
  fuzzy?: boolean;
  limit?: number;
  offset?: number;
}): Promise<SearchResult> {
  const tokens = tokenize(opts.q);
  const limit = opts.limit ?? 40;
  const offset = opts.offset ?? 0;
  if (tokens.length === 0) return { hits: [], total: 0, capped: false };

  const inCatalogue = opts.catalogue ? Prisma.sql`AND "catalogueSlug" = ${opts.catalogue}` : Prisma.empty;

  if (!opts.fuzzy) {
    const tsq = tokens.map((t) => (t.prefix ? `${t.word}:*` : t.word)).join(" & ");
    const where = Prisma.sql`"hidden" = false ${inCatalogue}
      AND to_tsvector('simple', coalesce("searchText", '')) @@ to_tsquery('simple', ${tsq})`;
    const [hits, counted] = await Promise.all([
      db.$queryRaw<Hit[]>`
        SELECT "catalogueSlug", "position",
               ts_headline('simple', "searchText", to_tsquery('simple', ${tsq}),
                           'StartSel=«,StopSel=»,MaxFragments=1,MinWords=8,MaxWords=28') AS snippet
        FROM "Card"
        WHERE ${where}
        ORDER BY ts_rank(to_tsvector('simple', coalesce("searchText", '')), to_tsquery('simple', ${tsq})) DESC,
                 "catalogueSlug", "position"
        LIMIT ${limit} OFFSET ${offset}`,
      db.$queryRaw<{ n: bigint }[]>`
        SELECT count(*) AS n FROM (SELECT 1 FROM "Card" WHERE ${where} LIMIT ${COUNT_CAP + 1}) c`,
    ]);
    const n = Number(counted[0]?.n ?? 0);
    return { hits, total: Math.min(n, COUNT_CAP), capped: n > COUNT_CAP };
  }

  // Fuzzy: set the threshold for this transaction only (default 0.6 is too strict for OCR errors).
  const cond = Prisma.join(
    tokens.map((t) => Prisma.sql`${t.word} <% lower(coalesce("searchText", ''))`),
    " AND ",
  );
  const where = Prisma.sql`"hidden" = false ${inCatalogue} AND ${cond}`;
  const first = tokens[0].word;
  const [, hits, counted] = await db.$transaction([
    db.$executeRaw`SELECT set_config('pg_trgm.word_similarity_threshold', '0.55', true)`,
    db.$queryRaw<Hit[]>`
      SELECT "catalogueSlug", "position", left("searchText", 220) AS snippet
      FROM "Card"
      WHERE ${where}
      ORDER BY word_similarity(${first}, lower(coalesce("searchText", ''))) DESC, "catalogueSlug", "position"
      LIMIT ${limit} OFFSET ${offset}`,
    db.$queryRaw<{ n: bigint }[]>`
      SELECT count(*) AS n FROM (SELECT 1 FROM "Card" WHERE ${where} LIMIT ${COUNT_CAP + 1}) c`,
  ]);
  const n = Number(counted[0]?.n ?? 0);
  return { hits, total: Math.min(n, COUNT_CAP), capped: n > COUNT_CAP };
}
