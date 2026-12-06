import type { Lodge } from "@/components/browser";
import type { Filters } from "./filters";
import { useSyncExternalStore } from "react";
import { searchLodges } from "./lodges";

// One shared list: the grid and the viewer both read it
type State = {
  query: string;
  filters: Filters;
  items: Lodge[];
  page: number;
  hasMore: boolean;
  loading: boolean;
  error: boolean;
};

let state: State = {
  query: "",
  filters: {},
  items: [],
  page: 0,
  hasMore: true,
  loading: false,
  error: false,
};
let version = 0; // ignores replies from older searches
const listeners = new Set<() => void>();

function set(patch: Partial<State>) {
  state = { ...state, ...patch };
  listeners.forEach((listener) => listener());
}

export async function loadMore() {
  if (state.loading || !state.hasMore) return;
  const { query, page, filters } = state;
  const current = version;
  set({ loading: true, error: false });
  try {
    const result = await searchLodges(query, page, filters);
    if (current !== version) return;
    set({
      items: [...state.items, ...result.items],
      page: page + 1,
      hasMore: result.hasMore,
      loading: false,
    });
  } catch {
    if (current === version) set({ loading: false, error: true });
  }
}

export function startSearch(query: string) {
  if (query === state.query && state.items.length > 0) return; // cached
  restart({ query });
}

export function setFilters(filters: Filters) {
  restart({ filters });
}

function restart(patch: Partial<State>) {
  version++;
  set({ ...patch, items: [], page: 0, hasMore: true, loading: false, error: false });
  if (state.query) loadMore();
}

export function useSearch() {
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
