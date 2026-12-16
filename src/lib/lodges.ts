import type { SelectedMedia } from "@/hooks/use-media-picker";
import { PRICE_RANGES } from "./filters";
import { formatPrice } from "./format";
import { supabase } from "./supabase";
import type { Lodge, LodgeCondition, LodgeMedia, MediaKind } from "./types";

export const LODGE_PAGE_SIZE = 12;

export type LodgeFilters = {
  query?: string;
  area?: string;
  condition?: LodgeCondition;
  price?: string;
  agentId?: string;
};

export type LodgePage = {
  items: Lodge[];
  nextOffset: number | undefined;
};

type AgentRow = {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  phone: string | null;
  is_verified: boolean;
};

type MediaRow = {
  id: string;
  kind: MediaKind;
  url: string;
  position: number;
};

export type LodgeRow = {
  id: string;
  agent_id: string;
  name: string;
  area: string;
  location: string;
  price_amount: number;
  condition: LodgeCondition;
  short_note: string;
  description: string;
  likes: number;
  is_published: boolean;
  created_at: string;
  agent: AgentRow | AgentRow[] | null;
  media: MediaRow[] | null;
};

export const LODGE_FIELDS = `
  id,
  agent_id,
  name,
  area,
  location,
  price_amount,
  condition,
  short_note,
  description,
  likes,
  is_published,
  created_at,
  agent:profiles!lodges_agent_id_fkey (
    id,
    full_name,
    avatar_url,
    phone,
    is_verified
  ),
  media:lodge_media (
    id,
    kind,
    url,
    position
  )
`;

export function mapLodge(row: LodgeRow): Lodge {
  const agent = Array.isArray(row.agent) ? row.agent[0] : row.agent;
  const media = [...(row.media ?? [])].sort((a, b) => a.position - b.position);

  return {
    id: row.id,
    agentId: row.agent_id,
    name: row.name,
    area: row.area,
    location: row.location,
    priceAmount: row.price_amount,
    price: formatPrice(row.price_amount),
    condition: row.condition,
    shortNote: row.short_note,
    description: row.description,
    likes: row.likes,
    isPublished: row.is_published,
    media,
    agent: {
      id: agent?.id ?? row.agent_id,
      name: agent?.full_name ?? "Agent",
      avatar: agent?.avatar_url ?? null,
      phone: agent?.phone ?? null,
      isVerified: agent?.is_verified ?? false,
    },
    createdAt: row.created_at,
  };
}

/** Strips filler words and punctuation before sending a websearch query. */
export function searchTerm(query?: string) {
  if (!query) return "";

  const stopWords = new Set([
    "a",
    "an",
    "the",
    "lodge",
    "lodges",
    "room",
    "rooms",
    "in",
    "near",
    "around",
    "at",
  ]);

  return query
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((word) => word && !stopWords.has(word))
    .join(" ");
}

export async function fetchLodges(
  filters: LodgeFilters,
  offset = 0,
  pageSize = LODGE_PAGE_SIZE,
): Promise<LodgePage> {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) throw authError;

  let request = supabase
    .from("lodges")
    .select(LODGE_FIELDS)
    .eq("is_published", true);

  // Exclude the current user's own lodges from public browsing. When viewing
  // a specific agent's listings, include everything that agent published.
  if (user && !filters.agentId) {
    request = request.neq("agent_id", user.id);
  }

  if (filters.agentId) {
    request = request.eq("agent_id", filters.agentId);
  }

  if (filters.condition) {
    request = request.eq("condition", filters.condition);
  }

  if (filters.area) {
    request = request.ilike("area", `${filters.area}%`);
  }

  if (filters.price) {
    const [min, max] = PRICE_RANGES[filters.price] ?? [0, Infinity];

    request = request.gte("price_amount", min);

    if (Number.isFinite(max)) {
      request = request.lte("price_amount", max);
    }
  }

  const term = searchTerm(filters.query);

  if (term) {
    request = request.textSearch("search_vector", term, {
      config: "simple",
      type: "websearch",
    });
  }

  const { data, error } = await request
    .order("created_at", { ascending: false })
    .range(offset, offset + pageSize - 1);

  if (error) throw error;

  const items = ((data ?? []) as unknown as LodgeRow[]).map(mapLodge);

  return {
    items,
    nextOffset: items.length === pageSize ? offset + pageSize : undefined,
  };
}

