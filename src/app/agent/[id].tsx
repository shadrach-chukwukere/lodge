import { LodgeGrid } from "@/components/browser";
import { ScreenContainer } from "@/components/containers";
import { useAgent } from "@/lib/use-agent";
import {
  ArrowLeft01Icon,
  Call02Icon,
  Mail01Icon,
  Message01Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react-native";
import { Image } from "expo-image";
import { openURL } from "expo-linking";
import { router, useLocalSearchParams } from "expo-router";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const open = (url: string) =>
  openURL(url).catch(() => Alert.alert("No app found to open this"));

export default function Agent() {
  // id is the agent's WhatsApp number, as passed from the lodge page
  const { id } = useLocalSearchParams<{ id: string }>();
  const { agent, error, retry } = useAgent(id);
  const insets = useSafeAreaInsets();

  return (
    <ScreenContainer
      scrollEnabled={true}
      edges={["left", "right"]}
      keyboardAvoiding={false}
      statusBarStyle="dark-content"
      style={styles.screen}
    >
      {!agent ? (
        <View style={styles.center}>
          {error ? (
            <Pressable onPress={retry}>
              <Text style={styles.muted}>Could not load. Tap to retry.</Text>
            </Pressable>
          ) : (
            <ActivityIndicator />
          )}
        </View>
      ) : (
        <LodgeGrid
          lodges={agent.lodges}
          bottomOffset={40}
          topOffset={0}
          ListHeaderComponent={
            <View style={[styles.hero, { paddingTop: insets.top + 64 }]}>
              <Image source={agent.avatar} style={styles.avatar} />
              <Text style={styles.name}>{agent.name}</Text>
              <Text style={styles.role}>Listing agent</Text>

              {/* Plain stats, no card */}
              <View style={styles.stats}>
                <Stat value={String(agent.lodges.length)} label="Listings" />
                <Stat value={agent.rating.toFixed(1)} label="Rating" />
                <Stat value={String(agent.reviews)} label="Reviews" />
              </View>

              {/* One row: WhatsApp button + call and email icons */}
              <View style={styles.actions}>
                <Pressable
                  style={styles.primary}
                  onPress={() =>
                    open(`https://wa.me/${id}?text=${encodeURIComponent("Hi")}`)
                  }
                >
                  <HugeiconsIcon icon={Message01Icon} size={18} color="#FFF" />
                  <Text style={styles.primaryText}>Chat on WhatsApp</Text>
                </Pressable>

                <Pressable
                  style={styles.iconBtn}
                  onPress={() => open(`tel:${agent.phone}`)}
                  accessibilityLabel="Call"
                >
                  <HugeiconsIcon icon={Call02Icon} size={20} color="#111" />
                </Pressable>

                <Pressable
                  style={styles.iconBtn}
                  onPress={() => open(`mailto:${agent.email}`)}
                  accessibilityLabel="Email"
                >
                  <HugeiconsIcon icon={Mail01Icon} size={20} color="#111" />
                </Pressable>
              </View>

              <Text style={styles.sectionTitle}>
                Listings ({agent.lodges.length})
              </Text>
            </View>
          }
          ListEmptyComponent={<Text style={styles.empty}>No uploads yet</Text>}
        />
      )}

      {/* Floating back button */}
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

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#FFF" },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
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
  avatar: {
    width: 104,
    height: 104,
    borderRadius: 52,
    backgroundColor: "#EEE",
  },
  name: {
    marginTop: 12,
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
  stats: {
    marginTop: 20,
    flexDirection: "row",
    alignSelf: "stretch",
  },
  stat: { flex: 1, alignItems: "center", gap: 2 },
  statValue: { fontSize: 18, color: "#111", fontFamily: "SpaceGroteskBold" },
  statLabel: { fontSize: 12, color: "#777", fontFamily: "SpaceGroteskRegular" },
  actions: {
    marginTop: 20,
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "stretch",
    gap: 10,
  },
  primary: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#111",
  },
  primaryText: { color: "#FFF", fontSize: 15, fontFamily: "SpaceGroteskBold" },
  iconBtn: {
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
  muted: { fontSize: 13, color: "#777", fontFamily: "SpaceGroteskRegular" },
  empty: {
    textAlign: "center",
    padding: 32,
    color: "#777",
    fontFamily: "SpaceGroteskMedium",
  },
});
