// Save as app/notifications.tsx
import {
    ArrowLeft01Icon,
    Bookmark02Icon,
    Location01Icon,
    Message01Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react-native";
import { router, Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type Kind = "message" | "area" | "saved";

type Notice = {
  id: string;
  kind: Kind;
  title: string;
  body: string;
  time: string;
  read: boolean;
};

// DEMO DATA: replace with your backend later
const DEMO: Notice[] = [
  {
    id: "1",
    kind: "message",
    title: "Tunde replied to you",
    body: "Yes, Green Court is still available. You can come for inspection tomorrow.",
    time: "5m ago",
    read: false,
  },
  {
    id: "2",
    kind: "saved",
    title: "Price drop on a saved lodge",
    body: "Palm View Lodge is now ₦320,000/year.",
    time: "2h ago",
    read: false,
  },
  {
    id: "3",
    kind: "area",
    title: "New lodges in Yaba",
    body: "3 new self-contain rooms were just added near campus.",
    time: "Yesterday",
    read: true,
  },
];

const ICONS = {
  message: Message01Icon,
  saved: Bookmark02Icon,
  area: Location01Icon,
};

export default function NotificationsScreen() {
  const [items, setItems] = useState<Notice[]>(DEMO);
  const unread = items.filter((n) => !n.read).length;

  const markRead = (id: string) =>
    setItems((list) =>
      list.map((n) => (n.id === id ? { ...n, read: true } : n)),
    );

  const markAll = () =>
    setItems((list) => list.map((n) => ({ ...n, read: true })));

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
          <Pressable onPress={markAll} hitSlop={8}>
            <Text style={styles.markAll}>Mark all read</Text>
          </Pressable>
        ) : (
          <View style={{ width: 80 }} />
        )}
      </View>

      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.list,
          items.length === 0 && styles.listEmpty,
        ]}
        ListEmptyComponent={<Text style={styles.empty}>No notifications</Text>}
        renderItem={({ item }) => (
          <Pressable
            style={[styles.row, !item.read && styles.rowUnread]}
            onPress={() => markRead(item.id)}
          >
            <View style={styles.iconCircle}>
              <HugeiconsIcon icon={ICONS[item.kind]} size={20} color="#111" />
            </View>

            <View style={styles.content}>
              <View style={styles.titleRow}>
                <Text style={styles.rowTitle} numberOfLines={1}>
                  {item.title}
                </Text>
                {!item.read && <View style={styles.dot} />}
              </View>
              <Text style={styles.body} numberOfLines={2}>
                {item.body}
              </Text>
              <Text style={styles.time}>{item.time}</Text>
            </View>
          </Pressable>
        )}
      />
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
    width: 80,
    textAlign: "right",
    fontSize: 13,
    color: "#111",
    fontFamily: "SpaceGroteskMedium",
  },
  list: { paddingHorizontal: 14, paddingTop: 6, paddingBottom: 40, gap: 8 },
  listEmpty: { flexGrow: 1, justifyContent: "center" },
  empty: {
    textAlign: "center",
    color: "#777",
    fontSize: 15,
    fontFamily: "SpaceGroteskMedium",
  },
  row: {
    flexDirection: "row",
    gap: 12,
    padding: 14,
    borderRadius: 16,
  },
  rowUnread: { backgroundColor: "#F7F7F7" },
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
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: "#FF3B5C" },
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
