import Link from "next/link";
import { SAMPLE_SCANS } from "@/lib/samples";
import { imageUrl } from "@/lib/urls";
import {
  CATALOGUES,
  catalogueLabel,
  formatNumber,
  getCatalogueConfig,
  unitFor,
  yearLabel,
} from "@/lib/catalogues";

type Row = {
  slug: string;
  tabTitleSv: string;
  kind: string;
  imageCount: number;
};

/**
 * The five catalogues, with the one that can be searched in full text first and larger
 * than the four older ones, which are browsed by subject.
 */
export function CatalogueList({
  catalogues,
  hideSearchLink = false,
  onlyOlder = false,
}: {
  catalogues: Row[];
  hideSearchLink?: boolean;
  onlyOlder?: boolean;
}) {
  const bySlug = new Map(catalogues.map((c) => [c.slug, c]));
  const main = bySlug.get("1913-1960");
  const older = CATALOGUES.filter((c) => c.kind === "SYSTEMATIC")
    .map((c) => bySlug.get(c.slug))
    .filter((c): c is Row => Boolean(c));

  return (
    <div className="space-y-10">
      {main && !onlyOlder && (
        <section
          aria-labelledby="cat-main"
          className="card-shadow rounded-xl bg-white p-6 sm:p-8"
        >
          <h2
            id="cat-main"
            className="text-4xl font-bold tracking-tight sm:text-5xl"
          >
            {yearLabel(getCatalogueConfig(main.slug)!)}
          </h2>
          <p className="mt-3 max-w-3xl text-lg leading-snug">
            {formatNumber(main.imageCount)} kort i alfabetisk ordning. Texten på
            korten är maskinläst, så du kan söka på vilket ord som helst.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            {/* On the start page the search field is right above, so the link would do nothing visible. */}
            {!hideSearchLink && (
              <Link
                href={`/?k=${main.slug}`}
                className="inline-flex h-10 items-center rounded-md bg-kth-blue px-8 text-sm font-medium text-white shadow hover:bg-kth-blue/90"
              >
                Sök i katalogen
              </Link>
            )}
            <Link
              href={`/katalog/${main.slug}`}
              className={
                hideSearchLink
                  ? "inline-flex h-10 items-center rounded-md bg-kth-blue px-8 text-sm font-medium text-white shadow hover:bg-kth-blue/90"
                  : "inline-flex h-10 items-center rounded-md border border-kth-line bg-white px-5 text-sm font-medium shadow-sm hover:bg-kth-pale"
              }
            >
              Bläddra bland korten
            </Link>
          </div>
        </section>
      )}

      <section aria-labelledby="cat-older">
        {!onlyOlder && (
          <h2 id="cat-older" className="text-2xl">
            Äldre kataloger, 1827–1913
          </h2>
        )}
        <p className="mt-2 max-w-3xl">
          De fyra äldsta katalogerna är ordnade efter ämne. Texten på sidorna är
          maskinläst och går att söka i, men handskrivna anteckningar och äldre
          stilar läses ofta fel. Det som kom till efter 1848 finns i
          tillväxtkatalogerna, så sök i samma ämne i alla fyra.
        </p>
        <ul className="mt-4 space-y-3">
          {older.map((c) => {
            const cfg = getCatalogueConfig(c.slug)!;
            return (
              <li key={c.slug}>
                <Link
                  href={`/katalog/${c.slug}`}
                  className="card-shadow card-shadow-hover flex items-center gap-4 rounded-xl bg-white p-3 pr-5 sm:gap-5"
                >
                  {SAMPLE_SCANS[c.slug]?.[0] && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={imageUrl(c.slug, SAMPLE_SCANS[c.slug][0], 240)}
                      alt=""
                      width={240}
                      height={350}
                      loading="lazy"
                      className="scan h-auto w-16 shrink-0 rounded-sm bg-white sm:w-20"
                    />
                  )}
                  <span className="grid min-w-0 flex-1 grid-cols-[7rem_1fr] items-baseline gap-x-4 gap-y-0.5 sm:grid-cols-[9rem_1fr_auto]">
                    <span className="text-xl font-bold text-kth-navy sm:text-2xl">
                      {yearLabel(cfg)}
                    </span>
                    <span className="font-semibold">{catalogueLabel(cfg)}</span>
                    <span className="col-start-2 text-sm text-kth-muted sm:col-start-3">
                      {formatNumber(c.imageCount)} {unitFor(c.kind).many}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
