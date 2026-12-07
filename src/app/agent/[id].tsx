import { LodgeGrid } from "@/components/browser";
import { ScreenContainer } from "@/components/containers";
import { useFollow, useAgent } from "@/hooks/use-agent";
import { useSaveToggle, useSavedIds } from "@/hooks/use-lodges";
import { useHaptics } from "@/hooks/use-haptics";
import { digitsOnly, initials } from "@/lib/format";
import {
  ArrowLeft01Icon,
  Call02Icon,
  CheckmarkBadge01Icon,
  Message01Icon,
  Share01Icon,
  StarIcon,
  UserAdd01Icon,
  UserCheck01Icon,
  UserGroupIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react-native";
import { Image } from "expo-image";
import { openURL } from "expo-linking";
import { router, useLocalSearchParams } from "expo-router";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  Share,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const open = (url: string) =>
  openURL(url).catch(() => Alert.alert("No app found to open this"));

export default function Agent() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const haptics = useHaptics();

  const query = useAgent(id);
  const follow = useFollow(id ?? "");
  const saved = useSavedIds();
  const toggleSave = useSaveToggle();

  const data = query.data;
  const agent = data?.agent;

  const chat = () => {
    if (!agent) return;
    const phone = digitsOnly(agent.phone ?? "");
    if (!phone) {
      Alert.alert("No WhatsApp number", "This agent has not added a number.");
      return;
    }
    const text = encodeURIComponent(
      `Hi ${agent.name.split(" ")[0]}, I found you on Haven.`,
    );
    void open(`https://wa.me/${phone}?text=${text}`);
  };

  const call = () => {
    if (!agent) return;
    const phone = digitsOnly(agent.phone ?? "");
    if (!phone) {
      Alert.alert("No phone number", "This agent has not added a number.");
      return;
    }
    void open(`tel:${phone}`);
  };

  const share = () => {
    if (!agent) return;
    void Share.share({
      message: `Check out ${agent.name} on Haven`,
      ...(id
        ? {
            url: `haven://agent/${id}`,
          }
        : {}),
    });
  };

  const toggleFollow = async () => {
    if (!agent || agent.isSelf) return;
    await haptics.light();
    follow.mutate(!agent.isFollowing);
  };

  return (
    <ScreenContainer
      scrollEnabled={false}
      edges={["left", "right"]}
      keyboardAvoiding={false}
      statusBarStyle="dark-content"
      style={styles.screen}
    >
      {query.isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator />
        </View>
      ) : query.isError ? (
        <Pressable style={styles.center} onPress={() => void query.refetch()}>
          <Text style={styles.muted}>Could not load. Tap to retry.</Text>
        </Pressable>
      ) : !agent ? (
        <View style={styles.center}>
          <Text style={styles.emptyTitle}>Agent not found</Text>
          <Text style={styles.muted}>
            This profile may have been removed.
          </Text>
        </View>
      ) : (
        <LodgeGrid
          lodges={data?.lodges ?? []}
          bottomOffset={40}
          topOffset={0}
          isSaved={(lodgeId) => saved.data?.has(lodgeId) ?? false}
          onToggleSave={(lodge) =>
            toggleSave.mutate({
              lodgeId: lodge.id,
              saved: !(saved.data?.has(lodge.id) ?? false),
            })
          }
          refreshing={query.isRefetching}
          onRefresh={() => void query.refetch()}
          ListHeaderComponent={
            <View style={[styles.hero, { paddingTop: insets.top + 64 }]}>
              <View style={styles.avatarWrap}>
                {agent.avatar ? (
                  <Image source={agent.avatar} style={styles.avatar} />
                ) : (
                  <Text style={styles.avatarText}>{initials(agent.name)}</Text>
                )}
              </View>

              <View style={styles.nameRow}>
                <Text style={styles.name}>{agent.name}</Text>
                {agent.isVerified ? (
                  <HugeiconsIcon
                    icon={CheckmarkBadge01Icon}
                    size={18}
                    color="#0077BE"
                  />
                ) : null}
              </View>
              <Text style={styles.role}>Listing agent</Text>
              {agent.bio ? <Text style={styles.bio}>{agent.bio}</Text> : null}

              <View style={styles.stats}>
                <Stat
                  icon={UserGroupIcon}
                  value={String(agent.followers)}
                  label="Followers"
                />
                <View style={styles.statDivider} />
                <Stat
                  icon={UserGroupIcon}
                  value={String(agent.listings)}
                  label="Listings"
                />
                <View style={styles.statDivider} />
                <Stat
                  icon={StarIcon}
                  value={agent.rating.toFixed(1)}
                  label={`${agent.reviews} reviews`}
                />
              </View>

              <View style={styles.actions}>
                {agent.isSelf ? (
                  <Pressable
                    style={styles.follow}
                    onPress={() => router.push("/profile" as never)}
                  >
                    <Text style={styles.followText}>Edit your profile</Text>
                  </Pressable>
                ) : (
                  <Pressable
                    style={[styles.follow, agent.isFollowing && styles.following]}
                    onPress={() => void toggleFollow()}
                    disabled={follow.isPending}
                  >
                    <HugeiconsIcon
                      icon={agent.isFollowing ? UserCheck01Icon : UserAdd01Icon}
                      size={18}
                      color={agent.isFollowing ? "#111" : "#FFF"}
                    />
                    <Text
                      style={[
                        styles.followText,
                        agent.isFollowing && styles.followingText,
                      ]}
                    >
                      {agent.isFollowing ? "Following" : "Follow"}
                    </Text>
                  </Pressable>
                )}

                <Pressable
                  style={styles.iconBtn}
                  onPress={chat}
                  accessibilityLabel="Chat on WhatsApp"
                >
                  <HugeiconsIcon icon={Message01Icon} size={20} color="#FFF" />
                </Pressable>

                <Pressable
                  style={styles.iconBtnSoft}
                  onPress={call}
                  accessibilityLabel="Call"
                >
                  <HugeiconsIcon icon={Call02Icon} size={20} color="#111" />
                </Pressable>

                <Pressable
                  style={styles.iconBtnSoft}
                  onPress={share}
                  accessibilityLabel="Share profile"
                >
                  <HugeiconsIcon icon={Share01Icon} size={20} color="#111" />
                </Pressable>
              </View>

              <Text style={styles.sectionTitle}>
                Listings ({agent.listings})
              </Text>
            </View>
          }
          ListEmptyComponent={
            <Text style={styles.empty}>
              {agent.isSelf
                ? "You have not published any properties yet."
                : "No uploads yet"}
            </Text>
          }
        />
      )}

      <Pressable
        style={[styles.back, { top: insets.top + 8 }]}
        onPress={() => router.back()}
        accessibilityLabel="Back"
        hitSlop={6}
      >
        <HugeiconsIcon icon={ArrowLeft01Icon} size={20} color="#111" />
      </Pressable>
    </ScreenContainer>
  );
}

