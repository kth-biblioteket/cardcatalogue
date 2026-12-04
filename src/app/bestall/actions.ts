"use server";

import { headers } from "next/headers";
import { getCatalogueConfig, unitFor } from "@/lib/catalogues";
import { db } from "@/lib/db";
import { isEmail, MAX_ITEMS, MAX_MESSAGE, sendOrderMail, type OrderItem } from "@/lib/order";

export type OrderState = {
  status: "idle" | "sent" | "error";
  error?: string;
  fields?: { name?: string; email?: string; items?: string };
};

// A few orders per hour and address is plenty for people; this only stops a script. In memory, per instance.
const recent = new Map<string, number[]>();
function tooMany(key: string): boolean {
  const now = Date.now();
  const hits = (recent.get(key) ?? []).filter((t) => now - t < 3_600_000);
  hits.push(now);
  recent.set(key, hits);
  return hits.length > 5;
}

function parseItems(raw: string): OrderItem[] {
  try {
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    const seen = new Set<string>();
    const items: OrderItem[] = [];
    for (const x of data) {
      const slug = typeof x?.slug === "string" ? x.slug : "";
      const position = Number(x?.position);
      if (!getCatalogueConfig(slug) || !Number.isInteger(position) || position < 1) continue;
      if (seen.has(`${slug}/${position}`)) continue;
      seen.add(`${slug}/${position}`);
      items.push({ slug, position });
    }
    return items.slice(0, MAX_ITEMS);
  } catch {
    return [];
  }
}

export async function submitOrder(_prev: OrderState, formData: FormData): Promise<OrderState> {
  // Honeypot: real visitors never see or fill this field.
  if (String(formData.get("website") ?? "") !== "") return { status: "sent" };

  const name = String(formData.get("name") ?? "").trim().slice(0, 200);
  const email = String(formData.get("email") ?? "").trim();
  const message = String(formData.get("message") ?? "").trim().slice(0, MAX_MESSAGE);
  const items = parseItems(String(formData.get("items") ?? "[]"));

  const fields: NonNullable<OrderState["fields"]> = {};
  if (!name) fields.name = "Skriv ditt namn.";
  if (!isEmail(email)) fields.email = "Skriv en giltig e-postadress, till exempel namn@kth.se.";
  if (items.length === 0) fields.items = "Beställningen är tom. Lägg till kort eller sidor först.";
  if (Object.keys(fields).length > 0) return { status: "error", error: "Rätta uppgifterna som är markerade.", fields };

  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "okänd";
  if (tooMany(`${ip}|${email.toLowerCase()}`)) {
    return { status: "error", error: "Du har skickat många beställningar på kort tid. Vänta en stund eller kontakta biblioteket." };
  }

  // Only cards that exist and are visible can be ordered, and the labels come from the database.
  const found = await db.card.findMany({
    where: { hidden: false, OR: items.map((i) => ({ catalogueSlug: i.slug, position: i.position })) },
    select: { catalogueSlug: true, position: true },
  });
  const ok = new Set(found.map((c) => `${c.catalogueSlug}/${c.position}`));
  const titles = new Map((await db.catalogue.findMany({ select: { slug: true, tabTitleSv: true } })).map((c) => [c.slug, c.tabTitleSv]));
  const base = (process.env.APP_URL ?? "").replace(/\/$/, "") + (process.env.BASE_PATH ?? "");
  const lines = items
    .filter((i) => ok.has(`${i.slug}/${i.position}`))
    .map((i) => {
      const cfg = getCatalogueConfig(i.slug)!;
      return { label: `${unitFor(cfg.kind).cap} ${i.position}, ${titles.get(i.slug) ?? i.slug}`, url: `${base}/kort/${i.slug}/${i.position}` };
    });
  if (lines.length === 0) return { status: "error", error: "Ingen av de valda posterna finns i katalogen.", fields: { items: "Beställningen är tom." } };

  try {
    await sendOrderMail({ name, email, message, lines });
  } catch (e) {
    console.error("Beställningen kunde inte skickas", e);
    return { status: "error", error: "Beställningen kunde inte skickas just nu. Försök igen senare eller kontakta biblioteket." };
  }
  return { status: "sent" };
}
