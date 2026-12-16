import {
  useQueryClient,
  type InfiniteData,
} from "@tanstack/react-query";
import { useEffect } from "react";

import { useAuth } from "./auth";
import type { LodgePage } from "./lodges";
import { supabase } from "./supabase";
import type { AgentProfile, Lodge } from "./types";

type AgentPage = { agent: AgentProfile; lodges: Lodge[] };

type ChangePayload = {
  eventType: "INSERT" | "UPDATE" | "DELETE";
  new: Record<string, unknown>;
  old: Record<string, unknown>;
};

/**
 * Properties are the only realtime source. Every insert, update or delete on
 * `lodges` / `lodge_media` invalidates the caches that render them, and deletes
 * are applied to the list immediately so cards disappear without a refetch.
 */
export function RealtimeSync() {
  const queryClient = useQueryClient();
  const { session } = useAuth();
  const userId = session?.user.id;

  useEffect(() => {
    if (!userId) return;

    const invalidateLists = () => {
      void queryClient.invalidateQueries({ queryKey: ["lodges"] });
      void queryClient.invalidateQueries({ queryKey: ["saved-lodges"] });
      void queryClient.invalidateQueries({ queryKey: ["saved-ids"] });
      void queryClient.invalidateQueries({ queryKey: ["properties"] });
      void queryClient.invalidateQueries({ queryKey: ["agent"] });
      void queryClient.invalidateQueries({ queryKey: ["agent-overview"] });
    };

    const onLodgeChange = (payload: ChangePayload) => {
      const id = (payload.new.id ?? payload.old.id) as string | undefined;

      if (payload.eventType === "DELETE" && id) {
        queryClient.setQueriesData<InfiniteData<LodgePage>>(
          { queryKey: ["lodges"] },
          (current) => {
            if (!current?.pages) return current;
            return {
              ...current,
              pages: current.pages.map((page) => ({
                ...page,
                items: page.items.filter((lodge) => lodge.id !== id),
              })),
            };
          },
        );

        queryClient.setQueriesData<Lodge[]>(
          { queryKey: ["saved-lodges"] },
          (current) => current?.filter((lodge) => lodge.id !== id),
        );

        queryClient.setQueriesData<Lodge[]>(
          { queryKey: ["properties"] },
          (current) => current?.filter((lodge) => lodge.id !== id),
        );

        queryClient.setQueriesData<AgentPage>(
          { queryKey: ["agent"] },
          (current) =>
            current
              ? {
                  agent: {
                    ...current.agent,
                    listings: Math.max(0, current.agent.listings - 1),
                  },
                  lodges: current.lodges.filter((lodge) => lodge.id !== id),
                }
              : current,
        );

        queryClient.removeQueries({ queryKey: ["lodge", id] });
      } else if (id) {
        void queryClient.invalidateQueries({ queryKey: ["lodge", id] });
      }

      invalidateLists();
    };

    const onMediaChange = (payload: ChangePayload) => {
      const lodgeId = (payload.new.lodge_id ?? payload.old.lodge_id) as
        | string
        | undefined;

      if (lodgeId) {
        void queryClient.invalidateQueries({ queryKey: ["lodge", lodgeId] });
      }

      invalidateLists();
    };

    const channel = supabase
      .channel(`properties-changes-${userId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "lodges" },
        (payload) => onLodgeChange(payload as unknown as ChangePayload),
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "lodge_media" },
        (payload) => onMediaChange(payload as unknown as ChangePayload),
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [queryClient, userId]);

  return null;
}