function Stat({
  icon,
  value,
  label,
}: {
  icon: typeof StarIcon;
  value: string;
  label: string;
}) {
  return (
    <View style={styles.stat}>
      <HugeiconsIcon icon={icon} size={15} color="#777" />
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#FFF" },
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 8 },
  back: {
    position: "absolute",
    left: 14,
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F2F2F2",
  },
  hero: { alignItems: "center", paddingBottom: 8 },
  avatarWrap: {
    width: 104,
    height: 104,
    borderRadius: 52,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    backgroundColor: "#EAF4FA",
    borderWidth: 1,
    borderColor: "#D6E8F3",
  },
  avatar: { width: "100%", height: "100%" },
  avatarText: {
    fontFamily: "SpaceGroteskBold",
    fontSize: 34,
    color: "#0077BE",
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 12,
  },
  name: {
    fontSize: 22,
    color: "#111",
    fontFamily: "SpaceGroteskBold",
  },
  role: {
    marginTop: 2,
    fontSize: 13,
    color: "#777",
    fontFamily: "SpaceGroteskRegular",
  },
  bio: {
    marginTop: 10,
    paddingHorizontal: 12,
    fontSize: 13,
    lineHeight: 19,
    textAlign: "center",
    color: "#555",
    fontFamily: "SpaceGroteskRegular",
  },
  stats: {
    marginTop: 20,
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "stretch",
    paddingVertical: 12,
    borderRadius: 18,
    backgroundColor: "#F7F9FA",
  },
  stat: { flex: 1, alignItems: "center", gap: 2 },
  statDivider: { width: 1, height: 30, backgroundColor: "#E6E6E6" },
  statValue: { fontSize: 17, color: "#111", fontFamily: "SpaceGroteskBold" },
  statLabel: {
    fontSize: 11,
    color: "#777",
    fontFamily: "SpaceGroteskRegular",
  },
  actions: {
    marginTop: 18,
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "stretch",
    gap: 10,
  },
  follow: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#111",
  },
  following: {
    backgroundColor: "#F2F2F2",
    borderWidth: 1,
    borderColor: "#E2E2E2",
  },
  followText: {
    color: "#FFF",
    fontSize: 14,
    fontFamily: "SpaceGroteskBold",
  },
  followingText: { color: "#111" },
  iconBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#0077BE",
  },
  iconBtnSoft: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F2F2F2",
  },
  sectionTitle: {
    alignSelf: "flex-start",
    marginTop: 24,
    marginBottom: 14,
    fontSize: 17,
    color: "#111",
    fontFamily: "SpaceGroteskBold",
  },
  muted: {
    fontSize: 13,
    color: "#777",
    fontFamily: "SpaceGroteskRegular",
    textAlign: "center",
  },
  emptyTitle: {
    fontSize: 17,
    color: "#111",
    fontFamily: "SpaceGroteskBold",
  },
  empty: {
    textAlign: "center",
    padding: 32,
    color: "#777",
    fontFamily: "SpaceGroteskMedium",
  },
});
