import type { SelectedMedia } from "@/hooks/use-media-picker";
import { useAuth } from "@/lib/auth";
import {
  deleteLodge,
  fetchLodge,
  fetchLodges,
  fetchProperties,
  reportLodge,
  saveLodge,
  type LodgeFilters,
  type LodgePage,
  type LodgeValues,
} from "@/lib/lodges";
import { queryKeys } from "@/lib/query-keys";
import { fetchSavedIds, fetchSavedLodges, setSaved } from "@/lib/saved";
import type { Lodge, LodgeMedia } from "@/lib/types";
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
} from "@tanstack/react-query";

export function flattenLodges(data?: InfiniteData<LodgePage>) {
  const seen = new Set<string>();
  const items: Lodge[] = [];

  for (const page of data?.pages ?? []) {
    for (const lodge of page.items) {
      if (seen.has(lodge.id)) continue;
      seen.add(lodge.id);
      items.push(lodge);
    }
  }

  return items;
}

export function useLodgeFeed(
  filters: LodgeFilters,
  options?: { enabled?: boolean },
) {
  return useInfiniteQuery({
    queryKey: queryKeys.lodges(filters),
    queryFn: ({ pageParam }) => fetchLodges(filters, pageParam),
    initialPageParam: 0,
    getNextPageParam: (lastPage) => lastPage.nextOffset,
    enabled: options?.enabled ?? true,
    staleTime: 20_000,
  });
}

export function useLodge(id?: string) {
  return useQuery({
    queryKey: queryKeys.lodge(id ?? ""),
    queryFn: () => fetchLodge(id as string),
    enabled: Boolean(id),
    staleTime: 20_000,
  });
}

export function useProperties(agentId?: string) {
  return useQuery({
    queryKey: queryKeys.properties(agentId ?? ""),
    queryFn: () => fetchProperties(agentId as string),
    enabled: Boolean(agentId),
    staleTime: 10_000,
  });
}

export function useSavedIds() {
  const { session } = useAuth();
  const userId = session?.user.id;

  return useQuery({
    queryKey: queryKeys.savedIds(userId ?? ""),
    queryFn: () => fetchSavedIds(userId as string),
    enabled: Boolean(userId),
    staleTime: 60_000,
    select: (ids: string[]) => new Set(ids),
  });
}

export function useSavedLodges() {
  const { session } = useAuth();
  const userId = session?.user.id;

  return useQuery({
    queryKey: queryKeys.savedLodges(userId ?? ""),
    queryFn: () => fetchSavedLodges(userId as string),
    enabled: Boolean(userId),
    staleTime: 20_000,
  });
}

export function useSaveToggle() {
  const queryClient = useQueryClient();
  const { session } = useAuth();
  const userId = session?.user.id;

  return useMutation({
    mutationFn: async ({
      lodgeId,
      saved,
    }: {
      lodgeId: string;
      saved: boolean;
    }) => {
      if (!userId) throw new Error("Sign in to save properties.");
      await setSaved(userId, lodgeId, saved);
    },
    onMutate: async ({ lodgeId, saved }) => {
      if (!userId) return { previous: undefined };

      const key = queryKeys.savedIds(userId);
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<string[]>(key);

      queryClient.setQueryData<string[]>(key, (ids = []) =>
        saved
          ? [lodgeId, ...ids.filter((id) => id !== lodgeId)]
          : ids.filter((id) => id !== lodgeId),
      );

      return { previous };
    },
    onError: (_error, _variables, context) => {
      if (!userId || !context) return;
      const key = queryKeys.savedIds(userId);
      if (context.previous === undefined) {
        queryClient.removeQueries({ queryKey: key, exact: true });
      } else {
        queryClient.setQueryData(key, context.previous);
      }
    },
    onSettled: () => {
      if (!userId) return;
      void queryClient.invalidateQueries({
        queryKey: queryKeys.savedIds(userId),
      });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.savedLodges(userId),
      });
    },
  });
}

export function useSaveLodge() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: {
      userId: string;
      lodgeId?: string;
      values: LodgeValues;
      newFiles?: SelectedMedia[];
      removedMedia?: LodgeMedia[];
    }) => saveLodge(input),
    onSuccess: (_id, input) => {
      if (input.lodgeId) {
        void queryClient.invalidateQueries({
          queryKey: queryKeys.lodge(input.lodgeId),
        });
      }
      void queryClient.invalidateQueries({ queryKey: ["lodges"] });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.properties(input.userId),
      });
      void queryClient.invalidateQueries({ queryKey: ["agent"] });
      void queryClient.invalidateQueries({ queryKey: ["agent-overview"] });
      void queryClient.invalidateQueries({ queryKey: ["saved-lodges"] });
      void queryClient.invalidateQueries({ queryKey: ["saved-ids"] });
    },
  });
}

export function useDeleteLodge() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (lodge: Lodge) => deleteLodge(lodge),
    onSuccess: (_data, lodge) => {
      queryClient.removeQueries({ queryKey: queryKeys.lodge(lodge.id) });
      void queryClient.invalidateQueries({ queryKey: ["lodges"] });
      void queryClient.invalidateQueries({ queryKey: ["properties"] });
      void queryClient.invalidateQueries({ queryKey: ["agent"] });
      void queryClient.invalidateQueries({ queryKey: ["agent-overview"] });
      void queryClient.invalidateQueries({ queryKey: ["saved-lodges"] });
      void queryClient.invalidateQueries({ queryKey: ["saved-ids"] });
    },
  });
}

export function useReportLodge() {
  const { session } = useAuth();

  return useMutation({
    mutationFn: async ({
      lodgeId,
      reason,
    }: {
      lodgeId: string;
      reason: "scam" | "bad_info" | "unavailable" | "other";
    }) => {
      if (!session?.user.id) throw new Error("Sign in to report a listing.");
      await reportLodge(lodgeId, session.user.id, reason);
    },
  });
}
