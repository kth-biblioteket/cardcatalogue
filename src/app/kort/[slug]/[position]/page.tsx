import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { imageUrl } from "@/lib/urls";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/kort/[slug]/[position]">): Promise<Metadata> {
  const { slug, position } = await params;
  return { title: `Katalog ${slug}, kort ${position}` };
}

export default async function CardPage({ params }: PageProps<"/kort/[slug]/[position]">) {
  const { slug, position: positionParam } = await params;
  const position = Number(positionParam);
  if (!Number.isInteger(position) || position < 1) notFound();

  const card = await db.card.findUnique({
    where: { catalogueSlug_position: { catalogueSlug: slug, position } },
    include: { catalogue: true },
  });
  if (!card || card.hidden) notFound();

  const { catalogue } = card;
  const last = catalogue.cardCount;
  const hop = (d: number) => Math.min(last, Math.max(1, position + d));

  // Subject path (A Mathematik > Ab Geometri ...): the subjects whose range contains this card, widest first.
  const subjects =
    catalogue.kind === "SYSTEMATIC"
      ? (
          await db.subject.findMany({
            where: { catalogueSlug: slug, startPosition: { lte: position }, endPosition: { gte: position } },
          })
        ).sort((a, b) => b.endPosition - b.startPosition - (a.endPosition - a.startPosition))
      : [];

  const nav: { label: string; to: number; title: string }[] = [
    { label: "−100", to: hop(-100), title: "100 kort bakåt" },
    { label: "−10", to: hop(-10), title: "10 kort bakåt" },
    { label: "←", to: hop(-1), title: "Föregående kort" },
    { label: "→", to: hop(1), title: "Nästa kort" },
    { label: "+10", to: hop(10), title: "10 kort framåt" },
    { label: "+100", to: hop(100), title: "100 kort framåt" },
  ];

  return (
    <div>
      <p className="text-sm">
        <Link href="/katalog" className="text-kth-blue underline">
          Kataloger
        </Link>{" "}
        ›{" "}
        <Link href={`/katalog/${slug}`} className="text-kth-blue underline">
          {catalogue.tabTitleSv}
        </Link>
        {subjects.map((s) => (
          <span key={s.id}>
            {" "}
            ›{" "}
            <Link href={`/kort/${slug}/${s.startPosition}`} className="text-kth-blue underline">
              {s.nameSv}
            </Link>
          </span>
        ))}
      </p>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold text-kth-navy">
          Kort {position.toLocaleString("sv-SE")} <span className="font-normal text-muted">av {last.toLocaleString("sv-SE")}</span>
        </h1>
        <nav aria-label="Bläddra" className="flex flex-wrap items-center gap-1">
          {nav.map((n) => (
            <Link
              key={n.label}
              href={`/kort/${slug}/${n.to}`}
              title={n.title}
              aria-label={n.title}
              aria-disabled={n.to === position}
              className="min-w-11 rounded border border-line px-3 py-1.5 text-center font-semibold hover:border-kth-blue hover:bg-kth-light-blue aria-disabled:pointer-events-none aria-disabled:opacity-40"
            >
              {n.label}
            </Link>
          ))}
          <form action={`/katalog/${slug}`} method="get" className="ml-2 flex items-center gap-1">
            <label htmlFor="pos" className="sr-only">
              Gå till kort nr
            </label>
            <input
              id="pos"
              name="pos"
              type="number"
              min={1}
              max={last}
              placeholder="Nr"
              required
              className="w-24 rounded border border-faint px-2 py-1.5"
            />
            <button type="submit" className="rounded bg-kth-blue px-3 py-1.5 font-semibold text-white hover:bg-kth-navy">
              Gå
            </button>
          </form>
        </nav>
      </div>

      <div className="mt-4 grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <figure>
          {card.hasImage ? (
            <a href={imageUrl(slug, position)} target="_blank" rel="noopener" title="Öppna originalbilden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={imageUrl(slug, position, 1600)}
                alt={card.ocrText ? `Katalogkort: ${card.ocrText.slice(0, 120)}` : `Katalogkort ${position}`}
                className="h-auto w-full border border-line bg-card"
              />
            </a>
          ) : (
            <p className="border border-line bg-card p-8 text-muted">Bilden saknas för det här kortet.</p>
          )}
          <figcaption className="mt-1 text-xs text-muted">Klicka på kortet för att öppna originalbilden.</figcaption>
        </figure>

        <aside>
          {card.ocrText && (
            <section>
              <h2 className="text-lg font-semibold">Text på kortet</h2>
              <p className="mt-1 text-xs text-muted">
                Maskinläst (OCR) och kan innehålla fel; originalbilden gäller.
              </p>
              <pre className="mt-2 whitespace-pre-wrap break-words rounded bg-kth-sand/40 p-3 font-sans text-sm">
                {card.ocrText}
              </pre>
            </section>
          )}
          {!card.ocrText && card.indexText && (
            <section>
              <h2 className="text-lg font-semibold">Första uppslagsordet på sidan</h2>
              <p className="mt-2 text-sm">{card.indexText}</p>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