export async function fetchLodge(id: string) {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let request = supabase.from("lodges").select(LODGE_FIELDS).eq("id", id);

  if (user) {
    request = request.or(`is_published.eq.true,agent_id.eq.${user.id}`);
  } else {
    request = request.eq("is_published", true);
  }

  const { data, error } = await request.maybeSingle();

  if (error) throw error;
  return data ? mapLodge(data as unknown as LodgeRow) : null;
}

export async function fetchProperties(agentId: string) {
  const { data, error } = await supabase
    .from("lodges")
    .select(LODGE_FIELDS)
    .eq("agent_id", agentId)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return ((data ?? []) as unknown as LodgeRow[]).map(mapLodge);
}

export async function fetchAgentLodges(agentId: string) {
  const { data, error } = await supabase
    .from("lodges")
    .select(LODGE_FIELDS)
    .eq("agent_id", agentId)
    .eq("is_published", true)
    .order("created_at", { ascending: false })
    .limit(60);

  if (error) throw error;
  return ((data ?? []) as unknown as LodgeRow[]).map(mapLodge);
}

export type LodgeValues = {
  name: string;
  area: string;
  location: string;
  priceAmount: number;
  condition: LodgeCondition;
  shortNote: string;
  description: string;
  isPublished: boolean;
};

function toRow(values: LodgeValues) {
  return {
    name: values.name.trim(),
    area: values.area.trim(),
    location: values.location.trim(),
    price_amount: Math.round(values.priceAmount),
    condition: values.condition,
    short_note: values.shortNote.trim(),
    description: values.description.trim(),
    is_published: values.isPublished,
  };
}

export async function createLodge(agentId: string, values: LodgeValues) {
  const { data, error } = await supabase
    .from("lodges")
    .insert({ agent_id: agentId, ...toRow(values) })
    .select("id")
    .single();

  if (error) throw error;
  return (data as { id: string }).id;
}

export async function updateLodge(id: string, values: LodgeValues) {
  const { error } = await supabase
    .from("lodges")
    .update(toRow(values))
    .eq("id", id);

  if (error) throw error;
}

function extFromFile(file: SelectedMedia) {
  const extension = file.fileName.split(".").pop()?.toLowerCase();
  if (extension && /^[a-z0-9]{2,5}$/.test(extension)) return extension;
  return file.mediaType === "video" ? "mp4" : "jpg";
}

function storagePath(url: string) {
  const marker = "/storage/v1/object/public/lodge-media/";
  const index = url.indexOf(marker);
  return index >= 0
    ? decodeURIComponent(url.slice(index + marker.length))
    : null;
}

async function removeStoredMedia(media: LodgeMedia[]) {
  const paths = media
    .map((item) => storagePath(item.url))
    .filter((path): path is string => Boolean(path));

  if (paths.length === 0) return;
  const { error } = await supabase.storage.from("lodge-media").remove(paths);
  if (error) {
    console.warn("[lodges] Could not remove stored media", error.message);
  }
}

async function uploadMedia(
  userId: string,
  lodgeId: string,
  files: SelectedMedia[],
  startPosition: number,
) {
  const rows: {
    lodge_id: string;
    kind: MediaKind;
    url: string;
    position: number;
  }[] = [];
  const uploadedPaths: string[] = [];

  try {
    for (const [index, file] of files.entries()) {
      const path = `${userId}/${lodgeId}/${Date.now()}-${index}.${extFromFile(file)}`;
      const buffer = await file.file.arrayBuffer();
      const { error } = await supabase.storage
        .from("lodge-media")
        .upload(path, buffer, {
          contentType: file.mimeType,
          upsert: false,
        });

      if (error) throw error;
      uploadedPaths.push(path);

      const { data } = supabase.storage.from("lodge-media").getPublicUrl(path);
      rows.push({
        lodge_id: lodgeId,
        kind: file.mediaType,
        url: data.publicUrl,
        position: startPosition + index,
      });
    }
  } catch (error) {
    if (uploadedPaths.length > 0) {
      await supabase.storage.from("lodge-media").remove(uploadedPaths);
    }
    throw error;
  }

  return { rows, paths: uploadedPaths };
}

