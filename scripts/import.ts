/**
 * Imports the raw catalogue data in DATA_DIR into PostgreSQL.
 *
 *   npm run import                 # all five catalogues
 *   npm run import -- 1913-1960    # one or more, by slug
 *
 * Idempotent: a catalogue's subjects and cards are replaced inside one
 * transaction, so it is safe to run again after fixing or improving the data.
 * Never writes to DATA_DIR. Corrections made on the admin pages (CardEdit) are kept: they are applied again to the
 * imported cards.
 *
 * The four older catalogues have no OCR in the export. If scripts/ocr-old.sh has been run, its text
 * (OCR_DIR, default DATA_DIR/ocr-old) is imported as ocrText and becomes searchable together with indexText.
 */
import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { Prisma, PrismaClient } from "../src/generated/prisma/client";
import { searchTextOf } from "../src/lib/card-text";
import { CATALOGUES, imageRelPath, type CatalogueConfig } from "../src/lib/catalogues";

const db = new PrismaClient();
const DATA_DIR = path.resolve(process.env.DATA_DIR ?? "./data");
const OCR_DIR = path.resolve(process.env.OCR_DIR ?? path.join(DATA_DIR, "ocr-old"));
const BATCH = 5000;

type RawCard = {
  imageId: number;
  position: number;
  hidden?: boolean;
  ocrText?: string | null;
  indexTextList?: { indexText: string }[];
};
type RawSubject = {
  id: number;
  /** The export nests the whole parent subject here, not just its id. */
  parent: { id: number } | null;
  position: number;
  startPosition: number;
  endPosition: number;
  textMap: Record<string, { name: string }>;
};
type RawLang = { title?: string; tabTitle?: string; description?: string; about?: string };

function readJson<T>(file: string): T {
  return JSON.parse(fs.readFileSync(file, "utf8")) as T;
}

/** OCR files and cards.json start with a byte order mark. */
function clean(text: string | null | undefined): string | null {
  if (!text) return null;
  const t = text.replace(/^﻿/, "").trim();
  return t === "" ? null : t;
}

/**
 * The 1913-1960 OCR often spaces out letters ("W e d e l l, G."), so the word is never found.
 * Four or more single letters in a row, separated by single spaces, are joined into one word.
 * Initials ("G. H. W.") have full stops and are left alone.
 */
export function joinSpacedLetters(text: string): string {
  return text.replace(/(?<![\p{L}\p{N}])\p{L}(?: \p{L}){3,}(?![\p{L}\p{N}])/gu, (m) => m.replace(/ /g, ""));
}

/** Text from scripts/ocr-old.sh for one page, without the stray bars and form feeds tesseract leaves. */
function tesseractText(c: CatalogueConfig, position: number): string | null {
  const file = path.join(OCR_DIR, c.folder.split("/").pop()!, `${String(position).padStart(c.filenameLen, "0")}.txt`);
  if (!fs.existsSync(file)) return null;
  const text = fs
    .readFileSync(file, "utf8")
    .replace(/\f/g, "")
    .split("\n")
    .map((l) => l.replace(/^[|!\]\[(){}:;.,\s]{1,3}(?=\S)/, "").trimEnd())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n");
  return clean(text);
}

/** Which picture numbers exist on disk. One readdir per folder, not one stat per card. */
function picturesOnDisk(c: CatalogueConfig): Set<number> {
  const found = new Set<number>();
  const root = path.join(DATA_DIR, c.folder, "pictures");
  const dirs = c.sharded
    ? fs.readdirSync(root, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => path.join(root, d.name))
    : [root];
  for (const dir of dirs) {
    for (const f of fs.readdirSync(dir)) {
      const m = /^(\d+)\.jpg$/i.exec(f);
      // Only exact-width names count: a stray "0015103.jpg" must not be taken for card 15103.
      if (m && m[1].length === c.filenameLen) found.add(Number(m[1]));
    }
  }
  return found;
}

