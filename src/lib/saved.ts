import { LODGE_FIELDS, mapLodge, type LodgeRow } from "./lodges";
import { supabase } from "./supabase";
import type { Lodge } from "./types";

export async function fetchSavedIds(userId: string) {
  const { data, error } = await supabase
    .from("saved_lodges")
    .select("lodge_id")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return ((data ?? []) as { lodge_id: string }[]).map((row) => row.lodge_id);
}

export async function fetchSavedLodges(userId: string): Promise<Lodge[]> {
  const ids = await fetchSavedIds(userId);
  if (ids.length === 0) return [];

  const { data, error } = await supabase
    .from("lodges")
    .select(LODGE_FIELDS)
    .in("id", ids);

  if (error) throw error;

  const byId = new Map(
    ((data ?? []) as unknown as LodgeRow[]).map((row) => {
      const lodge = mapLodge(row);
      return [lodge.id, lodge] as const;
    }),
  );

  return ids
    .map((id) => byId.get(id))
    .filter((lodge): lodge is Lodge => Boolean(lodge));
}

export async function setSaved(
  userId: string,
  lodgeId: string,
  saved: boolean,
) {
  if (saved) {
    const { error } = await supabase
      .from("saved_lodges")
      .upsert(
        { user_id: userId, lodge_id: lodgeId },
        { onConflict: "user_id,lodge_id", ignoreDuplicates: true },
      );
    if (error) throw error;
    return;
  }

  const { error } = await supabase
    .from("saved_lodges")
    .delete()
    .eq("user_id", userId)
    .eq("lodge_id", lodgeId);

  if (error) throw error;
}
