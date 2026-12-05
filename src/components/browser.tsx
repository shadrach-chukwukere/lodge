import {
    Alert02Icon,
    ArrowDown01Icon,
    ArrowUp01Icon,
    Bookmark02Icon,
    FavouriteIcon,
    Message01Icon,
    PlayIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react-native";
import { useEvent } from "expo";
import { BlurView } from "expo-blur";
import { Image } from "expo-image";
import { openURL } from "expo-linking";
import { useFocusEffect } from "expo-router";
import { useVideoPlayer, VideoView } from "expo-video";
import { useCallback, useEffect, useRef, useState } from "react";
import {
    Alert,
    FlatList,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
    type FlatListProps,
} from "react-native";

import Animated, {
    Easing,
    FadeIn,
    FadeOut,
    SlideInDown,
    SlideOutDown,
} from "react-native-reanimated";

export type Lodge = {
  id: string;
  name: string;
  location: string;
  price: string;
  shortNote: string;
  description: string;
  media: { type: "image"; urls: string[] } | { type: "video"; url: string };
  agent: { name: string; avatar: string; whatsapp: string }; // e.g. 2348012345678
  likes: number;
};

type Props = {
  lodges: Lodge[];
  bottomOffset?: number;
  initialIndex?: number;
  onEndReached?: () => void;
};

export function LodgeFeed({ lodges, bottomOffset = 90 }: Props) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [activeId, setActiveId] = useState(lodges[0]?.id);
  const [focused, setFocused] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [liked, setLiked] = useState<Record<string, boolean>>({});
  const [saved, setSaved] = useState<Record<string, boolean>>({});

  // Stop playback when the user leaves this screen
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => setFocused(false);
    }, []),
  );

  // These two must stay stable between renders
  const viewability = useRef({ itemVisiblePercentThreshold: 80 }).current;
  const onViewable = useRef<
    NonNullable<FlatListProps<Lodge>["onViewableItemsChanged"]>
  >(({ viewableItems }) => {
    const first = viewableItems[0];
    if (first) {
      setActiveId((first.item as Lodge).id);
      setExpandedId(null);
    }
  }).current;

  return (
    <View style={styles.screen} onLayout={(e) => setSize(e.nativeEvent.layout)}>
      {size.height > 0 && (
        <FlatList
          data={lodges}
          keyExtractor={(item) => item.id}
          extraData={[activeId, focused, expandedId, liked, saved]}
          pagingEnabled
          scrollEnabled={!expandedId}
          showsVerticalScrollIndicator={false}
          decelerationRate="fast"
          windowSize={3}
          initialNumToRender={1}
          maxToRenderPerBatch={2}
          getItemLayout={(_, index) => ({
            length: size.height,
            offset: size.height * index,
            index,
          })}
          viewabilityConfig={viewability}
          onViewableItemsChanged={onViewable}
          renderItem={({ item }) => (
            <LodgeCard
              lodge={item}
              width={size.width}
              height={size.height}
              bottomOffset={bottomOffset}
              active={focused && item.id === activeId}
              expanded={expandedId === item.id}
              onToggle={() =>
                setExpandedId((id) => (id === item.id ? null : item.id))
              }
              liked={!!liked[item.id]}
              saved={!!saved[item.id]}
              onLike={() => setLiked((s) => ({ ...s, [item.id]: !s[item.id] }))}
              onSave={() => setSaved((s) => ({ ...s, [item.id]: !s[item.id] }))}
            />
          )}
        />
      )}
    </View>
  );
}

type CardProps = {
  lodge: Lodge;
  width: number;
  height: number;
  bottomOffset: number;
  active: boolean;
  expanded: boolean;
  liked: boolean;
  saved: boolean;
  onToggle: () => void;
  onLike: () => void;
  onSave: () => void;
};

