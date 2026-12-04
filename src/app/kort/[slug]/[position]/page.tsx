import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AddToOrder } from "@/components/add-to-order";
import { formatNumber, unitFor } from "@/lib/catalogues";
import { db } from "@/lib/db";
import { imageUrl } from "@/lib/urls";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/kort/[slug]/[position]">): Promise<Metadata> {
  const { slug, position } = await params;
  const c = await db.catalogue.findUnique({ where: { slug }, select: { tabTitleSv: true, kind: true } });
  return { title: `${unitFor(c?.kind ?? "").cap} ${position}, ${c?.tabTitleSv ?? slug}` };
}

// Pill shaped steps, like spacefinder's toggles.
const step =
  "inline-flex min-w-10 items-center justify-center rounded-full bg-kth-soft px-3.5 py-2 text-sm font-medium hover:bg-kth-pale aria-disabled:pointer-events-none aria-disabled:opacity-40";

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
  const unit = unitFor(catalogue.kind);
  const last = catalogue.cardCount;
  const hop = (d: number) => Math.min(last, Math.max(1, position + d));
  const where = last > 1 ? ((position - 1) / (last - 1)) * 100 : 0;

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
    { label: "−100", to: hop(-100), title: `100 ${unit.many} bakåt` },
    { label: "−10", to: hop(-10), title: `10 ${unit.many} bakåt` },
    { label: "‹", to: hop(-1), title: `Föregående ${unit.one}` },
    { label: "›", to: hop(1), title: `Nästa ${unit.one}` },
    { label: "+10", to: hop(10), title: `10 ${unit.many} framåt` },
    { label: "+100", to: hop(100), title: `100 ${unit.many} framåt` },
  ];

  return (
    <div>
      <nav aria-label="Var du är" className="flex flex-wrap items-baseline gap-x-2 text-sm text-kth-muted">
        <Link href="/katalog" className="prose-link">
          Kataloger
        </Link>
        <span aria-hidden="true">/</span>
        <Link href={`/katalog/${slug}`} className="prose-link">
          {catalogue.tabTitleSv}
        </Link>
        {subjects.map((s) => (
          <span key={s.id} className="contents">
            <span aria-hidden="true">/</span>
            <Link href={`/kort/${slug}/${s.startPosition}`} className="prose-link">
              {s.nameSv}
            </Link>
          </span>
        ))}
      </nav>

      <div className="mt-4 flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <h1 className="text-2xl sm:text-3xl">
          {unit.cap} {formatNumber(position)}{" "}
          <span className="text-lg font-normal text-kth-muted">av {formatNumber(last)}</span>
        </h1>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <nav aria-label={`Bläddra bland ${unit.many}`} className="flex flex-wrap gap-1.5">
            {nav.map((n) => (
              <Link
                key={n.label}
                href={`/kort/${slug}/${n.to}`}
                title={n.title}
                aria-label={n.title}
                aria-disabled={n.to === position}
                className={step}
              >
                {n.label}
              </Link>
            ))}
          </nav>
          <form action={`/katalog/${slug}`} method="get" className="flex items-center gap-1.5">
            <label htmlFor="pos" className="sr-only">
              Gå till {unit.one} nummer
            </label>
            <input
              id="pos"
              name="pos"
              type="number"
              min={1}
              max={last}
              placeholder="Nummer"
              required
              className="w-28 rounded-full border border-kth-line bg-white px-4 py-2 text-sm"
            />
            <button
              type="submit"
              className="inline-flex h-9 items-center rounded-md bg-kth-blue px-5 text-sm font-medium text-white shadow hover:bg-kth-blue/90"
            >
              Gå
            </button>
          </form>
        </div>
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <figure>
          <div className="rounded-xl bg-kth-sand p-4 sm:p-6">
            {card.hasImage ? (
              <a href={imageUrl(slug, position)} target="_blank" rel="noopener" className="block rounded-sm">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={imageUrl(slug, position, 1600)}
                  alt={card.ocrText ? `${unit.cap} med texten: ${card.ocrText.slice(0, 160)}` : `${unit.cap} ${position}`}
                  className="scan h-auto w-full rounded-sm bg-white"
                />
              </a>
            ) : (
              <p className="rounded-md bg-white p-10 text-kth-muted">Bilden saknas för det här kortet.</p>
            )}
          </div>
          <figcaption className="mt-4">
            <div
              role="img"
              aria-label={`Läge i katalogen: ${unit.one} ${formatNumber(position)} av ${formatNumber(last)}`}
              className="relative h-1.5 overflow-hidden rounded-full bg-kth-line"
            >
              <div className="absolute inset-y-0 left-0 rounded-full bg-kth-blue" style={{ width: `${Math.max(where, 0.6)}%` }} />
            </div>
            <p className="mt-2 text-sm text-kth-muted">Klicka på bilden för att öppna originalet i full storlek.</p>
          </figcaption>
        </figure>

        <aside className="space-y-6">
          <AddToOrder
            slug={slug}
            position={position}
            label={`${unit.cap} ${formatNumber(position)}, ${catalogue.tabTitleSv}`}
          />
          {card.ocrText && (
            <section aria-labelledby="ocr" className="card-shadow rounded-xl bg-white p-5">
              <h2 id="ocr" className="text-lg">
                Text på {unit.one === "sida" ? "sidan" : "kortet"}
              </h2>
              <p className="mt-1 text-sm text-kth-muted">
                Texten är maskinläst och kan innehålla fel. Bilden är det som gäller.
              </p>
              <pre className="mt-3 whitespace-pre-wrap break-words font-sans text-base leading-relaxed">{card.ocrText}</pre>
            </section>
          )}
          {!card.ocrText && card.indexText && (
            <section aria-labelledby="idx" className="card-shadow rounded-xl bg-white p-5">
              <h2 id="idx" className="text-lg">
                Första uppslagsordet på sidan
              </h2>
              <p className="mt-2">{card.indexText}</p>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
