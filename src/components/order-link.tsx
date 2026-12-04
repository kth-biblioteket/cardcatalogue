"use client";

import Link from "next/link";
import { useOrder } from "@/lib/order-store";

export function OrderLink({ className }: { className: string }) {
  const n = useOrder().length;
  return (
    <Link href="/bestall" className={className}>
      Beställning{n > 0 ? ` (${n})` : ""}
    </Link>
  );
}
