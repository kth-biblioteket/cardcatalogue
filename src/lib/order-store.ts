"use client";

import { useSyncExternalStore } from "react";

export type StoredItem = { slug: string; position: number; label: string };

const KEY = "cardcatalogue-order";
const EVENT = "cardcatalogue-order-change";
const EMPTY: StoredItem[] = [];

let cachedRaw: string | null = null;
let cached: StoredItem[] = EMPTY;

function read(): StoredItem[] {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    return EMPTY;
  }
  if (raw === cachedRaw) return cached;
  cachedRaw = raw;
  try {
    const data: unknown = raw ? JSON.parse(raw) : [];
    cached = Array.isArray(data) ? (data as StoredItem[]) : EMPTY;
  } catch {
    cached = EMPTY;
  }
  return cached;
}

function write(items: StoredItem[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(items));
  } catch {
    /* private mode: the list then only lives until the page is closed */
  }
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

export function useOrder(): StoredItem[] {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

export const addToOrder = (item: StoredItem) => {
  const items = read();
  if (!items.some((i) => i.slug === item.slug && i.position === item.position)) write([...items, item]);
};
export const removeFromOrder = (slug: string, position: number) =>
  write(read().filter((i) => !(i.slug === slug && i.position === position)));
export const clearOrder = () => write([]);
