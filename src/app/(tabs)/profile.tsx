import { ScreenContainer } from "@/components/containers";
import EditProfile from "@/components/edit-profile";
import { Sheet } from "@/components/sheet";
import { accentColour } from "@/constants/color";
import { Fonts } from "@/constants/fonts";
import { useNotifications } from "@/hooks/use-notification";
import {
  BottomSheetModal,
  useBottomSheetTimingConfigs,
} from "@gorhom/bottom-sheet";
import {
  ArrowUpRight01Icon,
  Building02Icon,
  HelpCircleIcon,
  Logout01Icon,
  Notification01Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react-native";
import Constants from "expo-constants";
import { Image } from "expo-image";
import { openURL } from "expo-linking";
import { router } from "expo-router";
import { useRef, useState } from "react";
import { Pressable, StyleSheet, Switch, Text, View } from "react-native";
import { Easing } from "react-native-reanimated";

const SUPPORT_EMAIL = "support@haven.app";

export default function ProfileScreen() {
  const { requestPermission } = useNotifications();
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);
  const sheetRef = useRef<BottomSheetModal>(null);
  const [open, setOpen] = useState(false);

  const animationConfigs = useBottomSheetTimingConfigs({
    duration: 250,
    easing: Easing.out(Easing.exp),
  });
  const version = Constants.expoConfig?.version ?? "1.0.0";

  return (
    <ScreenContainer
      backgroundColor="#FFFFFF"
      contentContainerStyle={styles.content}
      onRefresh={() => console.log("refreshed")}
    >
      <View style={styles.hero}>
        <View style={styles.avatar}>
          <Image
            source={require("@/assets/images/avatar.png")}
            style={styles.avatarInitial}
            contentFit="cover"
            transition={200}
          />
        </View>

        <Text style={styles.name}>Haven User</Text>
        <Text style={styles.email}>user@example.com</Text>
        <Text style={styles.email}>09038030895</Text>

        <Pressable
          onPress={() => sheetRef.current?.present()}
          style={({ pressed }) => [
            styles.editButton,
            pressed && styles.pressed,
          ]}
        >
          <HugeiconsIcon
            icon={ArrowUpRight01Icon}
            size={16}
            color="#FFFFFF"
            strokeWidth={2}
          />
          <Text style={styles.editText}>Edit profile</Text>
        </Pressable>
      </View>

      <View style={styles.section}>
        <View style={styles.card}>
          <ActionRow
            icon={Building02Icon}
            label="Properties"
            hint="Manage your properties"
            onPress={() => router.push("/(tabs)")}
          />

          <Divider />
          <View style={styles.preferenceRow}>
            <View style={styles.iconContainer}>
              <HugeiconsIcon
                icon={Notification01Icon}
                size={20}
                color="#777777"
              />
            </View>

            <View style={styles.rowContent}>
              <Text style={styles.rowLabel}>Push notifications</Text>
              <Text style={styles.rowHint}>
                {notificationsEnabled ? "On" : "Off"}
              </Text>
            </View>

            <Switch
              value={notificationsEnabled}
              onValueChange={async (enabled) => {
                if (enabled) {
                  const granted = await requestPermission();
                  setNotificationsEnabled(granted);
                } else {
                  setNotificationsEnabled(false);
                }
              }}
              trackColor={{
                false: "#D9D9D9",
                true: accentColour,
              }}
              thumbColor="#FFFFFF"
              ios_backgroundColor="#D9D9D9"
            />
          </View>

          <Divider />

          <ActionRow
            icon={HelpCircleIcon}
            label="Contact support"
            hint={SUPPORT_EMAIL}
            onPress={() => openURL(`mailto:${SUPPORT_EMAIL}`)}
          />
        </View>
      </View>

      <Pressable
        style={({ pressed }) => [styles.signOut, pressed && styles.pressed]}
      >
        <HugeiconsIcon icon={Logout01Icon} size={18} color="#E5484D" />
        <Text style={styles.signOutText}>Sign out</Text>
      </Pressable>

      <Text style={styles.version}>Haven · Version {version}</Text>
      <Sheet
        ref={sheetRef}
        onClose={() => setOpen(false)}
        snapPoints={["85%"]}
        animationConfigs={animationConfigs}
      >
        <EditProfile />
      </Sheet>
    </ScreenContainer>
  );
}

function Divider() {
  return <View style={styles.divider} />;
}

function ActionRow({
  icon,
  label,
  hint,
  onPress,
}: {
  icon: typeof HelpCircleIcon;
  label: string;
  hint: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <View style={styles.iconContainer}>
        <HugeiconsIcon icon={icon} size={20} color="#777777" />
      </View>

      <View style={styles.rowContent}>
        <Text style={styles.rowLabel}>{label}</Text>
        <Text style={styles.rowHint}>{hint}</Text>
      </View>

      <HugeiconsIcon icon={ArrowUpRight01Icon} size={17} color="#AAAAAA" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: {
    width: "100%",
    maxWidth: 640,
    alignSelf: "center",
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 110,
    gap: 18,
  },
  hero: {
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 22,
  },
  avatar: {
    width: 92,
    height: 92,
    borderRadius: 46,
    borderWidth: 3,
    borderColor: accentColour,
    backgroundColor: "#E8F7EF",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarInitial: {
    fontFamily: Fonts.bold,
    fontSize: 34,
    width: 100,
    height: 100,
    borderRadius: 50,
    color: accentColour,
  },
  name: {
    fontFamily: Fonts.bold,
    fontSize: 22,
    lineHeight: 28,
    letterSpacing: -0.4,
    marginTop: 12,
    textAlign: "center",
    color: "#111111",
  },
  email: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 2,
    textAlign: "center",
    color: "#777777",
  },
  editButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    height: 44,
    paddingHorizontal: 20,
    borderRadius: 30,
    marginTop: 16,
    backgroundColor: accentColour,
  },
  editText: {
    fontFamily: Fonts.semiBold,
    fontSize: 13,
    color: "#FFFFFF",
  },
  section: {
    gap: 7,
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#EEEEEE",
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  row: {
    minHeight: 64,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  iconContainer: {
    width: 34,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
  },
  rowContent: {
    flex: 1,
    gap: 3,
  },
  rowLabel: {
    fontFamily: Fonts.semiBold,
    fontSize: 13,
    color: "#222222",
  },
  rowHint: {
    fontFamily: Fonts.regular,
    fontSize: 11,
    color: "#888888",
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: "#EEEEEE",
    marginLeft: 46,
  },
  preferenceRow: {
    minHeight: 64,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  signOut: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    minHeight: 52,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#EEEEEE",
    backgroundColor: "#FFFFFF",
    marginTop: 4,
  },
  signOutText: {
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    color: "#E5484D",
  },
  version: {
    fontFamily: Fonts.regular,
    fontSize: 11,
    lineHeight: 16,
    textAlign: "center",
    color: "#999999",
    marginTop: 2,
  },
  pressed: {
    opacity: 0.7,
  },
});
