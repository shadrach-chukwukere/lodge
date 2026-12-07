import type { User } from "@supabase/supabase-js";

import type { SelectedMedia } from "@/hooks/use-media-picker";
import { isFollowing } from "./follows";
import { fetchAgentLodges } from "./lodges";
import { supabase } from "./supabase";
import type { AgentProfile, Lodge, Profile, UserRole } from "./types";

type ProfileRow = {
  id: string;
  role: UserRole;
  full_name: string | null;
  avatar_url: string | null;
  phone: string | null;
  bio: string | null;
  rating: number | string;
  reviews_count: number;
  is_verified: boolean;
  push_enabled: boolean;
  created_at: string;
};

export type AgentOverviewRow = {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  phone: string | null;
  bio: string | null;
  is_verified: boolean;
  rating: number | string;
  reviews_count: number;
  listing_count: number | string;
  follower_count: number | string;
  created_at: string;
};

export function mapProfile(row: ProfileRow): Profile {
  return {
    id: row.id,
    role: row.role,
    full_name: row.full_name,
    avatar_url: row.avatar_url,
    phone: row.phone,
    bio: row.bio,
    rating: Number(row.rating) || 0,
    reviews_count: row.reviews_count ?? 0,
    is_verified: row.is_verified,
    push_enabled: row.push_enabled,
    created_at: row.created_at,
  };
}

export async function fetchProfile(id: string) {
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) throw error;
  return data ? mapProfile(data as ProfileRow) : null;
}

/**
 * Creates the profile if the auth trigger has not run yet. Existing profile
 * fields are left untouched so a user's edits are never overwritten by Google.
 */
export async function ensureProfile(user: User, upgradeToAgent = false) {
  const metadata = (user.user_metadata ?? {}) as Record<string, unknown>;
  const fullName =
    (metadata.full_name as string | undefined) ??
    (metadata.name as string | undefined) ??
    null;
  const avatarUrl =
    (metadata.avatar_url as string | undefined) ??
    (metadata.picture as string | undefined) ??
    null;

  const { error } = await supabase.from("profiles").upsert(
    {
      id: user.id,
      full_name: fullName,
      avatar_url: avatarUrl,
    },
    { onConflict: "id", ignoreDuplicates: true },
  );

  if (error) throw error;

  if (upgradeToAgent) {
    const { error: roleError } = await supabase
      .from("profiles")
      .update({ role: "agent" })
      .eq("id", user.id);

    if (roleError) throw roleError;
  }

  const profile = await fetchProfile(user.id);
  if (!profile) throw new Error("Could not load your profile.");
  return profile;
}

export async function upgradeToAgent(id: string) {
  const { data, error } = await supabase
    .from("profiles")
    .update({ role: "agent" })
    .eq("id", id)
    .select("*")
    .single();

  if (error) throw error;
  return mapProfile(data as ProfileRow);
}

export async function updateProfileRow(
  id: string,
  patch: Partial<
    Pick<Profile, "full_name" | "phone" | "bio" | "avatar_url" | "push_enabled">
  >,
) {
  const { data, error } = await supabase
    .from("profiles")
    .update(patch)
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    console.log({
      message: error.message,
      code: error.code,
      details: error.details,
      hint: error.hint,
      userId: id,
    });

    throw error;
  }
  return mapProfile(data as ProfileRow);
}

export async function fetchAgentOverview(id: string) {
  const { data, error } = await supabase
    .from("agent_overview")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) throw error;
  return (data as AgentOverviewRow | null) ?? null;
}

export async function fetchAgent(
  id: string,
  viewerId?: string,
): Promise<{ agent: AgentProfile; lodges: Lodge[] } | null> {
  const overview = await fetchAgentOverview(id);
  if (!overview) return null;

  const [following, lodges] = await Promise.all([
    viewerId && viewerId !== id ? isFollowing(viewerId, id) : false,
    fetchAgentLodges(id),
  ]);

  return {
    agent: {
      id: overview.id,
      name: overview.full_name ?? "Agent",
      avatar: overview.avatar_url,
      phone: overview.phone,
      bio: overview.bio,
      isVerified: overview.is_verified,
      rating: Number(overview.rating) || 0,
      reviews: overview.reviews_count ?? 0,
      followers: Number(overview.follower_count) || 0,
      listings: Number(overview.listing_count) || 0,
      isFollowing: following,
      isSelf: viewerId === id,
    },
    lodges,
  };
}

async function uploadAvatar(userId: string, file: SelectedMedia) {
  const extension = file.fileName.split(".").pop()?.toLowerCase() ?? "jpg";
  const path = `${userId}/avatar-${Date.now()}.${extension}`;
  const buffer = await file.file.arrayBuffer();

  const { error } = await supabase.storage
    .from("avatars")
    .upload(path, buffer, {
      contentType: file.mimeType,
      upsert: true,
    });

  if (error) throw error;

  const { data } = supabase.storage.from("avatars").getPublicUrl(path);
  return data.publicUrl;
}

export async function saveProfile({
  id,
  fullName,
  phone,
  bio,
  avatar,
}: {
  id: string;
  fullName: string;
  phone: string;
  bio: string;
  avatar?: SelectedMedia | null;
}) {
  const avatarUrl = avatar ? await uploadAvatar(id, avatar) : undefined;

  return updateProfileRow(id, {
    full_name: fullName.trim() || null,
    phone: phone.trim() || null,
    bio: bio.trim() || null,
    ...(avatarUrl ? { avatar_url: avatarUrl } : {}),
  });
}
