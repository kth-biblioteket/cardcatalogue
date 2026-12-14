import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ZoomImage } from "@/components/zoom-image";
import { requireRole } from "@/lib/auth";
import {
  formatNumber,
  getCatalogueConfig,
  unitFor,
  yearLabel,
} from "@/lib/catalogues";
import { db } from "@/lib/db";
import { imageUrl } from "@/lib/urls";
import { saveCard } from "../../../actions";

export const metadata: Metadata = { title: "Rätta kort" };

export default async function AdminCardPage({
  params,
  searchParams,
}: PageProps<"/admin/kort/[slug]/[position]">) {
  await requireRole("redaktor");
  const { slug, position: positionParam } = await params;
  const sp = await searchParams;
  const position = Number(positionParam);
  const cfg = getCatalogueConfig(slug);
  if (!cfg || !Number.isInteger(position) || position < 1) notFound();
  const card = await db.card.findUnique({
    where: { catalogueSlug_position: { catalogueSlug: slug, position } },
    include: { catalogue: { select: { cardCount: true, kind: true } } },
  });
  if (!card) notFound();
  const edit = await db.cardEdit.findUnique({
    where: { catalogueSlug_position: { catalogueSlug: slug, position } },
  });
  const unit = unitFor(card.catalogue.kind);
  const last = card.catalogue.cardCount;
  const importedOcr = edit ? edit.importedOcrText : card.ocrText;
  const label = `${unit.cap} ${formatNumber(position)}, ${yearLabel(cfg)}`;

  return (
    <div>
      <p className="text-sm">
        <Link href="/admin/kort" className="prose-link">
          Kort
        </Link>
      </p>
      <h1 className="mt-3 text-2xl sm:text-3xl">{label}</h1>
      <nav aria-label="Bläddra" className="mt-3 flex gap-6 text-sm">
        {position > 1 && (
          <Link
            href={`/admin/kort/${slug}/${position - 1}`}
            className="prose-link"
          >
            Föregående
          </Link>
        )}
        {position < last && (
          <Link
            href={`/admin/kort/${slug}/${position + 1}`}
            className="prose-link"
          >
            Nästa
          </Link>
        )}
        <Link href={`/kort/${slug}/${position}`} className="prose-link">
          Visa på sidan
        </Link>
      </nav>
      {sp.sparat && (
        <p
          role="status"
          className="mt-5 rounded-md bg-kth-pale px-4 py-3 font-medium"
        >
          Ändringen är sparad. Den gäller direkt i sökningen och på kortsidan.
        </p>
      )}
      {sp.oforandrat && (
        <p
          role="status"
          className="mt-5 rounded-md bg-kth-soft px-4 py-3 font-medium"
        >
          Inget är ändrat.
        </p>
      )}

      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,28rem)]">
        <div className="rounded-xl bg-kth-sand p-4 sm:p-6">
          {card.hasImage ? (
            <ZoomImage src={imageUrl(slug, position, 960)} alt={label} />
          ) : (
            <p className="rounded-md bg-white p-10 text-kth-muted">
              Bilden saknas för det här kortet.
            </p>
          )}
        </div>
        <form action={saveCard} className="space-y-5">
          <input type="hidden" name="slug" value={slug} />
          <input type="hidden" name="position" value={position} />
          <label className="flex items-start gap-3 font-semibold">
            <input
              type="checkbox"
              name="hidden"
              defaultChecked={card.hidden}
              className="mt-1 size-5 accent-kth-blue"
            />
            <span>
              Dölj {unit.one === "sida" ? "sidan" : "kortet"}
              <span className="block text-sm font-normal text-kth-muted">
                Det visas då inte på sidan, i sökningen eller i beställningen.
              </span>
            </span>
          </label>
          <label className="block font-semibold">
            Maskinläst text
            <textarea
              name="ocrText"
              rows={14}
              maxLength={20000}
              defaultValue={card.ocrText ?? ""}
              className="mt-1 block w-full rounded-md border border-kth-line bg-white px-3 py-2 text-base font-normal leading-relaxed"
            />
          </label>
          {edit && edit.ocrText !== null && (
            <details className="rounded-md border border-kth-line bg-white p-3">
              <summary className="cursor-pointer font-medium">
                Ursprunglig text
              </summary>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed">
                {importedOcr ?? "(ingen text)"}
              </p>
            </details>
          )}
          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              name="intent"
              value="save"
              className="inline-flex h-10 items-center rounded-md bg-kth-blue px-8 text-sm font-medium text-white shadow hover:bg-kth-blue/90"
            >
              Spara
            </button>
            {edit && (
              <button
                type="submit"
                name="intent"
                value="reset"
                className="inline-flex h-10 items-center rounded-md border border-kth-line bg-white px-5 text-sm font-medium shadow-sm hover:bg-kth-pale"
              >
                Ångra rättningar
              </button>
            )}
          </div>
          {edit && (
            <p className="text-sm text-kth-muted">
              Senast ändrad av {edit.editedBy}{" "}
              {edit.editedAt.toLocaleString("sv-SE")}.
            </p>
          )}
        </form>
      </div>
    </div>
  );
}
