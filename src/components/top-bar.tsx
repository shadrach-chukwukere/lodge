import { Notification01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react-native";
import { Image } from "expo-image";
import { Pressable, StyleSheet, Text, View } from "react-native";

type HomeHeaderProps = {
  firstName: string;
  avatarUrl?: string | null;
  hasUnreadNotifications?: boolean;
  onNotificationPress?: () => void;
  onAvatarPress?: () => void;
};

export default function HomeHeader({
  firstName,
  avatarUrl = "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSfkD3KoBQF19psCD1yaXH2kWx864K7GHZbAGemCAKIdP1UjyZG0SsfpAg&s",
  hasUnreadNotifications = false,
  onNotificationPress,
  onAvatarPress,
}: HomeHeaderProps) {
  return (
    <View style={styles.container}>
      <Pressable style={styles.userSection} onPress={onAvatarPress}>
        <Image
          source={
            avatarUrl
              ? { uri: avatarUrl }
              : require("@/assets/images/avatar.png")
          }
          style={styles.avatar}
          contentFit="cover"
        />

        <View style={styles.greeting}>
          <Text style={styles.hello}>Hello,</Text>
          <Text style={styles.name} numberOfLines={1}>
            {firstName}
          </Text>
        </View>
      </Pressable>

      <Pressable
        style={styles.notificationButton}
        onPress={onNotificationPress}
        hitSlop={10}
      >
        <HugeiconsIcon
          icon={Notification01Icon}
          size={25}
          color="#171717"
          strokeWidth={1.8}
        />

        {hasUnreadNotifications && <View style={styles.unreadDot} />}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "transparent",
    paddingVertical: 10,
  },
  userSection: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    flex: 1,
  },
  avatar: {
    width: 45,
    height: 45,
    borderRadius: 23,
    backgroundColor: "#F3F3F3",
  },
  greeting: {
    gap: 2,
  },
  hello: {
    fontFamily: "SpaceGroteskRegular",
    fontSize: 12,
    color: "#777777",
  },
  name: {
    fontFamily: "SpaceGroteskSemiBold",
    fontSize: 16,
    color: "#171717",
    textTransform: "capitalize",
  },
  notificationButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  unreadDot: {
    position: "absolute",
    top: 7,
    right: 8,
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: "#EF4444",
    borderWidth: 1.5,
    borderColor: "#FFFFFF",
  },
});
