import nodemailer from "nodemailer";

export const MAX_ITEMS = 50;
export const MAX_MESSAGE = 2000;

export type OrderItem = { slug: string; position: number };

export type OrderMail = {
  name: string;
  email: string;
  message: string;
  lines: { label: string; url: string }[];
};

/** Plain, loose check: the library answers by hand, so a typo is the only thing worth catching. */
export function isEmail(value: string): boolean {
  return value.length <= 200 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function transport() {
  const host = process.env.SMTP_HOST;
  if (!host) {
    // Without SMTP settings the mail is only written to the log, and only outside production.
    if (process.env.NODE_ENV === "production") throw new Error("SMTP_HOST saknas");
    return nodemailer.createTransport({ jsonTransport: true });
  }
  const port = Number(process.env.SMTP_PORT ?? 587);
  return nodemailer.createTransport({
    host,
    port,
    secure: process.env.SMTP_SECURE ? process.env.SMTP_SECURE === "true" : port === 465,
    // The internal relay may present a certificate that does not validate. Verification stays on unless
    // SMTP_ALLOW_SELF_SIGNED=true, which turns it off for the STARTTLS upgrade only.
    tls: process.env.SMTP_ALLOW_SELF_SIGNED === "true" ? { rejectUnauthorized: false } : undefined,
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD ?? "" } : undefined,
  });
}

export async function sendOrderMail(o: OrderMail): Promise<void> {
  const to = process.env.ORDER_TO;
  if (!to) throw new Error("ORDER_TO saknas");
  const from = process.env.MAIL_FROM ?? to;
  const body = [
    `Namn: ${o.name}`,
    `E-post: ${o.email}`,
    "",
    `Beställt (${o.lines.length}):`,
    ...o.lines.map((l, i) => `${i + 1}. ${l.label}\n   ${l.url}`),
    "",
    o.message ? `Meddelande:\n${o.message}` : "Inget meddelande.",
  ].join("\n");

  const info = await transport().sendMail({
    from: `Kortkatalogen <${from}>`,
    to,
    replyTo: `${o.name.replace(/[<>",]/g, "")} <${o.email}>`,
    subject: `Beställning från Kortkatalogen (${o.lines.length})`,
    text: body,
  });
  if (!process.env.SMTP_HOST) console.log("[beställning, ej skickad: SMTP_HOST saknas]\n" + (info as { message?: string }).message);
}
