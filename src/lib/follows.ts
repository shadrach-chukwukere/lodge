import { supabase } from "./supabase";

export async function isFollowing(followerId: string, agentId: string) {
  if (followerId === agentId) return false;

  const { data, error } = await supabase
    .from("follows")
    .select("follower_id")
    .eq("follower_id", followerId)
    .eq("agent_id", agentId)
    .maybeSingle();

  if (error) throw error;
  return Boolean(data);
}

export async function setFollowing(
  followerId: string,
  agentId: string,
  following: boolean,
) {
  if (following) {
    const { error } = await supabase.from("follows").upsert(
      { follower_id: followerId, agent_id: agentId },
      { onConflict: "follower_id,agent_id", ignoreDuplicates: true },
    );
    if (error) throw error;
    return;
  }

  const { error } = await supabase
    .from("follows")
    .delete()
    .eq("follower_id", followerId)
    .eq("agent_id", agentId);

  if (error) throw error;
}
