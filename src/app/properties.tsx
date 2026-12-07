import { ScreenContainer } from "@/components/containers";
import PropertySheet from "@/components/property-sheet";
import { Sheet } from "@/components/sheet";
import Button from "@/components/ui/button";
import { accentColour } from "@/constants/color";
import { useHaptics } from "@/hooks/use-haptics";
import { useProperties } from "@/hooks/use-lodges";
import { useAuth } from "@/lib/auth";
import { getErrorMessage } from "@/lib/errors";
import { formatNaira } from "@/lib/format";
import type { Lodge } from "@/lib/types";
import {
  Add01Icon,
  ArrowLeft01Icon,
  Building02Icon,
  PencilEdit01Icon,
  Tag01Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react-native";
import { BottomSheetModal } from "@gorhom/bottom-sheet";
import { Image } from "expo-image";
import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function PropertiesScreen() {
  const { profile, upgradeToAgent } = useAuth();
  const insets = useSafeAreaInsets();
  const haptics = useHaptics();
  const query = useProperties(profile?.id);

  const sheetRef = useRef<BottomSheetModal>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<Lodge | null>(null);
  const [sheetKey, setSheetKey] = useState(0);
  const [upgrading, setUpgrading] = useState(false);

  const isAgent = profile?.role === "agent";
  const properties = query.data ?? [];

  useEffect(() => {
    if (sheetOpen) sheetRef.current?.present();
  }, [sheetOpen]);

  const openSheet = (lodge: Lodge | null) => {
    setEditing(lodge);
    setSheetKey((key) => key + 1);
    setSheetOpen(true);
  };

  const closeSheet = () => {
    sheetRef.current?.dismiss();
  };

  const becomeAgent = async () => {
    setUpgrading(true);
    try {
      await upgradeToAgent();
      await haptics.success();
    } catch (error) {
      Alert.alert("Could not upgrade account", getErrorMessage(error));
    } finally {
      setUpgrading(false);
    }
  };

  return (
    <ScreenContainer
      scrollEnabled={false}
      contentContainerStyle={styles.body}
      backgroundColor="#FFFFFF"
    >
      <View style={styles.header}>
        <Pressable
          style={styles.back}
          onPress={() => router.back()}
          accessibilityLabel="Back"
          hitSlop={8}
        >
          <HugeiconsIcon icon={ArrowLeft01Icon} size={20} color="#111" />
        </Pressable>
        <Text style={styles.title}>Properties</Text>
        {isAgent ? (
          <Text style={styles.count}>{properties.length}</Text>
        ) : (
          <View style={styles.headerSpacer} />
        )}
      </View>

      {!profile ? (
        <View style={styles.center}>
          <ActivityIndicator />
        </View>
      ) : !isAgent ? (
        <View style={styles.center}>
          <View style={styles.upgrade}>
            <View style={styles.upgradeIcon}>
              <HugeiconsIcon icon={Tag01Icon} size={26} color={accentColour} />
            </View>
            <Text style={styles.upgradeTitle}>Become an agent</Text>
            <Text style={styles.upgradeText}>
              Publish lodges, manage your listings and reach students looking
              for a place. It takes one tap.
            </Text>
            <Button
              title={upgrading ? "Upgrading..." : "Upgrade to agent"}
              onPress={() => void becomeAgent()}
              loading={upgrading}
              disabled={upgrading}
              style={styles.upgradeButton}
            />
          </View>
        </View>
      ) : (
        <FlatList
          data={properties}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.list,
            properties.length === 0 && styles.listEmpty,
          ]}
          refreshing={query.isRefetching}
          onRefresh={() => void query.refetch()}
          ListEmptyComponent={
            query.isLoading ? (
              <View style={styles.center}>
                <ActivityIndicator />
              </View>
            ) : query.isError ? (
              <Pressable
                style={styles.center}
                onPress={() => void query.refetch()}
              >
                <Text style={styles.muted}>
                  Could not load your properties. Tap to retry.
                </Text>
              </Pressable>
            ) : (
              <View style={styles.center}>
                <View style={styles.emptyIcon}>
                  <HugeiconsIcon
                    icon={Building02Icon}
                    size={28}
                    color="#B0B0B0"
                  />
                </View>
                <Text style={styles.emptyTitle}>No properties yet</Text>
                <Text style={styles.muted}>
                  Tap the + button to publish your first listing.
                </Text>
              </View>
            )
          }
          renderItem={({ item }) => (
            <Pressable
              onPress={() => openSheet(item)}
              style={({ pressed }) => [
                styles.card,
                pressed && styles.pressed,
              ]}
            >
              {item.media[0]?.kind === "video" ? (
                <View style={styles.coverPlaceholder}>
                  <Text style={styles.coverVideo}>▶</Text>
                </View>
              ) : item.media[0] ? (
                <Image source={item.media[0].url} style={styles.cover} />
              ) : (
                <View style={styles.coverPlaceholder}>
                  <HugeiconsIcon
                    icon={Building02Icon}
                    size={24}
                    color="#B0B0B0"
                  />
                </View>
              )}

              <View style={styles.cardText}>
                <Text style={styles.cardName} numberOfLines={1}>
                  {item.name}
                </Text>
                <Text style={styles.cardArea} numberOfLines={1}>
                  {item.area} · {item.condition}
                </Text>
                <Text style={styles.cardPrice} numberOfLines={1}>
                  {formatNaira(item.priceAmount)}
                  <Text style={styles.cardPeriod}>/year</Text>
                </Text>
                <View style={styles.badges}>
                  <View
                    style={[
                      styles.badge,
                      item.isPublished ? styles.badgeLive : styles.badgeDraft,
                    ]}
                  >
                    <Text
                      style={[
                        styles.badgeText,
                        item.isPublished
                          ? styles.badgeTextLive
                          : styles.badgeTextDraft,
                      ]}
                    >
                      {item.isPublished ? "Published" : "Draft"}
                    </Text>
                  </View>
                  {item.media.length > 0 ? (
                    <Text style={styles.mediaCount}>
                      {item.media.length}{" "}
                      {item.media.length === 1 ? "file" : "files"}
                    </Text>
                  ) : null}
                </View>
              </View>

              <View style={styles.edit}>
                <HugeiconsIcon
                  icon={PencilEdit01Icon}
                  size={18}
                  color="#777"
                />
              </View>
            </Pressable>
          )}
        />
      )}

      {isAgent ? (
        <Pressable
          style={({ pressed }) => [
            styles.fab,
            { bottom: insets.bottom + 24 },
            pressed && styles.pressed,
          ]}
          onPress={() => openSheet(null)}
          accessibilityLabel="Add property"
        >
          <HugeiconsIcon icon={Add01Icon} size={28} color="#FFF" />
        </Pressable>
      ) : null}

      <Sheet
        ref={sheetRef}
        snapPoints={["94%"]}
        scrollable
        onClose={() => {
          setSheetOpen(false);
          setEditing(null);
        }}
        keyboardBehavior="interactive"
      >
        {sheetOpen && profile ? (
          <PropertySheet
            key={sheetKey}
            lodge={editing}
            userId={profile.id}
            onDone={closeSheet}
          />
        ) : null}
      </Sheet>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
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
  title: {
    flex: 1,
    fontSize: 20,
    color: "#111",
    fontFamily: "SpaceGroteskBold",
  },
  count: {
    fontSize: 13,
    color: "#777",
    fontFamily: "SpaceGroteskMedium",
  },
  headerSpacer: { width: 24 },
  list: {
    paddingHorizontal: 16,
    paddingTop: 6,
    paddingBottom: 120,
    gap: 10,
  },
  listEmpty: { flexGrow: 1 },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
    paddingVertical: 40,
    gap: 8,
  },
  muted: {
    fontSize: 14,
    lineHeight: 21,
    textAlign: "center",
    color: "#777",
    fontFamily: "SpaceGroteskRegular",
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 10,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#EEEEEE",
    backgroundColor: "#FFFFFF",
  },
  cover: {
    width: 84,
    height: 92,
    borderRadius: 12,
    backgroundColor: "#EEE",
  },
  coverPlaceholder: {
    width: 84,
    height: 92,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F2F2F2",
  },
  coverVideo: { fontSize: 16, color: "#777" },
  cardText: { flex: 1, gap: 2 },
  cardName: {
    fontSize: 15,
    color: "#111",
    fontFamily: "SpaceGroteskBold",
  },
  cardArea: {
    fontSize: 12,
    color: "#777",
    fontFamily: "SpaceGroteskRegular",
  },
  cardPrice: {
    marginTop: 2,
    fontSize: 15,
    color: "#111",
    fontFamily: "SpaceGroteskBold",
  },
  cardPeriod: {
    fontSize: 12,
    color: "#888",
    fontFamily: "SpaceGroteskRegular",
  },
  badges: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 4,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  badgeLive: { backgroundColor: "#E8F6EF" },
  badgeDraft: { backgroundColor: "#F3F3F3" },
  badgeText: { fontSize: 10, fontFamily: "SpaceGroteskMedium" },
  badgeTextLive: { color: "#1D7A4D" },
  badgeTextDraft: { color: "#777777" },
  mediaCount: {
    fontSize: 10,
    color: "#999",
    fontFamily: "SpaceGroteskRegular",
  },
  edit: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F5F5F5",
  },
  fab: {
    position: "absolute",
    right: 20,
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#111",
    boxShadow: "0px 8px 20px rgba(0,0,0,0.25)",
  },
  pressed: { opacity: 0.75 },
  upgrade: {
    width: "100%",
    alignItems: "center",
    gap: 10,
    padding: 24,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "#E8EEF2",
    backgroundColor: "#F7FBFD",
  },
  upgradeIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#EAF4FA",
  },
  upgradeTitle: {
    fontSize: 19,
    color: "#111",
    fontFamily: "SpaceGroteskBold",
  },
  upgradeText: {
    fontSize: 14,
    lineHeight: 21,
    textAlign: "center",
    color: "#666",
    fontFamily: "SpaceGroteskRegular",
  },
  upgradeButton: { alignSelf: "stretch", marginTop: 8 },
  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F2F2F2",
    marginBottom: 4,
  },
  emptyTitle: {
    fontSize: 17,
    color: "#111",
    fontFamily: "SpaceGroteskBold",
  },
});
