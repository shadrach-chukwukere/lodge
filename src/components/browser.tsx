import { Bookmark02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react-native";
import { Image } from "expo-image";
import { router, useFocusEffect } from "expo-router";
import { useVideoPlayer, VideoView } from "expo-video";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
  type FlatListProps,
} from "react-native";

export type Lodge = {
  id: string;
  name: string;
  location: string;
  price: string;
  shortNote: string;
  description: string;
  media: { type: "image"; urls: string[] } | { type: "video"; url: string };
  agent: { name: string; avatar: string; whatsapp: string };
  likes: number;
};

type Props = {
  lodges: Lodge[];
  bottomOffset?: number;
  onEndReached?: () => void;
  // Optional: connect to a real saved store. Without them the grid
  // keeps its own local saved state.
  isSaved?: (id: string) => boolean;
  onToggleSave?: (lodge: Lodge) => void;
  // Optional pull to refresh and empty state
  refreshing?: boolean;
  onRefresh?: () => void;
  ListEmptyComponent?: FlatListProps<Lodge>["ListEmptyComponent"];
  // Optional header (e.g. agent info) that scrolls with the grid
  ListHeaderComponent?: FlatListProps<Lodge>["ListHeaderComponent"];
  // Space above the first row (default 12). Use the status bar height
  ListFooterComponent?: FlatListProps<Lodge>["ListFooterComponent"];
  // here if the grid should scroll through the status bar.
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

  // Pause everything when the user leaves this screen
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => setFocused(false);
    }, []),
  );

  // These two must stay stable between renders
  const viewability = useRef({ itemVisiblePercentThreshold: 60 }).current;
  const onViewable = useRef<
    NonNullable<FlatListProps<Lodge>["onViewableItemsChanged"]>
  >(({ viewableItems }) => {
    setVisibleIds(new Set(viewableItems.map((v) => (v.item as Lodge).id)));
  }).current;

  const checkSaved = (id: string) => (isSaved ? isSaved(id) : !!localSaved[id]);

  const toggleSave = (lodge: Lodge) => {
    if (onToggleSave) onToggleSave(lodge);
    else setLocalSaved((s) => ({ ...s, [lodge.id]: !s[lodge.id] }));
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
      viewabilityConfig={viewability}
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
          onOpen={() => router.push(`/lodge/${item.id}` as any)}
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
  return (
    <Pressable style={styles.card} onPress={onOpen}>
      <View style={styles.media}>
        {lodge.media.type === "video" ? (
          <LodgeVideo url={lodge.media.url} active={active} />
        ) : (
          <Image
            source={lodge.media.urls[0]}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
          />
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
        {lodge.shortNote}
      </Text>
    </Pressable>
  );
}

function LodgeVideo({ url, active }: { url: string; active: boolean }) {
  const player = useVideoPlayer(url, (p) => {
    p.loop = true;
    p.muted = true;
  });

  // Only videos currently in view play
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
