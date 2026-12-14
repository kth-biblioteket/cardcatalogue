"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { destroySession, requireRole } from "@/lib/auth";
import { searchTextOf } from "@/lib/card-text";
import { db } from "@/lib/db";

export async function logout() {
  await destroySession();
  redirect("/admin/login");
}

const MAX_INTRO = 5000;
const MAX_OCR = 20000;

/** Same line breaks and no stray blank ends, so that a text is compared with the imported one on its words */
const normalise = (text: string | null | undefined) =>
  (text ?? "").replace(/\r\n?/g, "\n").trim();

export async function saveCatalogueInfo(formData: FormData) {
  const user = await requireRole("innehall");
  const input = z
    .object({
      slug: z.string().min(1).max(40),
      intro: z.string().max(MAX_INTRO),
    })
    .parse({
      slug: formData.get("slug"),
      intro: formData.get("intro") ?? "",
    });
  const catalogue = await db.catalogue.findUnique({
    where: { slug: input.slug },
    select: { slug: true },
  });
  if (!catalogue) redirect("/admin/kataloger");

  const intro = normalise(input.intro) || null;
  await db.$transaction([
    db.catalogueInfo.upsert({
      where: { catalogueSlug: input.slug },
      create: {
        catalogueSlug: input.slug,
        intro,
        editedBy: user.email,
      },
      update: { intro, editedBy: user.email, editedAt: new Date() },
    }),
    db.adminLog.create({
      data: {
        who: user.email,
        target: `katalog ${input.slug}`,
        action: "text om katalogen ändrad",
      },
    }),
  ]);
  redirect(`/admin/kataloger/${input.slug}?sparat=1`);
}

/**
 * Hides a card and/or corrects its OCR text. The correction is kept in CardEdit (the import puts it back) and written to
 * the card at once, with the search text rebuilt, so the search sees it directly. If the card ends up equal to the
 * import again, the CardEdit row is removed. intent=reset undoes the corrections.
 */
export async function saveCard(formData: FormData) {
  const user = await requireRole("redaktor");
  const input = z
    .object({
      slug: z.string().min(1).max(40),
      position: z.coerce.number().int().min(1),
      ocrText: z.string().max(MAX_OCR),
      intent: z.enum(["save", "reset"]),
    })
    .parse({
      slug: formData.get("slug"),
      position: formData.get("position"),
      ocrText: formData.get("ocrText") ?? "",
      intent: formData.get("intent") ?? "save",
    });
  const wantedHidden = formData.get("hidden") === "on";
  const key = {
    catalogueSlug_position: {
      catalogueSlug: input.slug,
      position: input.position,
    },
  };

  const back = `/admin/kort/${input.slug}/${input.position}`;
  const outcome = await db.$transaction(async (tx) => {
    const card = await tx.card.findUnique({ where: key });
    if (!card) return null;
    const edit = await tx.cardEdit.findUnique({ where: key });
    const importedHidden = edit ? edit.importedHidden : card.hidden;
    const importedOcr = edit ? edit.importedOcrText : card.ocrText;

    const hidden = input.intent === "reset" ? importedHidden : wantedHidden;
    const ocr =
      input.intent === "reset"
        ? normalise(importedOcr)
        : normalise(input.ocrText);
    const hiddenOverride = hidden !== importedHidden ? hidden : null;
    const ocrOverride = ocr !== normalise(importedOcr) ? ocr : null;

    const nowOcr = ocrOverride === null ? importedOcr : ocrOverride || null;
    await tx.card.update({
      where: key,
      data: {
        hidden: hiddenOverride ?? importedHidden,
        ocrText: nowOcr,
        searchText: searchTextOf(nowOcr, card.indexText),
      },
    });

    const changes: string[] = [];
    if (hiddenOverride !== null)
      changes.push(hiddenOverride ? "dolt" : "synligt");
    if (ocrOverride !== null) changes.push("OCR-text rättad");
    if (hiddenOverride === null && ocrOverride === null) {
      if (edit) {
        await tx.cardEdit.delete({ where: key });
        changes.push("rättningar borttagna");
      }
    } else {
      await tx.cardEdit.upsert({
        where: key,
        create: {
          catalogueSlug: input.slug,
          position: input.position,
          hidden: hiddenOverride,
          ocrText: ocrOverride,
          importedHidden,
          importedOcrText: importedOcr,
          editedBy: user.email,
        },
        update: {
          hidden: hiddenOverride,
          ocrText: ocrOverride,
          editedBy: user.email,
          editedAt: new Date(),
        },
      });
    }
    if (changes.length) {
      await tx.adminLog.create({
        data: {
          who: user.email,
          target: `kort ${input.slug}/${input.position}`,
          action: changes.join(", "),
        },
      });
    }
    return changes.length ? "sparat" : "ingen";
  });

  if (outcome === null) redirect("/admin/kort");
  redirect(`${back}?${outcome === "sparat" ? "sparat=1" : "oforandrat=1"}`);
}
