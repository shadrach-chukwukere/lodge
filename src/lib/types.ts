export type UserRole = "student" | "agent";

export type MediaKind = "image" | "video";

export type LodgeCondition = "New" | "Old" | "Renovated";

export type NotificationKind =
  | "new_listing"
  | "price_drop"
  | "message"
  | "area"
  | "system";

export type Profile = {
  id: string;
  role: UserRole;
  full_name: string | null;
  avatar_url: string | null;
  phone: string | null;
  bio: string | null;
  rating: number;
  reviews_count: number;
  is_verified: boolean;
  push_enabled: boolean;
  created_at: string;
};

export type LodgeMedia = {
  id: string;
  kind: MediaKind;
  url: string;
  position: number;
};

export type LodgeAgent = {
  id: string;
  name: string;
  avatar: string | null;
  phone: string | null;
  isVerified: boolean;
};

export type Lodge = {
  id: string;
  agentId: string;
  name: string;
  area: string;
  location: string;
  priceAmount: number;
  price: string;
  condition: LodgeCondition;
  shortNote: string;
  description: string;
  likes: number;
  isPublished: boolean;
  media: LodgeMedia[];
  agent: LodgeAgent;
  createdAt: string;
};

export type AgentProfile = {
  id: string;
  name: string;
  avatar: string | null;
  phone: string | null;
  bio: string | null;
  isVerified: boolean;
  rating: number;
  reviews: number;
  followers: number;
  listings: number;
  isFollowing: boolean;
  isSelf: boolean;
};

export type AppNotification = {
  id: string;
  kind: NotificationKind;
  title: string;
  body: string;
  data: Record<string, unknown>;
  readAt: string | null;
  createdAt: string;
};
