/**
 * The five scanned card catalogues and where their files live in DATA_DIR.
 * Plain module (no "server-only"): scripts/import.ts uses it too.
 *
 * Layout in DATA_DIR:
 *   1913-1960/pictures/<NNN>/<NNNNNNNN>.jpg   sharded: 1000 pictures per folder
 *   1913-1960/ocr/<NNN>/<NNNNNNNN>.txt
 *   1913-1960/metadata/{cards,catalogue,subjects}.json
 *   1827-1913/<slug>/pictures/<NNNN>.jpg      flat
 *   1827-1913/<slug>/metadata/{cards,catalogue,subjects}.json (+ subjects_sv/en.csv)
 */

export type CatalogueKind = "SYSTEMATIC" | "ALPHABETICAL";

export type CatalogueConfig = {
  slug: string;
  /** Folder relative to DATA_DIR */
  folder: string;
  sortOrder: number;
  /** SYSTEMATIC: bound pages ordered by subject (1827-1913). ALPHABETICAL: loose cards with OCR (1913-1960). */
  kind: CatalogueKind;
  /** Pictures are split in folders of 1000 (dirnameLen digits) */
  sharded: boolean;
  /** Digits in the picture file name */
  filenameLen: number;
  yearFrom: number;
  yearTo: number;
};

export const CATALOGUES: CatalogueConfig[] = [
  { slug: "1848", folder: "1827-1913/1848", sortOrder: 1, kind: "SYSTEMATIC", sharded: false, filenameLen: 4, yearFrom: 1827, yearTo: 1848 },
  { slug: "1849-1853", folder: "1827-1913/1849-1853", sortOrder: 2, kind: "SYSTEMATIC", sharded: false, filenameLen: 4, yearFrom: 1849, yearTo: 1853 },
  { slug: "1854-1887", folder: "1827-1913/1854-1887", sortOrder: 3, kind: "SYSTEMATIC", sharded: false, filenameLen: 4, yearFrom: 1854, yearTo: 1887 },
  { slug: "1888-1913", folder: "1827-1913/1888-1913", sortOrder: 4, kind: "SYSTEMATIC", sharded: false, filenameLen: 4, yearFrom: 1888, yearTo: 1913 },
  { slug: "1913-1960", folder: "1913-1960", sortOrder: 5, kind: "ALPHABETICAL", sharded: true, filenameLen: 8, yearFrom: 1913, yearTo: 1960 },
];

export function getCatalogueConfig(slug: string): CatalogueConfig | undefined {
  return CATALOGUES.find((c) => c.slug === slug);
}

/** Path of a card's picture relative to DATA_DIR. */
export function imageRelPath(c: CatalogueConfig, position: number): string {
  const file = `${String(position).padStart(c.filenameLen, "0")}.jpg`;
  if (!c.sharded) return `${c.folder}/pictures/${file}`;
  const shard = String(Math.floor(position / 1000)).padStart(3, "0");
  return `${c.folder}/pictures/${shard}/${file}`;
}

/** "1827–1848" (en dash) */
export function yearLabel(c: Pick<CatalogueConfig, "yearFrom" | "yearTo">): string {
  return `${c.yearFrom}–${c.yearTo}`;
}

/** What a catalogue is, without repeating its years (those are shown next to it). */
export function catalogueLabel(c: Pick<CatalogueConfig, "slug" | "kind">): string {
  if (c.kind === "ALPHABETICAL") return "Alfabetisk katalog";
  return c.slug === "1848" ? "Katalog år 1848" : "Tillväxtkatalog";
}

/** The old catalogues are bound pages, the newer one loose cards: name the thing correctly. */
export function unitFor(kind: string): { one: string; many: string; cap: string } {
  return kind === "SYSTEMATIC" ? { one: "sida", many: "sidor", cap: "Sida" } : { one: "kort", many: "kort", cap: "Kort" };
}

/** 143106 → "143 106" */
export function formatNumber(n: number): string {
  return n.toLocaleString("sv-SE");
}
