import { ScreenContainer } from "@/components/containers";
import EditProfile from "@/components/edit-profile";
import { Sheet } from "@/components/sheet";
import { accentColour } from "@/constants/color";
import { Fonts } from "@/constants/fonts";
import { useAgentOverview } from "@/hooks/use-agent";
import { usePushNotifications } from "@/hooks/use-notification";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { initials } from "@/lib/format";
import {
  BottomSheetModal,
  useBottomSheetTimingConfigs,
} from "@gorhom/bottom-sheet";
import {
  Alert02Icon,
  ArrowUpRight01Icon,
  Building02Icon,
  CheckmarkBadge01Icon,
  CrownIcon,
  HelpCircleIcon,
  Logout01Icon,
  Notification01Icon,
  StarIcon,
  UserGroupIcon,
} from "@/lib/icons";
import { HugeiconsIcon } from "@hugeicons/react-native";
import Constants from "expo-constants";
import { Image } from "expo-image";
import { openURL } from "expo-linking";
import { router } from "expo-router";
import { useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import { Easing } from "react-native-reanimated";

const SUPPORT_EMAIL = "support@haven.app";

export default function ProfileScreen() {
  const { user, profile, signOut, refreshProfile } = useAuth();
  const { enabled, busy, setEnabled } = usePushNotifications();
  const overview = useAgentOverview(
    profile?.role === "agent" ? profile.id : undefined,
  );

  const sheetRef = useRef<BottomSheetModal>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const animationConfigs = useBottomSheetTimingConfigs({
    duration: 250,
    easing: Easing.out(Easing.exp),
  });
  const version = Constants.expoConfig?.version ?? "1.0.0";
  const isAgent = profile?.role === "agent";

  const refresh = async () => {
    setRefreshing(true);
    try {
      await refreshProfile();
    } finally {
      setRefreshing(false);
    }
  };

  const confirmSignOut = () => {
    Alert.alert("Sign out", "You can sign back in with Google anytime.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Sign out",
        style: "destructive",
        onPress: () => void signOut(),
      },
    ]);
  };

  const confirmDeleteAccount = async () => {
    await Alert.alert(
      "Delete account",
      "This permanently removes your profile, listings, membership and payments. It cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            setDeleting(true);
            try {
              await supabase.functions.invoke("delete-account");
              await signOut();
              router.replace("/start");
            } catch (err) {
              setDeleting(false);
              await Alert.alert(
                "Delete failed",
                err instanceof Error ? err.message : "Could not delete your account.",
              );
            }
          },
        },
      ],
    );
  };

  if (!profile) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator />
      </View>
    );
  }

  return (
    <ScreenContainer
      backgroundColor="#FFFFFF"
      contentContainerStyle={styles.content}
      refreshing={refreshing}
      onRefresh={() => void refresh()}
    >
      <View style={styles.hero}>
        <View style={styles.avatar}>
          {profile.avatar_url ? (
            <Image
              source={profile.avatar_url}
              style={styles.avatarImage}
              contentFit="cover"
              transition={200}
            />
          ) : (
            <Text style={styles.avatarInitial}>
              {initials(profile.full_name)}
            </Text>
          )}
        </View>

        <Text style={styles.name}>{profile.full_name ?? "Haven user"}</Text>
        {user?.email ? <Text style={styles.meta}>{user.email}</Text> : null}
        {profile.phone ? (
          <Text style={styles.meta}>{profile.phone}</Text>
        ) : null}

        <View style={[styles.role, isAgent && styles.roleAgent]}>
          <HugeiconsIcon
            icon={isAgent ? CheckmarkBadge01Icon : UserGroupIcon}
            size={14}
            color={isAgent ? "#FFFFFF" : "#555555"}
          />
          <Text style={[styles.roleText, isAgent && styles.roleTextAgent]}>
            {isAgent ? "Agent" : "Student"}
          </Text>
        </View>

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

      {isAgent ? (
        <Pressable
          style={({ pressed }) => [styles.stats, pressed && styles.pressed]}
          onPress={() =>
            router.push({
              pathname: "/agent/[id]",
              params: { id: profile.id },
            })
          }
        >
          <Stat
            value={String(overview.data?.listing_count ?? 0)}
            label="Listings"
            icon={Building02Icon}
          />
          <Stat
            value={String(overview.data?.follower_count ?? 0)}
            label="Followers"
            icon={UserGroupIcon}
          />
          <Stat
            value={Number(overview.data?.rating ?? 0).toFixed(1)}
            label="Rating"
            icon={StarIcon}
          />
        </Pressable>
      ) : null}

      <View style={styles.section}>
        <View style={styles.card}>
          {isAgent ? (
            <>
              <ActionRow
                icon={Building02Icon}
                label="Properties"
                hint={
                  isAgent
                    ? "Manage your listings"
                    : "Become an agent and start listing"
                }
                onPress={() => router.push("/properties" as never)}
              />
              <Divider />
              <ActionRow
                icon={CrownIcon}
                label="Agent membership"
                hint="View plan and subscription status"
                onPress={() => router.push("/agent/subscription" as never)}
              />
            </>
          ) : null}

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
                {enabled ? "On" : "Off"} · New listings from agents you follow
              </Text>
            </View>

            <Switch
              value={enabled}
              onValueChange={(value) => void setEnabled(value)}
              disabled={busy}
              trackColor={{ false: "#D9D9D9", true: accentColour }}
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
        style={({ pressed }) => [styles.dangerRow, pressed && styles.pressed]}
        onPress={confirmDeleteAccount}
        disabled={deleting}
      >
        <HugeiconsIcon icon={Alert02Icon} size={18} color="#E5484D" />
        <Text style={styles.dangerText}>
          {deleting ? "Deleting…" : "Delete account"}
        </Text>
      </Pressable>

      <Pressable
        style={({ pressed }) => [styles.signOut, pressed && styles.pressed]}
        onPress={confirmSignOut}
      >
        <HugeiconsIcon icon={Logout01Icon} size={18} color="#E5484D" />
        <Text style={styles.signOutText}>Sign out</Text>
      </Pressable>

      <Text style={styles.version}>Haven · Version {version}</Text>

      <Sheet
        ref={sheetRef}
        snapPoints={["85%"]}
        animationConfigs={animationConfigs}
        scrollable
        keyboardBehavior="interactive"
      >
        <EditProfile
          profile={profile}
          onDone={() => sheetRef.current?.dismiss()}
          onSaved={refreshProfile}
        />
      </Sheet>
    </ScreenContainer>
  );
}

