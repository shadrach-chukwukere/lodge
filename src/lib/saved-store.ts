import type { Lodge } from "@/components/browser";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSyncExternalStore } from "react";
import { DEMO_SAVED } from "./demo-data";

const KEY = "saved-lodges";
type State = { items: Lodge[]; ready: boolean };

let state: State = { items: [], ready: false };
const listeners = new Set<() => void>();

function set(next: State) {
  state = next;
  listeners.forEach((listener) => listener());
}

// Load once; saves made while loading wait for this
const loaded = AsyncStorage.getItem(KEY)
  .then((value) => set({ items: value ? JSON.parse(value) : [], ready: true }))
  .catch(() => set({ items: [], ready: true }));

export async function toggleSaved(lodge: Lodge) {
  await loaded;
  const exists = state.items.some((l) => l.id === lodge.id);
  const items = exists
    ? state.items.filter((l) => l.id !== lodge.id)
    : [lodge, ...state.items]; // newest first
  set({ items, ready: true });
  AsyncStorage.setItem(KEY, JSON.stringify(items)).catch(() => {});
}

export function matchLodges(items: Lodge[], query: string) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return items.filter((l) => {
    const text =
      `${l.name} ${l.location} ${l.price} ${l.agent.name} ${l.shortNote}`.toLowerCase();
    return words.every((word) => text.includes(word));
  });
}

export function useSaved() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    () => state,
  );
}

export async function reloadSaved() {
  await loaded;
  const value = await AsyncStorage.getItem(KEY);
  const stored: Lodge[] = value ? JSON.parse(value) : [];
  const items = stored.length > 0 ? stored : __DEV__ ? DEMO_SAVED : [];
  set({ items, ready: true });
}