function LodgeCard(props: CardProps) {
  const { lodge, width, height, bottomOffset, expanded } = props;

  const contact = async () => {
    const text = encodeURIComponent(`Hi, I'm interested in ${lodge.name}`);
    try {
      await openURL(`https://wa.me/${lodge.agent.whatsapp}?text=${text}`);
    } catch {
      Alert.alert("Could not open WhatsApp");
    }
  };

  // Connect this to your backend
  const report = () => {
    const send = (reason: string) => () => {
      console.log("report", lodge.id, reason);
      Alert.alert("Thanks", "Your report has been noted.");
    };
    Alert.alert("Report listing", "What is wrong?", [
      { text: "Fake or scam", onPress: send("scam") },
      { text: "Bad or wrong info", onPress: send("bad") },
      { text: "Cancel", style: "cancel" },
    ]);
  };

  return (
    <View style={{ width, height, backgroundColor: "#000" }}>
      {lodge.media.type === "video" ? (
        <LodgeVideo
          url={lodge.media.url}
          active={props.active}
          bottomOffset={bottomOffset}
        />
      ) : (
        <LodgeImages
          urls={lodge.media.urls}
          width={width}
          height={height}
          bottomOffset={bottomOffset}
        />
      )}

      {!expanded && (
        <>
          <View style={[styles.actions, { bottom: bottomOffset + 20 }]}>
            <Image source={lodge.agent.avatar} style={styles.avatar} />
            <Action
              icon={FavouriteIcon}
              label={String(lodge.likes + (props.liked ? 1 : 0))}
              color={props.liked ? "#FF3B5C" : "#FFF"}
              filled={props.liked}
              onPress={props.onLike}
            />
            <Action
              icon={Bookmark02Icon}
              label={props.saved ? "Saved" : "Save"}
              color={props.saved ? "#FFD60A" : "#FFF"}
              filled={props.saved}
              onPress={props.onSave}
            />
            <Action icon={Message01Icon} label="Agent" onPress={contact} />
            <Action icon={Alert02Icon} label="Report" onPress={report} />
          </View>

          <View style={[styles.info, { bottom: bottomOffset + 20 }]}>
            <Text style={styles.title}>{lodge.name}</Text>
            <Text style={styles.text}>
              {lodge.location} · {lodge.price}
            </Text>
            <Text style={styles.text}>Agent: {lodge.agent.name}</Text>
            <Text style={styles.text} numberOfLines={2}>
              {lodge.shortNote}
            </Text>
            <Pressable
              style={styles.more}
              onPress={props.onToggle}
              hitSlop={10}
            >
              <Text style={styles.moreText}>View description</Text>
              <HugeiconsIcon icon={ArrowUp01Icon} size={16} color="#FFF" />
            </Pressable>
          </View>
        </>
      )}

      {expanded && (
        <>
          <Animated.View
            entering={FadeIn.duration(250)}
            exiting={FadeOut.duration(250)}
            style={[StyleSheet.absoluteFill, styles.backdrop]}
          >
            <Pressable
              style={StyleSheet.absoluteFill}
              onPress={props.onToggle}
            />
          </Animated.View>

          <Animated.View
            entering={SlideInDown.duration(350).easing(
              Easing.out(Easing.cubic),
            )}
            exiting={SlideOutDown.duration(280).easing(Easing.in(Easing.cubic))}
            style={[styles.panel, { maxHeight: height * 0.65 }]}
          >
            {Platform.OS === "ios" ? (
              <BlurView
                intensity={60}
                tint="dark"
                style={StyleSheet.absoluteFill}
              />
            ) : (
              <View style={[StyleSheet.absoluteFill, styles.frost]} />
            )}

            <Pressable style={styles.panelHeader} onPress={props.onToggle}>
              <Text style={styles.title}>{lodge.name}</Text>
              <HugeiconsIcon icon={ArrowDown01Icon} size={22} color="#FFF" />
            </Pressable>

            <ScrollView
              style={styles.panelScroll}
              contentContainerStyle={{ paddingBottom: bottomOffset + 20 }}
              nestedScrollEnabled
            >
              <Text style={styles.text}>
                {lodge.location} · {lodge.price}
              </Text>
              <Text style={styles.text}>Agent: {lodge.agent.name}</Text>
              <Text style={styles.body}>{lodge.description}</Text>
              <Pressable style={styles.contact} onPress={contact}>
                <Text style={styles.contactText}>Contact agent</Text>
              </Pressable>
            </ScrollView>
          </Animated.View>
        </>
      )}
    </View>
  );
}

function LodgeImages({
  urls,
  width,
  height,
  bottomOffset,
}: {
  urls: string[];
  width: number;
  height: number;
  bottomOffset: number;
}) {
  const [page, setPage] = useState(0);

  return (
    <View style={StyleSheet.absoluteFill}>
      <FlatList
        data={urls}
        horizontal
        pagingEnabled
        nestedScrollEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={(url, i) => `${i}-${url}`}
        onMomentumScrollEnd={(e) =>
          setPage(Math.round(e.nativeEvent.contentOffset.x / width))
        }
        renderItem={({ item }) => (
          <Image source={item} style={{ width, height }} contentFit="cover" />
        )}
      />
      {urls.length > 1 && (
        <View style={[styles.dots, { bottom: bottomOffset }]}>
          {urls.map((url, i) => (
            <View
              key={`${i}-${url}`}
              style={[styles.dot, i === page && styles.dotActive]}
            />
          ))}
        </View>
      )}
    </View>
  );
}

