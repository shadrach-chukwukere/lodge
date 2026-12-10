import { supabase } from "./supabase";

export type AgentEntitlement = {
  user_id: string;
  plan_id: string | null;
  status: "inactive" | "pending" | "active" | "expired" | "cancelled";
  starts_at: string | null;
  expires_at: string | null;
  max_listings: number;
  payment_tx_ref: string | null;
};

export async function fetchMyAgentEntitlement() {
  const { data, error } = await supabase
    .from("agent_entitlements")
    .select(
      "user_id, plan_id, status, starts_at, expires_at, max_listings, payment_tx_ref",
    )
    .maybeSingle();

  if (error) throw error;
  return (data as AgentEntitlement | null) ?? null;
}

export async function reconcileExpiredEntitlement() {
  const { error } = await supabase.rpc("expire_agent_entitlements");
  if (error) throw error;
}
