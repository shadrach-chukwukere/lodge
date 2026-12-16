import { ScreenContainer } from "@/components/containers";
import EditProfile from "@/components/edit-profile";
import { Sheet } from "@/components/sheet";
import { accentColour } from "@/constants/color";
import { Fonts } from "@/constants/fonts";
import { useAgentOverview } from "@/hooks/use-agent";
import { usePushNotifications } from "@/hooks/use-notification";
import {
  cancelAccountDeletionRequest,
  fetchPendingDeletionRequest,
  requestAccountDeletion,
  type AccountDeletionRequest,
} from "@/lib/account-deletion";
import { useAuth } from "@/lib/auth";
import { getErrorMessage } from "@/lib/errors";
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
import { router, useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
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

function deletionErrorMessage(error: unknown) {
  const code = (error as { code?: string } | null)?.code;
  const message = getErrorMessage(error);

  if (
    code === "42P01" ||
    code === "PGRST205" ||
    /does not exist|could not find the table/i.test(message)
  ) {
    return "Account deletion requests are not available right now. Please contact support@haven.app.";
  }

  if (code === "23505") {
    return "You already have a pending deletion request.";
  }

  return message;
}

export default function ProfileScreen() {
  const { user, profile, profileError, signOut, refreshProfile } = useAuth();
  const { enabled, busy, setEnabled } = usePushNotifications();
  const overview = useAgentOverview(
    profile?.role === "agent" ? profile.id : undefined,
  );

  const sheetRef = useRef<BottomSheetModal>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const [deletionRequest, setDeletionRequest] =
    useState<AccountDeletionRequest | null>(null);
  const [deletionBusy, setDeletionBusy] = useState(false);

  const animationConfigs = useBottomSheetTimingConfigs({
    duration: 250,
    easing: Easing.out(Easing.exp),
  });
  const version = Constants.expoConfig?.version ?? "1.0.0";
  const profileId = profile?.id;

  useFocusEffect(
    useCallback(() => {
      if (!profileId) return;
      let active = true;

      fetchPendingDeletionRequest(profileId)
        .then((request) => {
          if (active) setDeletionRequest(request);
        })
        .catch(() => {
          if (active) setDeletionRequest(null);
        });

      return () => {
        active = false;
      };
    }, [profileId]),
  );
  const isAgent = profile?.role === "agent";

  const refresh = async () => {
    setRefreshing(true);
    try {
      await refreshProfile();
    } finally {
      setRefreshing(false);
    }
  };

  const retryProfile = async () => {
    setRetrying(true);
    try {
      await refreshProfile();
    } finally {
      setRetrying(false);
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

  const submitDeletionRequest = async () => {
    if (!profile || deletionBusy) return;
    setDeletionBusy(true);
    try {
      const request = await requestAccountDeletion(profile.id);
      setDeletionRequest(request);
      Alert.alert(
        "Request sent",
        "A Haven admin will review your request before anything is removed.",
      );
    } catch (err) {
      Alert.alert("Request failed", deletionErrorMessage(err));
    } finally {
      setDeletionBusy(false);
    }
  };

  const confirmRequestDeletion = () => {
    Alert.alert(
      "Request account deletion?",
      "Your account stays active until a Haven admin approves the request. If approved, your profile, listings, membership and payments are permanently removed.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Send request",
          onPress: () => void submitDeletionRequest(),
        },
      ],
    );
  };

  const cancelDeletionRequest = async () => {
    if (!deletionRequest || deletionBusy) return;
    setDeletionBusy(true);
    try {
      await cancelAccountDeletionRequest(deletionRequest.id);
      setDeletionRequest(null);
      Alert.alert("Request cancelled", "Your deletion request was removed.");
    } catch (err) {
      Alert.alert("Could not cancel request", deletionErrorMessage(err));
    } finally {
      setDeletionBusy(false);
    }
  };

  const confirmCancelDeletion = () => {
    Alert.alert(
      "Cancel deletion request?",
      "Your account will stay active and no deletion will be processed.",
      [
        { text: "Keep request", style: "cancel" },
        {
          text: "Cancel request",
          style: "destructive",
          onPress: () => void cancelDeletionRequest(),
        },
      ],
    );
  };

  if (!profile) {
    if (!profileError) {
      return (
        <View style={styles.loading}>
          <ActivityIndicator />
        </View>
      );
    }

    return (
      <ScreenContainer
        backgroundColor="#FFFFFF"
        contentContainerStyle={styles.loadingContent}
      >
        <View style={styles.loadErrorCard}>
          <View style={styles.loadErrorIcon}>
            <HugeiconsIcon icon={Alert02Icon} size={24} color="#777777" />
          </View>
          <Text style={styles.loadErrorTitle}>Could not load your profile</Text>
          <Text style={styles.loadErrorText}>{profileError}</Text>
          <Pressable
            style={({ pressed }) => [
              styles.retryButton,
              pressed && styles.pressed,
            ]}
            onPress={() => void retryProfile()}
            disabled={retrying}
          >
            {retrying ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text style={styles.retryButtonText}>Try again</Text>
            )}
          </Pressable>
          <Pressable
            onPress={confirmSignOut}
            style={styles.errorSignOut}
            hitSlop={8}
          >
            <Text style={styles.errorSignOutText}>Sign out</Text>
          </Pressable>
        </View>
      </ScreenContainer>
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
                hint="Manage your listings"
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
          ) : (
            <ActionRow
              icon={CrownIcon}
              label="Become an agent"
              hint="Choose a membership plan to start listing"
              onPress={() => router.push("/agent/subscription" as never)}
            />
          )}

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

          <Divider />

          <ActionRow
            icon={Alert02Icon}
            label={
              deletionRequest
                ? "Account deletion pending"
                : "Request account deletion"
            }
            hint={
              deletionBusy
                ? "Please wait…"
                : deletionRequest
                  ? "Waiting for admin approval - tap to cancel"
                  : "An admin must approve before removal"
            }
            onPress={
              deletionRequest ? confirmCancelDeletion : confirmRequestDeletion
            }
            disabled={deletionBusy}
          />
        </View>
      </View>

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
  disabled = false,
}: {
  icon: typeof HelpCircleIcon;
  label: string;
  hint: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.row,
        pressed && styles.pressed,
        disabled && styles.rowDisabled,
      ]}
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
  rowDisabled: { opacity: 0.55 },
  loadingContent: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 24,
    paddingVertical: 40,
  },
  loadErrorCard: {
    alignItems: "center",
    gap: 10,
    padding: 24,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "#EEEEEE",
    backgroundColor: "#FFFFFF",
  },
  loadErrorIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F2F2F2",
  },
  loadErrorTitle: {
    fontFamily: Fonts.bold,
    fontSize: 17,
    color: "#111111",
    textAlign: "center",
  },
  loadErrorText: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    lineHeight: 19,
    color: "#777777",
    textAlign: "center",
  },
  retryButton: {
    marginTop: 6,
    height: 44,
    minWidth: 140,
    paddingHorizontal: 20,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: accentColour,
  },
  retryButtonText: {
    fontFamily: Fonts.semiBold,
    fontSize: 13,
    color: "#FFFFFF",
  },
  errorSignOut: {
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  errorSignOutText: {
    fontFamily: Fonts.semiBold,
    fontSize: 13,
    color: "#E5484D",
  },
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