function LodgeVideo({
  url,
  active,
  bottomOffset,
}: {
  url: string;
  active: boolean;
  bottomOffset: number;
}) {
  const [paused, setPaused] = useState(false);
  const [barWidth, setBarWidth] = useState(1);
  const player = useVideoPlayer(
    url,
    (p: { loop: boolean; timeUpdateEventInterval: number }) => {
      p.loop = true;
      p.timeUpdateEventInterval = 0.25;
    },
  );
  const time = useEvent(player, "timeUpdate");
  const current = time?.currentTime ?? 0;
  const progress = player.duration > 0 ? current / player.duration : 0;

  // Only the visible card plays
  useEffect(() => {
    if (active && !paused) player.play();
    else player.pause();
  }, [active, paused, player]);

  useEffect(() => {
    if (!active) setPaused(false);
  }, [active]);

  return (
    <View style={StyleSheet.absoluteFill}>
      <VideoView
        player={player}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        nativeControls={false}
        surfaceType="textureView"
      />
      <Pressable
        style={[StyleSheet.absoluteFill, styles.center]}
        onPress={() => setPaused((p) => !p)}
      >
        {paused && <HugeiconsIcon icon={PlayIcon} size={64} color="#FFF" />}
      </Pressable>
      {/* Tap the bar to seek */}
      <Pressable
        style={[styles.seek, { bottom: bottomOffset - 8 }]}
        onLayout={(e) => setBarWidth(e.nativeEvent.layout.width)}
        onPress={(e) => {
          if (player.duration > 0) {
            player.currentTime =
              (e.nativeEvent.locationX / barWidth) * player.duration;
          }
        }}
      >
        <View style={styles.track} pointerEvents="none">
          <View style={[styles.fill, { width: `${progress * 100}%` }]} />
        </View>
      </Pressable>
    </View>
  );
}

function Action({
  icon,
  label,
  color = "#FFF",
  filled,
  onPress,
}: {
  icon: typeof FavouriteIcon;
  label: string;
  color?: string;
  filled?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      style={styles.action}
      onPress={onPress}
      accessibilityLabel={label}
    >
      <View style={styles.circle}>
        <HugeiconsIcon
          icon={icon}
          size={25}
          color={color}
          fill={filled ? color : "none"}
        />
      </View>
      <Text style={styles.actionText}>{label}</Text>
    </Pressable>
  );
}

const shadow = {
  textShadowColor: "rgba(0,0,0,0.8)",
  textShadowRadius: 4,
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#000" },
  center: { alignItems: "center", justifyContent: "center" },
  actions: { position: "absolute", right: 10, alignItems: "center", gap: 14 },
  action: { alignItems: "center", gap: 3 },
  circle: {
    width: 40,
    height: 40,
    borderRadius: 23,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.3)",
  },
  actionText: {
    color: "#FFF",
    fontSize: 11,
    fontFamily: "SpaceGroteskMedium",
    ...shadow,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: "#FFF",
  },
  info: { position: "absolute", left: 14, right: 80, gap: 5 },
  title: {
    flexShrink: 1,
    color: "#FFF",
    fontSize: 18,
    fontFamily: "SpaceGroteskBold",
    ...shadow,
  },
  text: {
    color: "#FFF",
    fontSize: 13,
    lineHeight: 19,
    fontFamily: "SpaceGroteskRegular",
    ...shadow,
  },
  more: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 4 },
  moreText: {
    color: "#FFF",
    fontSize: 13,
    fontFamily: "SpaceGroteskBold",
    ...shadow,
  },
  panel: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 18,
    paddingTop: 16,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    overflow: "hidden",
  },
  backdrop: { backgroundColor: "rgba(0,0,0,0.25)" },
  frost: { backgroundColor: "rgba(20,20,24,0.72)" },
  panelHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
    marginBottom: 10,
  },
  panelScroll: { flexGrow: 0, flexShrink: 1 },
  body: {
    color: "#FFF",
    fontSize: 14,
    lineHeight: 22,
    marginTop: 14,
    fontFamily: "SpaceGroteskRegular",
  },
  contact: {
    marginTop: 18,
    padding: 14,
    borderRadius: 30,
    alignItems: "center",
    backgroundColor: "#FFF",
  },
  contactText: { color: "#111", fontFamily: "SpaceGroteskBold" },
  dots: {
    position: "absolute",
    alignSelf: "center",
    flexDirection: "row",
    gap: 5,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "rgba(255,255,255,0.4)",
  },
  dotActive: { backgroundColor: "#FFF" },
  seek: {
    position: "absolute",
    left: 14,
    right: 14,
    height: 20,
    justifyContent: "center",
  },
  track: { height: 3, backgroundColor: "rgba(255,255,255,0.3)" },
  fill: { height: 3, backgroundColor: "#FFF" },
});
