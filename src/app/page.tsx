import Link from "next/link";
import { db } from "@/lib/db";
import { searchCards, tokenize } from "@/lib/search";
import { imageUrl } from "@/lib/urls";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 40;

/** «match» markers from ts_headline → <mark> */
function Snippet({ text }: { text: string }) {
  const parts = text.split(/(«[^»]*»)/g);
  return (
    <p className="whitespace-pre-line text-sm text-ink">
      {parts.map((p, i) =>
        p.startsWith("«") ? (
          <mark key={i} className="bg-kth-light-blue px-0.5 font-semibold">
            {p.slice(1, -1)}
          </mark>
        ) : (
          p
        ),
      )}
    </p>
  );
}

export default async function SearchPage({ searchParams }: PageProps<"/">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const catalogue = typeof sp.k === "string" && sp.k ? sp.k : undefined;
  const fuzzy = sp.fuzzy === "1";
  const page = Math.max(1, Number(typeof sp.sida === "string" ? sp.sida : 1) || 1);

  const catalogues = await db.catalogue.findMany({ orderBy: { sortOrder: "asc" } });
  const result = tokenize(q).length
    ? await searchCards({ q, catalogue, fuzzy, limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE })
    : null;

  const params = (extra: Record<string, string>) => {
    const u = new URLSearchParams({ q, ...(catalogue ? { k: catalogue } : {}), ...(fuzzy ? { fuzzy: "1" } : {}), ...extra });
    return `/?${u.toString()}`;
  };

  return (
    <div>
      <h1 className="text-3xl font-semibold text-kth-navy">Sök i kortkatalogerna</h1>
      <p className="mt-2 max-w-2xl text-muted">
        Fritextsök i bibliotekets inskannade kataloger. Katalogen 1913–1960 är sökbar i hela texten. I de äldre
        katalogerna (1827–1913) finns bara första uppslagsordet per sida, så där är det oftast bättre att{" "}
        <Link href="/katalog" className="text-kth-blue underline">
          bläddra via ämnesträdet
        </Link>
        .
      </p>

      <form action="" method="get" className="mt-6 space-y-3">
        <div className="flex gap-2">
          <input
            type="search"
            name="q"
            defaultValue={q}
            placeholder="Till exempel Polhem, Linné eller fa*"
            aria-label="Sökord"
            className="min-w-0 flex-1 rounded border border-faint px-3 py-2 text-lg"
            autoFocus
          />
          <button type="submit" className="rounded bg-kth-blue px-5 py-2 font-semibold text-white hover:bg-kth-navy">
            Sök
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
          <label className="flex items-center gap-2">
            Katalog
            <select name="k" defaultValue={catalogue ?? ""} className="rounded border border-faint px-2 py-1">
              <option value="">Alla</option>
              {catalogues.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.tabTitleSv}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" name="fuzzy" value="1" defaultChecked={fuzzy} />
            Tolerera felstavningar och OCR-fel
          </label>
        </div>
      </form>

      {result && (
        <section className="mt-8" aria-live="polite">
          <h2 className="text-lg font-semibold">
            {result.total === 0
              ? "Inga träffar"
              : `${result.capped ? `Mer än ${result.total - 1}` : result.total} träffar`}
          </h2>
          {result.total === 0 && !fuzzy && (
            <p className="mt-1 text-sm text-muted">
              Prova att kryssa i &quot;Tolerera felstavningar och OCR-fel&quot;, eller sök med wildcard (till exempel{" "}
              <code>polh*</code>).
            </p>
          )}
          <ul className="mt-4 divide-y divide-line-soft">
            {result.hits.map((h) => (
              <li key={`${h.catalogueSlug}/${h.position}`} className="flex gap-4 py-3">
                <Link href={`/kort/${h.catalogueSlug}/${h.position}`} className="shrink-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={imageUrl(h.catalogueSlug, h.position, 240)}
                    alt={`Kort ${h.position} i katalogen ${h.catalogueSlug}`}
                    width={240}
                    height={145}
                    loading="lazy"
                    className="h-auto w-40 border border-line sm:w-60"
                  />
                </Link>
                <div className="min-w-0">
                  <Link
                    href={`/kort/${h.catalogueSlug}/${h.position}`}
                    className="font-semibold text-kth-blue hover:underline"
                  >
                    Katalog {h.catalogueSlug}, kort {h.position}
                  </Link>
                  <Snippet text={h.snippet} />
                </div>
              </li>
            ))}
          </ul>
          <nav className="mt-6 flex gap-6 text-sm font-medium" aria-label="Sidor">
            {page > 1 && (
              <Link href={params({ sida: String(page - 1) })} className="text-kth-blue underline">
                ← Föregående
              </Link>
            )}
            {result.hits.length === PAGE_SIZE && page * PAGE_SIZE < result.total && (
              <Link href={params({ sida: String(page + 1) })} className="text-kth-blue underline">
                Nästa →
              </Link>
            )}
          </nav>
        </section>
      )}
    </div>
  );
}
