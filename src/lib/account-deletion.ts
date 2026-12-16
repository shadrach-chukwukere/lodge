import { supabase } from "./supabase";

export type AccountDeletionRequest = {
  id: string;
  user_id: string;
  reason: string | null;
  status: "pending" | "approved" | "rejected";
  created_at: string;
  reviewed_at: string | null;
};

const REQUEST_FIELDS = "id, user_id, reason, status, created_at, reviewed_at";

export async function fetchPendingDeletionRequest(userId: string) {
  const { data, error } = await supabase
    .from("account_deletion_requests")
    .select(REQUEST_FIELDS)
    .eq("user_id", userId)
    .eq("status", "pending")
    .maybeSingle();

  if (error) throw error;
  return (data as AccountDeletionRequest | null) ?? null;
}

export async function requestAccountDeletion(userId: string, reason?: string) {
  const { data, error } = await supabase
    .from("account_deletion_requests")
    .insert({
      user_id: userId,
      reason: reason?.trim() || null,
    })
    .select(REQUEST_FIELDS)
    .single();

  if (error) throw error;
  return data as AccountDeletionRequest;
}

export async function cancelAccountDeletionRequest(id: string) {
  const { error } = await supabase
    .from("account_deletion_requests")
    .delete()
    .eq("id", id)
    .eq("status", "pending");

  if (error) throw error;
}
