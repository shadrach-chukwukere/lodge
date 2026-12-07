import type { Lodge } from "@/lib/types";
import { Bookmark02Icon, Building02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react-native";
import { Image } from "expo-image";
import { router, useFocusEffect } from "expo-router";
import { useVideoPlayer, VideoView } from "expo-video";
import { useCallback, useEffect, useState } from "react";
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
  type FlatListProps,
} from "react-native";

const VIEWABILITY_CONFIG = { itemVisiblePercentThreshold: 60 };

type Props = {
  lodges: Lodge[];
  bottomOffset?: number;
  onEndReached?: () => void;
  isSaved?: (id: string) => boolean;
  onToggleSave?: (lodge: Lodge) => void;
  refreshing?: boolean;
  onRefresh?: () => void;
  ListEmptyComponent?: FlatListProps<Lodge>["ListEmptyComponent"];
  ListHeaderComponent?: FlatListProps<Lodge>["ListHeaderComponent"];
  ListFooterComponent?: FlatListProps<Lodge>["ListFooterComponent"];
  topOffset?: number;
};

export function LodgeGrid({
  lodges,
  bottomOffset = 90,
  onEndReached,
  isSaved,
  onToggleSave,
  refreshing,
  onRefresh,
  ListEmptyComponent,
  ListFooterComponent,
  ListHeaderComponent,
  topOffset = 12,
}: Props) {
  const [visibleIds, setVisibleIds] = useState<Set<string>>(new Set());
  const [focused, setFocused] = useState(true);
  const [localSaved, setLocalSaved] = useState<Record<string, boolean>>({});

  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => setFocused(false);
    }, []),
  );

  const onViewable = useCallback<
    NonNullable<FlatListProps<Lodge>["onViewableItemsChanged"]>
  >(({ viewableItems }) => {
    setVisibleIds(new Set(viewableItems.map((v) => (v.item as Lodge).id)));
  }, []);

  const checkSaved = (id: string) => (isSaved ? isSaved(id) : !!localSaved[id]);

  const toggleSave = (lodge: Lodge) => {
    if (onToggleSave) onToggleSave(lodge);
    else setLocalSaved((saved) => ({ ...saved, [lodge.id]: !saved[lodge.id] }));
  };

  return (
    <FlatList
      data={lodges}
      keyExtractor={(item) => item.id}
      numColumns={2}
      extraData={[visibleIds, focused, localSaved, isSaved]}
      columnWrapperStyle={styles.row}
      contentContainerStyle={[
        styles.content,
        { paddingTop: topOffset, paddingBottom: bottomOffset },
        lodges.length === 0 && styles.contentEmpty,
      ]}
      ListHeaderComponent={ListHeaderComponent}
      ListFooterComponent={ListFooterComponent}
      showsVerticalScrollIndicator={false}
      viewabilityConfig={VIEWABILITY_CONFIG}
      onViewableItemsChanged={onViewable}
      onEndReached={onEndReached}
      onEndReachedThreshold={0.5}
      refreshing={refreshing}
      onRefresh={onRefresh}
      ListEmptyComponent={ListEmptyComponent}
      renderItem={({ item }) => (
        <LodgeCard
          lodge={item}
          active={focused && visibleIds.has(item.id)}
          saved={checkSaved(item.id)}
          onSave={() => toggleSave(item)}
          onOpen={() => router.push(`/lodge/${item.id}` as never)}
        />
      )}
    />
  );
}

function LodgeCard({
  lodge,
  active,
  saved,
  onSave,
  onOpen,
}: {
  lodge: Lodge;
  active: boolean;
  saved: boolean;
  onSave: () => void;
  onOpen: () => void;
}) {
  const cover = lodge.media[0];

  return (
    <Pressable style={styles.card} onPress={onOpen}>
      <View style={styles.media}>
        {cover?.kind === "video" ? (
          <LodgeVideo url={cover.url} active={active} />
        ) : cover ? (
          <Image
            source={cover.url}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            transition={160}
          />
        ) : (
          <View style={styles.placeholder}>
            <HugeiconsIcon icon={Building02Icon} size={26} color="#B0B0B0" />
          </View>
        )}

        {lodge.condition !== "New" && (
          <View style={styles.condition}>
            <Text style={styles.conditionText}>{lodge.condition}</Text>
          </View>
        )}

        <Pressable
          style={styles.save}
          onPress={onSave}
          hitSlop={8}
          accessibilityLabel={saved ? "Unsave" : "Save"}
        >
          <HugeiconsIcon
            icon={Bookmark02Icon}
            size={16}
            color={saved ? "#FFD60A" : "#FFF"}
            fill={saved ? "#FFD60A" : "none"}
          />
        </Pressable>
      </View>

      <Text style={styles.price} numberOfLines={1}>
        {lodge.price}
      </Text>
      <Text style={styles.note} numberOfLines={2}>
        {lodge.shortNote || lodge.name}
      </Text>
    </Pressable>
  );
}

function LodgeVideo({ url, active }: { url: string; active: boolean }) {
  const player = useVideoPlayer(url, (p) => {
    p.loop = true;
    p.muted = true;
  });

  useEffect(() => {
    if (active) player.play();
    else player.pause();
  }, [active, player]);

  return (
    <VideoView
      player={player}
      style={StyleSheet.absoluteFill}
      contentFit="cover"
      nativeControls={false}
    />
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 12, paddingTop: 12 },
  contentEmpty: { flexGrow: 1 },
  row: { gap: 12, marginBottom: 16 },
  card: { flex: 1, gap: 4, elevation: 0, shadowOpacity: 0 },
  media: {
    width: "100%",
    aspectRatio: 4 / 5,
    borderRadius: 14,
    overflow: "hidden",
    backgroundColor: "#E5E5E5",
    elevation: 0,
  },
  placeholder: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F0F0F0",
  },
  condition: {
    position: "absolute",
    top: 8,
    left: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    backgroundColor: "rgba(0,0,0,0.45)",
  },
  conditionText: {
    fontSize: 10,
    color: "#FFF",
    fontFamily: "SpaceGroteskMedium",
  },
  save: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.35)",
  },
  price: {
    marginTop: 6,
    fontSize: 15,
    color: "#111",
    fontFamily: "SpaceGroteskBold",
  },
  note: {
    fontSize: 13,
    lineHeight: 18,
    color: "#555",
    fontFamily: "SpaceGroteskRegular",
  },
});
