import {
  useDeleteNotification,
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotificationsList,
} from "@/hooks/use-notifications";
import { timeAgo } from "@/lib/format";
import type { AppNotification, NotificationKind } from "@/lib/types";
import {
  ArrowLeft01Icon,
  Building02Icon,
  InformationCircleIcon,
  Location01Icon,
  Message01Icon,
  Tag01Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react-native";
import { router, Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const ICONS: Record<NotificationKind, typeof Building02Icon> = {
  new_listing: Building02Icon,
  price_drop: Tag01Icon,
  message: Message01Icon,
  area: Location01Icon,
  system: InformationCircleIcon,
};

function targetOf(item: AppNotification) {
  const lodgeId = item.data.lodge_id;
  const agentId = item.data.agent_id;

  if (typeof lodgeId === "string") {
    return { pathname: "/lodge/[id]" as const, params: { id: lodgeId } };
  }
  if (typeof agentId === "string") {
    return { pathname: "/agent/[id]" as const, params: { id: agentId } };
  }
  return null;
}

export default function NotificationsScreen() {
  const list = useNotificationsList();
  const markRead = useMarkNotificationRead();
  const markAll = useMarkAllNotificationsRead();
  const remove = useDeleteNotification();

  const items = list.data ?? [];
  const unread = items.filter((item) => !item.readAt).length;

  const open = (item: AppNotification) => {
    if (!item.readAt) markRead.mutate(item.id);

    const target = targetOf(item);
    if (target) {
      router.push(target as never);
    }
  };

  const confirmDelete = (item: AppNotification) => {
    Alert.alert("Delete notification", "Remove this notification?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => remove.mutate(item.id),
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.screen} edges={["top"]}>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar style="dark" />

      <View style={styles.header}>
        <Pressable
          style={styles.back}
          onPress={() => router.back()}
          accessibilityLabel="Back"
          hitSlop={8}
        >
          <HugeiconsIcon icon={ArrowLeft01Icon} size={20} color="#111" />
        </Pressable>
        <Text style={styles.title}>Notifications</Text>
        {unread > 0 ? (
          <Pressable
            onPress={() => markAll.mutate()}
            hitSlop={8}
            disabled={markAll.isPending}
          >
            <Text style={styles.markAll}>Mark all read</Text>
          </Pressable>
        ) : (
          <View style={styles.spacer} />
        )}
      </View>

      {list.isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator />
        </View>
      ) : list.isError ? (
        <Pressable style={styles.center} onPress={() => void list.refetch()}>
          <Text style={styles.message}>
            Could not load notifications. Tap to retry.
          </Text>
        </Pressable>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.list,
            items.length === 0 && styles.listEmpty,
          ]}
          refreshing={list.isRefetching}
          onRefresh={() => void list.refetch()}
          ListEmptyComponent={
            <View style={styles.center}>
              <Text style={styles.emptyTitle}>{"You're all caught up"}</Text>
              <Text style={styles.message}>
                {
                  "Follow agents and we'll tell you the moment they publish a new property."
                }
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <Pressable
              style={({ pressed }) => [
                styles.row,
                !item.readAt && styles.rowUnread,
                pressed && styles.pressed,
              ]}
              onPress={() => open(item)}
              onLongPress={() => confirmDelete(item)}
              delayLongPress={350}
            >
              <View style={styles.iconCircle}>
                <HugeiconsIcon
                  icon={ICONS[item.kind]}
                  size={20}
                  color="#111"
                />
              </View>

              <View style={styles.content}>
                <View style={styles.titleRow}>
                  <Text style={styles.rowTitle} numberOfLines={1}>
                    {item.title}
                  </Text>
                  {!item.readAt && <View style={styles.dot} />}
                </View>
                {item.body ? (
                  <Text style={styles.body} numberOfLines={2}>
                    {item.body}
                  </Text>
                ) : null}
                <Text style={styles.time}>{timeAgo(item.createdAt)}</Text>
              </View>
            </Pressable>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#FFF" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  back: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F2F2F2",
  },
  title: { fontSize: 18, color: "#111", fontFamily: "SpaceGroteskBold" },
  markAll: {
    width: 90,
    textAlign: "right",
    fontSize: 13,
    color: "#111",
    fontFamily: "SpaceGroteskMedium",
  },
  spacer: { width: 90 },
  list: { paddingHorizontal: 14, paddingTop: 6, paddingBottom: 40, gap: 8 },
  listEmpty: { flexGrow: 1, justifyContent: "center" },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
    paddingVertical: 60,
    gap: 8,
  },
  emptyTitle: {
    fontSize: 17,
    color: "#111",
    fontFamily: "SpaceGroteskBold",
  },
  message: {
    textAlign: "center",
    color: "#777",
    fontSize: 14,
    lineHeight: 21,
    fontFamily: "SpaceGroteskRegular",
  },
  row: {
    flexDirection: "row",
    gap: 12,
    padding: 14,
    borderRadius: 16,
  },
  rowUnread: { backgroundColor: "#F5FAFD" },
  pressed: { opacity: 0.75 },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#EDEDED",
  },
  content: { flex: 1, gap: 3 },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  rowTitle: {
    flexShrink: 1,
    fontSize: 15,
    color: "#111",
    fontFamily: "SpaceGroteskBold",
  },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: "#0077BE" },
  body: {
    fontSize: 13,
    lineHeight: 19,
    color: "#555",
    fontFamily: "SpaceGroteskRegular",
  },
  time: {
    marginTop: 2,
    fontSize: 12,
    color: "#999",
    fontFamily: "SpaceGroteskRegular",
  },
});
