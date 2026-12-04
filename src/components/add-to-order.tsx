"use client";

import { Check, Plus } from "lucide-react";
import Link from "next/link";
import { addToOrder, removeFromOrder, useOrder } from "@/lib/order-store";

/** `compact` is the small variant for the hit list: no link to the order, and the item named for screen readers. */
export function AddToOrder({
  slug,
  position,
  label,
  compact = false,
}: {
  slug: string;
  position: number;
  label: string;
  compact?: boolean;
}) {
  const items = useOrder();
  const inOrder = items.some((i) => i.slug === slug && i.position === position);
  return (
    <div className={compact ? "" : "flex flex-wrap items-center gap-3"}>
      <button
        type="button"
        onClick={() => (inOrder ? removeFromOrder(slug, position) : addToOrder({ slug, position, label }))}
        aria-pressed={inOrder}
        aria-label={compact ? `${inOrder ? "Finns i beställningen" : "Lägg i beställning"}: ${label}` : undefined}
        className={`inline-flex items-center gap-2 rounded-md text-sm font-medium ${compact ? "h-8 px-3" : "h-10 px-5"} ${
          inOrder
            ? "border border-kth-line bg-white shadow-sm hover:bg-kth-pale"
            : "bg-kth-blue text-white shadow hover:bg-kth-blue/90"
        }`}
      >
        {inOrder ? <Check aria-hidden="true" className="size-4" /> : <Plus aria-hidden="true" className="size-4" />}
        {inOrder ? "Finns i beställningen" : "Lägg i beställning"}
      </button>
      {!compact && items.length > 0 && (
        <Link href="/bestall" className="prose-link text-sm">
          Gå till beställningen ({items.length})
        </Link>
      )}
    </div>
  );
}