async function importCatalogue(c: CatalogueConfig) {
  const meta = path.join(DATA_DIR, c.folder, "metadata");
  const cat = readJson<{ catalogueType: string; langTextMap: Record<string, RawLang> }>(path.join(meta, "catalogue.json"));
  const rawCards = readJson<RawCard[]>(path.join(meta, "cards.json"));
  const rawSubjects = readJson<RawSubject[]>(path.join(meta, "subjects.json"));
  const onDisk = picturesOnDisk(c);

  const sv = cat.langTextMap.sv ?? {};
  const en = cat.langTextMap.en ?? {};

  // The export lists some cards more than once (1848: 446 identical rows). Merge by position.
  const byPos = new Map<number, RawCard>();
  let duplicates = 0;
  for (const x of rawCards) {
    const prev = byPos.get(x.position);
    if (!prev) {
      byPos.set(x.position, { ...x });
      continue;
    }
    duplicates++;
    prev.hidden = prev.hidden || x.hidden;
    prev.ocrText = prev.ocrText ?? x.ocrText;
    prev.indexTextList = [...(prev.indexTextList ?? []), ...(x.indexTextList ?? [])];
  }

  // SYSTEMATIC catalogues (the 1827-1913 ones) have cards.json padded with rows for pictures that
  // do not exist (1849-1853: 548 rows, 64 pictures), so a card without a picture is dropped there.
  // The ALPHABETICAL one keeps them (hasImage=false): its OCR text is worth searching regardless.
  const dropNoImage = cat.catalogueType === "SYSTEMATIC";
  let dropped = 0;
  const cards: Prisma.CardCreateManyInput[] = [];
  for (const x of byPos.values()) {
    const hasImage = onDisk.has(x.position);
    if (!hasImage && dropNoImage) {
      dropped++;
      continue;
    }
    const rawOcr = clean(x.ocrText) ?? (c.kind === "SYSTEMATIC" ? tesseractText(c, x.position) : null);
    const ocrText = rawOcr && joinSpacedLetters(rawOcr);
    const indexText = clean([...new Set((x.indexTextList ?? []).map((i) => i.indexText))].join(" "));
    cards.push({
      catalogueSlug: c.slug,
      position: x.position,
      hidden: x.hidden ?? false,
      hasImage,
      ocrText,
      indexText,
      searchText: searchTextOf(ocrText, indexText),
    });
  }
  // Corrections made on the admin pages (CardEdit) are put back on top of the imported cards, since the cards are
  // deleted and recreated below. The imported values are refreshed in the CardEdit rows.
  const edits = await db.cardEdit.findMany({ where: { catalogueSlug: c.slug } });
  const editByPosition = new Map(edits.map((e) => [e.position, e]));
  let editsApplied = 0;
  const refreshed: { position: number; importedHidden: boolean; importedOcrText: string | null }[] = [];
  for (const card of cards) {
    const e = editByPosition.get(card.position);
    if (!e) continue;
    editsApplied++;
    refreshed.push({ position: card.position, importedHidden: card.hidden ?? false, importedOcrText: card.ocrText ?? null });
    if (e.hidden !== null) card.hidden = e.hidden;
    if (e.ocrText !== null) {
      card.ocrText = e.ocrText || null;
      card.searchText = searchTextOf(card.ocrText, card.indexText);
    }
  }
  const editsLost = edits.length - editsApplied;

  const imageCount = cards.filter((x) => x.hasImage).length;
  const noImage = cards.length - imageCount;
  const stray = [...onDisk].filter((p) => !byPos.has(p)).length;

  await db.$transaction(
    async (tx) => {
      await tx.catalogue.upsert({
        where: { slug: c.slug },
        create: {
          slug: c.slug,
          sortOrder: c.sortOrder,
          kind: cat.catalogueType,
          titleSv: sv.title ?? c.slug,
          titleEn: en.title ?? sv.title ?? c.slug,
          tabTitleSv: sv.tabTitle ?? c.slug,
          tabTitleEn: en.tabTitle ?? sv.tabTitle ?? c.slug,
          descriptionSv: sv.description ?? null,
          descriptionEn: en.description ?? null,
          aboutSv: sv.about ?? null,
          aboutEn: en.about ?? null,
          cardCount: cards.length,
          imageCount,
        },
        update: {
          sortOrder: c.sortOrder,
          kind: cat.catalogueType,
          titleSv: sv.title ?? c.slug,
          titleEn: en.title ?? sv.title ?? c.slug,
          tabTitleSv: sv.tabTitle ?? c.slug,
          tabTitleEn: en.tabTitle ?? sv.tabTitle ?? c.slug,
          descriptionSv: sv.description ?? null,
          descriptionEn: en.description ?? null,
          aboutSv: sv.about ?? null,
          aboutEn: en.about ?? null,
          cardCount: cards.length,
          imageCount,
        },
      });
      await tx.subject.deleteMany({ where: { catalogueSlug: c.slug } });
      await tx.card.deleteMany({ where: { catalogueSlug: c.slug } });
      if (rawSubjects.length) {
        await tx.subject.createMany({
          data: rawSubjects.map((s) => ({
            catalogueSlug: c.slug,
            id: s.id,
            parentId: s.parent?.id ?? null,
            position: s.position,
            startPosition: s.startPosition,
            endPosition: s.endPosition,
            nameSv: s.textMap.sv?.name ?? s.textMap.en?.name ?? "",
            nameEn: s.textMap.en?.name ?? s.textMap.sv?.name ?? "",
          })),
        });
      }
      for (let i = 0; i < cards.length; i += BATCH) {
        await tx.card.createMany({ data: cards.slice(i, i + BATCH) });
      }
      for (const r of refreshed) {
        await tx.cardEdit.update({
          where: { catalogueSlug_position: { catalogueSlug: c.slug, position: r.position } },
          data: { importedHidden: r.importedHidden, importedOcrText: r.importedOcrText },
        });
      }
    },
    { timeout: 10 * 60 * 1000, maxWait: 60 * 1000 },
  );

  console.log(
    `${c.slug}: ${cards.length} cards, ${rawSubjects.length} subjects, ${imageCount} with picture` +
      (duplicates ? `, ${duplicates} duplicate rows merged` : "") +
      (dropped ? `, ${dropped} rows without picture skipped` : "") +
      (noImage ? `, ${noImage} kept WITHOUT picture` : "") +
      (stray ? `, ${stray} picture file(s) not in cards.json` : "") +
      (edits.length ? `, ${editsApplied} admin correction(s) kept` : "") +
      (editsLost ? `, ${editsLost} admin correction(s) for cards that no longer exist` : "") +
      (cards.every((x) => x.ocrText === null) ? "" : `, ${cards.filter((x) => x.ocrText).length} with OCR`) +
      ` (example path: ${imageRelPath(c, cards[0]?.position ?? 1)})`,
  );
}

async function main() {
  const wanted = process.argv.slice(2);
  const list = wanted.length ? CATALOGUES.filter((c) => wanted.includes(c.slug)) : CATALOGUES;
  if (wanted.length && list.length !== wanted.length) {
    const known = CATALOGUES.map((c) => c.slug).join(", ");
    throw new Error(`Unknown catalogue slug in [${wanted.join(", ")}]. Known: ${known}`);
  }
  if (!fs.existsSync(DATA_DIR)) throw new Error(`DATA_DIR does not exist: ${DATA_DIR}`);
  console.log(`DATA_DIR = ${DATA_DIR}`);
  for (const c of list) {
    const t = Date.now();
    await importCatalogue(c);
    console.log(`  (${((Date.now() - t) / 1000).toFixed(1)} s)`);
  }
  await db.$disconnect();
}

main().catch(async (e) => {
  console.error(e);
  await db.$disconnect();
  process.exit(1);
});