async function syncMedia({
  userId,
  lodgeId,
  newFiles,
  removedMedia,
}: {
  userId: string;
  lodgeId: string;
  newFiles: SelectedMedia[];
  removedMedia: LodgeMedia[];
}) {
  let uploadedPaths: string[] = [];
  let uploadedUrls: string[] = [];

  if (newFiles.length > 0) {
    const { data: last } = await supabase
      .from("lodge_media")
      .select("position")
      .eq("lodge_id", lodgeId)
      .order("position", { ascending: false })
      .limit(1)
      .maybeSingle();

    const startPosition =
      ((last as { position?: number } | null)?.position ?? -1) + 1;
    const { rows, paths } = await uploadMedia(
      userId,
      lodgeId,
      newFiles,
      startPosition,
    );

    const { error } = await supabase.from("lodge_media").insert(rows);
    if (error) {
      if (paths.length > 0) {
        await supabase.storage.from("lodge-media").remove(paths);
      }
      throw error;
    }

    uploadedPaths = paths;
    uploadedUrls = rows.map((row) => row.url);
  }

  if (removedMedia.length > 0) {
    const ids = removedMedia.map((item) => item.id);
    const { error } = await supabase.from("lodge_media").delete().in("id", ids);
    if (error) {
      // Roll back newly added media so the listing keeps its previous media.
      if (uploadedUrls.length > 0) {
        const { error: rollbackError } = await supabase
          .from("lodge_media")
          .delete()
          .eq("lodge_id", lodgeId)
          .in("url", uploadedUrls);
        if (rollbackError) {
          console.warn(
            "[lodges] Could not roll back new media",
            rollbackError.message,
          );
        }
      }
      if (uploadedPaths.length > 0) {
        const { error: storageError } = await supabase.storage
          .from("lodge-media")
          .remove(uploadedPaths);
        if (storageError) {
          console.warn(
            "[lodges] Could not roll back uploaded media",
            storageError.message,
          );
        }
      }
      throw error;
    }
    await removeStoredMedia(removedMedia);
  }
}

export async function saveLodge({
  userId,
  lodgeId,
  values,
  newFiles = [],
  removedMedia = [],
}: {
  userId: string;
  lodgeId?: string;
  values: LodgeValues;
  newFiles?: SelectedMedia[];
  removedMedia?: LodgeMedia[];
}) {
  const isNew = !lodgeId;
  const id = lodgeId ?? (await createLodge(userId, values));

  try {
    if (lodgeId) {
      await updateLodge(lodgeId, values);
    }

    await syncMedia({ userId, lodgeId: id, newFiles, removedMedia });
    return id;
  } catch (error) {
    if (isNew) {
      const { error: rollbackError } = await supabase
        .from("lodges")
        .delete()
        .eq("id", id);
      if (rollbackError) {
        console.warn(
          "[lodges] Could not roll back unsaved lodge",
          rollbackError.message,
        );
      }
    }
    throw error;
  }
}

export async function deleteLodge(lodge: Lodge) {
  const { error } = await supabase.from("lodges").delete().eq("id", lodge.id);
  if (error) throw error;

  // Remove files after the row so a failed delete never leaves a live
  // listing pointing at missing media.
  await removeStoredMedia(lodge.media);
}

export async function reportLodge(
  lodgeId: string,
  reporterId: string,
  reason: "scam" | "bad_info" | "unavailable" | "other",
) {
  const { error } = await supabase.from("reports").insert({
    lodge_id: lodgeId,
    reporter_id: reporterId,
    reason,
  });

  if (error) throw error;
}
