// Save as components/home-header.tsx
import { Notification01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react-native";
import { Image } from "expo-image";
import { router } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type Props = {
  firstName?: string;
  avatar?: string;
  unreadCount?: number;
  onPressAvatar?: () => void;
};

export function HomeHeader({
  firstName = "Chidi",
  avatar = "https://i.pravatar.cc/120",
  unreadCount = 0,
  onPressAvatar,
}: Props) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.wrap, { paddingTop: insets.top + 8 }]}>
      <Pressable
        style={styles.left}
        onPress={onPressAvatar}
        accessibilityLabel="Profile"
      >
        <Image
          source={avatar || require("@/assets/images/avatar.png")}
          style={styles.avatar}
        />
        <View>
          <Text style={styles.hello}>Welcome back</Text>
          <Text style={styles.name} numberOfLines={1}>
            {firstName}
          </Text>
        </View>
      </Pressable>

      <Pressable
        style={styles.bell}
        onPress={() => router.push("/notification")}
        accessibilityLabel="Notifications"
        hitSlop={6}
      >
        <HugeiconsIcon icon={Notification01Icon} size={22} color="#111" />
        {unreadCount > 0 && <View style={styles.dot} />}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 10,
    paddingBottom: 14,
  },
  left: { flexDirection: "row", alignItems: "center", gap: 12, flexShrink: 1 },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: "#EEE" },
  hello: { fontSize: 12, color: "#777", fontFamily: "SpaceGroteskRegular" },
  name: { fontSize: 18, color: "#111", fontFamily: "SpaceGroteskBold" },
  bell: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F2F2F2",
  },
  dot: {
    position: "absolute",
    top: 11,
    right: 12,
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: "#FF3B5C",
    borderWidth: 1.5,
    borderColor: "#F2F2F2",
  },
});
