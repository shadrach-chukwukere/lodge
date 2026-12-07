import type { LodgeFilters } from "./lodges";

export const queryKeys = {
  profile: (id: string) => ["profile", id] as const,
  lodges: (filters: LodgeFilters) => ["lodges", filters] as const,
  lodge: (id: string) => ["lodge", id] as const,
  properties: (agentId: string) => ["properties", agentId] as const,
  agent: (id: string) => ["agent", id] as const,
  agentOverview: (id: string) => ["agent-overview", id] as const,
  savedIds: (userId: string) => ["saved-ids", userId] as const,
  savedLodges: (userId: string) => ["saved-lodges", userId] as const,
  notifications: (userId: string) => ["notifications", userId] as const,
  unreadNotifications: (userId: string) =>
    ["notifications-unread", userId] as const,
};
