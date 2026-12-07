import { useAuth } from "@/lib/auth";
import { setFollowing } from "@/lib/follows";
import { fetchAgent, fetchAgentOverview } from "@/lib/profiles";
import { queryKeys } from "@/lib/query-keys";
import type { AgentProfile, Lodge } from "@/lib/types";
import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

export type AgentPage = { agent: AgentProfile; lodges: Lodge[] };

export function useAgent(id?: string) {
  const { profile } = useAuth();

  return useQuery({
    queryKey: queryKeys.agent(id ?? ""),
    queryFn: () => fetchAgent(id as string, profile?.id),
    enabled: Boolean(id && profile),
    staleTime: 15_000,
  });
}

export function useAgentOverview(id?: string) {
  return useQuery({
    queryKey: queryKeys.agentOverview(id ?? ""),
    queryFn: () => fetchAgentOverview(id as string),
    enabled: Boolean(id),
    staleTime: 15_000,
  });
}

export function useFollow(agentId: string) {
  const queryClient = useQueryClient();
  const { profile } = useAuth();

  return useMutation({
    mutationFn: (follow: boolean) => {
      if (!profile) throw new Error("Sign in to follow agents.");
      return setFollowing(profile.id, agentId, follow);
    },
    onMutate: async (follow) => {
      const key = queryKeys.agent(agentId);
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<AgentPage>(key);

      if (previous) {
        queryClient.setQueryData<AgentPage>(key, {
          ...previous,
          agent: {
            ...previous.agent,
            isFollowing: follow,
            followers: Math.max(
              0,
              previous.agent.followers + (follow ? 1 : -1),
            ),
          },
        });
      }

      return { previous };
    },
    onError: (_error, _follow, context) => {
      if (context?.previous) {
        queryClient.setQueryData(queryKeys.agent(agentId), context.previous);
      }
    },
    onSettled: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.agent(agentId),
      });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.agentOverview(agentId),
      });
    },
  });
}
