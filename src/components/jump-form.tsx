"use client";

import { useRouter } from "next/navigation";
import type { FormEvent } from "react";

/**
 * "Gå till kort nummer". With JavaScript it goes straight to /kort/<katalog>/<nummer>. Without it the form is
 * submitted to the catalogue page (?pos=N), which redirects to the same address.
 */
export function JumpForm({
  slug,
  max,
  unit,
  fallbackAction,
  variant,
}: {
  slug: string;
  max: number;
  unit: string;
  /** The catalogue page with BASE_PATH, from appUrl() on the server */
  fallbackAction: string;
  variant: "card" | "catalogue";
}) {
  const router = useRouter();

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    const value = Number(new FormData(e.currentTarget).get("pos"));
    if (!Number.isInteger(value) || value < 1) return;
    e.preventDefault();
    router.push(`/kort/${slug}/${Math.min(value, max)}`);
  }

  const button =
    variant === "card"
      ? "inline-flex h-9 items-center rounded-md bg-kth-blue px-5 text-sm font-medium text-white shadow hover:bg-kth-blue/90"
      : "inline-flex h-10 items-center rounded-md bg-kth-blue px-6 text-sm font-medium text-white shadow hover:bg-kth-blue/90";

  return (
    <form
      action={fallbackAction}
      method="get"
      onSubmit={onSubmit}
      className={variant === "card" ? "flex items-center gap-1.5" : "flex items-end gap-2"}
    >
      <div>
        <label htmlFor="pos" className={variant === "card" ? "sr-only" : "block text-sm font-medium"}>
          Gå till {unit} nummer
        </label>
        <input
          id="pos"
          name="pos"
          type="number"
          min={1}
          max={max}
          required
          placeholder={variant === "card" ? "Nummer" : undefined}
          className={
            variant === "card"
              ? "w-28 rounded-full border border-kth-line bg-white px-4 py-2 text-sm"
              : "mt-1 w-36 rounded-md border border-kth-line bg-white px-3 py-2"
          }
        />
      </div>
      <button type="submit" className={button}>
        Gå
      </button>
    </form>
  );
}
