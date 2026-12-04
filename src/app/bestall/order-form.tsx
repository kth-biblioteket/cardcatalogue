"use client";

import Link from "next/link";
import { useActionState, useEffect } from "react";
import { clearOrder, removeFromOrder, useOrder } from "@/lib/order-store";
import { submitOrder, type OrderState } from "./actions";

const input = "mt-1 w-full rounded-md border border-kth-line bg-white px-3 py-2 text-base";
const err = "mt-1 text-sm font-medium text-red-700";

export function OrderForm() {
  const items = useOrder();
  const [state, action, pending] = useActionState<OrderState, FormData>(submitOrder, { status: "idle" });

  useEffect(() => {
    if (state.status === "sent") clearOrder();
  }, [state.status]);

  if (state.status === "sent") {
    return (
      <div role="status" className="card-shadow rounded-xl bg-white p-6">
        <h2 className="text-xl">Tack, beställningen är skickad</h2>
        <p className="mt-2 max-w-prose">Biblioteket svarar på e-postadressen du angav.</p>
        <p className="mt-4">
          <Link href="/" className="prose-link">
            Tillbaka till sökningen
          </Link>
        </p>
      </div>
    );
  }

  return (
    <form action={action} className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_24rem]" noValidate>
      <section aria-labelledby="lista">
        <h2 id="lista" className="text-xl">
          Det du beställer
        </h2>
        {items.length === 0 ? (
          <p className="mt-3 max-w-prose">
            Beställningen är tom. Öppna ett kort eller en sida i katalogen och välj <strong>Lägg i beställning</strong>.{" "}
            <Link href="/" className="prose-link">
              Sök i katalogerna
            </Link>
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-kth-line rounded-xl bg-white card-shadow">
            {items.map((i) => (
              <li key={`${i.slug}/${i.position}`} className="flex items-center justify-between gap-4 px-4 py-3">
                <Link href={`/kort/${i.slug}/${i.position}`} className="prose-link">
                  {i.label}
                </Link>
                <button
                  type="button"
                  onClick={() => removeFromOrder(i.slug, i.position)}
                  className="shrink-0 rounded text-sm font-medium text-kth-muted underline underline-offset-4 hover:text-foreground"
                  aria-label={`Ta bort ${i.label}`}
                >
                  Ta bort
                </button>
              </li>
            ))}
          </ul>
        )}
        {state.fields?.items && <p className={err}>{state.fields.items}</p>}
      </section>

      <section aria-labelledby="uppgifter" className="card-shadow h-fit rounded-xl bg-white p-5">
        <h2 id="uppgifter" className="text-xl">
          Dina uppgifter
        </h2>
        <input type="hidden" name="items" value={JSON.stringify(items.map(({ slug, position }) => ({ slug, position })))} />
        {/* Honeypot: hidden from people and from screen readers, filled in by simple bots. */}
        <div aria-hidden="true" className="absolute -left-[9999px]">
          <label>
            Lämna tomt
            <input type="text" name="website" tabIndex={-1} autoComplete="off" />
          </label>
        </div>

        <label className="mt-4 block font-medium">
          Namn
          <input name="name" required autoComplete="name" maxLength={200} className={input} aria-invalid={!!state.fields?.name} />
        </label>
        {state.fields?.name && <p className={err}>{state.fields.name}</p>}

        <label className="mt-4 block font-medium">
          E-post
          <input name="email" type="email" required autoComplete="email" maxLength={200} className={input} aria-invalid={!!state.fields?.email} />
        </label>
        {state.fields?.email && <p className={err}>{state.fields.email}</p>}

        <label className="mt-4 block font-medium">
          Meddelande <span className="font-normal text-kth-muted">(valfritt)</span>
          <textarea name="message" rows={5} maxLength={2000} className={input} />
        </label>

        {state.status === "error" && state.error && (
          <p role="alert" className={`${err} mt-4`}>
            {state.error}
          </p>
        )}

        <button
          type="submit"
          disabled={pending || items.length === 0}
          className="mt-5 inline-flex h-11 items-center rounded-md bg-kth-blue px-8 text-base font-medium text-white shadow hover:bg-kth-blue/90 disabled:opacity-50"
        >
          {pending ? "Skickar…" : "Skicka beställning"}
        </button>
      </section>
    </form>
  );
}
