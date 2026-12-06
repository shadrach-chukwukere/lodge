import type { Lodge } from "@/components/browser";
import { DEMO_SAVED } from "./demo-data";

export type AgentProfile = {
  id: string; // the agent's WhatsApp number
  name: string;
  avatar: string;
  email: string;
  phone: string;
  rating: number;
  reviews: number;
  lodges: (Lodge & { thumbnail?: string })[];
};

// Made-up demo data. Replace the body with your API call.
export async function getAgent(id: string): Promise<AgentProfile> {
  const agent = {
    name: "Ada",
    avatar: "https://i.pravatar.cc/200",
    whatsapp: id,
  };
  return {
    id,
    name: agent.name,
    avatar: agent.avatar,
    email: "ada@example.com",
    phone: `+${id}`,
    rating: 4.6,
    reviews: 32,
    lodges: DEMO_SAVED.map((l) => ({ ...l, id: `agent-${l.id}`, agent })),
  };
}