function Stat({
  value,
  label,
  icon,
}: {
  value: string;
  label: string;
  icon: typeof Building02Icon;
}) {
  return (
    <View style={styles.stat}>
      <HugeiconsIcon icon={icon} size={17} color="#777777" />
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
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
  loading: { flex: 1, alignItems: "center", justifyContent: "center" },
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
    marginTop: 30,
  },
  avatar: {
    width: 92,
    height: 92,
    borderRadius: 46,
    borderWidth: 3,
    borderColor: accentColour,
    backgroundColor: "#EAF4FA",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  avatarImage: { width: "100%", height: "100%" },
  avatarInitial: {
    fontFamily: Fonts.bold,
    fontSize: 34,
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
  meta: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 2,
    textAlign: "center",
    color: "#777777",
  },
  role: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 10,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    backgroundColor: "#F1F1F1",
  },
  roleAgent: { backgroundColor: accentColour },
  roleText: {
    fontFamily: Fonts.semiBold,
    fontSize: 11,
    color: "#555555",
  },
  roleTextAgent: { color: "#FFFFFF" },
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
  stats: {
    flexDirection: "row",
    paddingVertical: 14,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#EEEEEE",
    backgroundColor: "#FFFFFF",
  },
  stat: { flex: 1, alignItems: "center", gap: 3 },
  statValue: {
    fontFamily: Fonts.bold,
    fontSize: 17,
    color: "#111111",
  },
  statLabel: {
    fontFamily: Fonts.regular,
    fontSize: 11,
    color: "#888888",
  },
  section: { gap: 7 },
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
  rowContent: { flex: 1, gap: 3 },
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
  dangerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    minHeight: 52,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#F2DCDB",
    backgroundColor: "#FDF6F6",
    marginTop: 4,
  },
  dangerText: {
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    color: "#C0392B",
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
  pressed: { opacity: 0.7 },
});
