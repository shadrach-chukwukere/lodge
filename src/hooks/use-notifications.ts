import { useAuth } from "@/lib/auth";
import {
  deleteNotification,
  fetchNotifications,
  fetchUnreadCount,
  markAllNotificationsRead,
  markNotificationRead,
} from "@/lib/notifications";
import { queryKeys } from "@/lib/query-keys";
import type { AppNotification } from "@/lib/types";
import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

export function useNotificationsList() {
  const { session } = useAuth();
  const userId = session?.user.id;

  return useQuery({
    queryKey: queryKeys.notifications(userId ?? ""),
    queryFn: () => fetchNotifications(userId as string),
    enabled: Boolean(userId),
    staleTime: 0,
    refetchOnMount: "always",
  });
}

export function useUnreadCount() {
  const { session } = useAuth();
  const userId = session?.user.id;

  return useQuery({
    queryKey: queryKeys.unreadNotifications(userId ?? ""),
    queryFn: () => fetchUnreadCount(userId as string),
    enabled: Boolean(userId),
    staleTime: 30_000,
    // Notifications are not on the realtime publication; poll the badge.
    refetchInterval: 60_000,
  });
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient();
  const { session } = useAuth();
  const userId = session?.user.id;

  return useMutation({
    mutationFn: (id: string) => markNotificationRead(id),
    onMutate: async (id) => {
      if (!userId) return;

      const listKey = queryKeys.notifications(userId);
      const unreadKey = queryKeys.unreadNotifications(userId);
      await queryClient.cancelQueries({ queryKey: listKey });

      const previousList =
        queryClient.getQueryData<AppNotification[]>(listKey);
      const previousUnread = queryClient.getQueryData<number>(unreadKey);
      const wasUnread = previousList?.find((item) => item.id === id)?.readAt === null;

      queryClient.setQueryData<AppNotification[]>(listKey, (items = []) =>
        items.map((item) =>
          item.id === id
            ? { ...item, readAt: new Date().toISOString() }
            : item,
        ),
      );

      if (wasUnread) {
        queryClient.setQueryData<number>(unreadKey, (count = 0) =>
          Math.max(0, count - 1),
        );
      }

      return { previousList, previousUnread };
    },
    onError: (_error, _id, context) => {
      if (!userId || !context) return;
      queryClient.setQueryData(
        queryKeys.notifications(userId),
        context.previousList,
      );
      queryClient.setQueryData(
        queryKeys.unreadNotifications(userId),
        context.previousUnread,
      );
    },
    onSettled: () => {
      if (!userId) return;
      void queryClient.invalidateQueries({
        queryKey: queryKeys.notifications(userId),
      });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.unreadNotifications(userId),
      });
    },
  });
}

export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient();
  const { session } = useAuth();
  const userId = session?.user.id;

  return useMutation({
    mutationFn: () => markAllNotificationsRead(userId as string),
    onMutate: async () => {
      if (!userId) return;

      const listKey = queryKeys.notifications(userId);
      const unreadKey = queryKeys.unreadNotifications(userId);
      await queryClient.cancelQueries({ queryKey: listKey });

      const previousList =
        queryClient.getQueryData<AppNotification[]>(listKey);
      const previousUnread = queryClient.getQueryData<number>(unreadKey);

      queryClient.setQueryData<AppNotification[]>(listKey, (items = []) =>
        items.map((item) =>
          item.readAt ? item : { ...item, readAt: new Date().toISOString() },
        ),
      );
      queryClient.setQueryData<number>(unreadKey, 0);

      return { previousList, previousUnread };
    },
    onError: (_error, _variables, context) => {
      if (!userId || !context) return;
      queryClient.setQueryData(
        queryKeys.notifications(userId),
        context.previousList,
      );
      queryClient.setQueryData(
        queryKeys.unreadNotifications(userId),
        context.previousUnread,
      );
    },
    onSettled: () => {
      if (!userId) return;
      void queryClient.invalidateQueries({
        queryKey: queryKeys.notifications(userId),
      });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.unreadNotifications(userId),
      });
    },
  });
}

export function useDeleteNotification() {
  const queryClient = useQueryClient();
  const { session } = useAuth();
  const userId = session?.user.id;

  return useMutation({
    mutationFn: (id: string) => deleteNotification(id),
    onSettled: () => {
      if (!userId) return;
      void queryClient.invalidateQueries({
        queryKey: queryKeys.notifications(userId),
      });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.unreadNotifications(userId),
      });
    },
  });
}
