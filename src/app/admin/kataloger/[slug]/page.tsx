import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import {
  catalogueLabel,
  getCatalogueConfig,
  yearLabel,
} from "@/lib/catalogues";
import { db } from "@/lib/db";
import { saveCatalogueInfo } from "../../actions";

export const metadata: Metadata = { title: "Text om katalogen" };

const field =
  "mt-1 block w-full rounded-md border border-kth-line bg-white px-3 py-2 text-base leading-relaxed";

export default async function AdminCataloguePage({
  params,
  searchParams,
}: PageProps<"/admin/kataloger/[slug]">) {
  await requireRole("innehall");
  const { slug } = await params;
  const { sparat } = await searchParams;
  const cfg = getCatalogueConfig(slug);
  const catalogue = cfg
    ? await db.catalogue.findUnique({ where: { slug } })
    : null;
  if (!cfg || !catalogue) notFound();
  const info = await db.catalogueInfo.findUnique({
    where: { catalogueSlug: slug },
  });

  return (
    <div>
      <p className="text-sm">
        <Link href="/admin/kataloger" className="prose-link">
          Kataloger
        </Link>
      </p>
      <h1 className="mt-3 text-3xl font-bold sm:text-4xl">{yearLabel(cfg)}</h1>
      <p className="mt-1 text-lg font-semibold">{catalogueLabel(cfg)}</p>
      {sparat && (
        <p
          role="status"
          className="mt-5 max-w-3xl rounded-md bg-kth-pale px-4 py-3 font-medium"
        >
          Texten är sparad. Den visas nu på katalogens sida.
        </p>
      )}
      <form action={saveCatalogueInfo} className="mt-6 max-w-3xl space-y-6">
        <input type="hidden" name="slug" value={slug} />
        <label className="block font-semibold">
          Text om katalogen
          <textarea name="intro" rows={9} maxLength={5000} defaultValue={info?.intro ?? ""} className={`${field} font-normal`} />
        </label>
        <p className="text-sm text-kth-muted">
          Vanlig text. Tomma rader blir nya stycken. Lämna fältet tomt för att
          ta bort texten.
          {info && (
            <>
              {" "}
              Senast ändrad av {info.editedBy}{" "}
              {info.editedAt.toLocaleString("sv-SE")}.
            </>
          )}
        </p>
        <div className="flex flex-wrap gap-3">
          <button
            type="submit"
            className="inline-flex h-10 items-center rounded-md bg-kth-blue px-8 text-sm font-medium text-white shadow hover:bg-kth-blue/90"
          >
            Spara
          </button>
          <Link
            href={`/katalog/${slug}`}
            className="inline-flex h-10 items-center rounded-md border border-kth-line bg-white px-5 text-sm font-medium shadow-sm hover:bg-kth-pale"
          >
            Visa katalogens sida
          </Link>
        </div>
      </form>
    </div>
  );
}
