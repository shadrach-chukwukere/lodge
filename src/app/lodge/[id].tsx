// Save as app/lodge/[id].tsx
import { ScreenContainer } from "@/components/containers";
import {
  Alert02Icon,
  ArrowLeft01Icon,
  Bookmark02Icon,
  Location01Icon,
  Message01Icon,
  PlayIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react-native";
import { useEvent } from "expo";
import { Image } from "expo-image";
import { openURL } from "expo-linking";
import {
  router,
  Stack,
  useFocusEffect,
  useLocalSearchParams,
} from "expo-router";
import { useVideoPlayer, VideoView } from "expo-video";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Alert,
  FlatList,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type Lodge = {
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

// DEMO DATA: every id shows this for now. Later, replace with a fetch by `id`.
const DEMO_LODGE: Lodge = {
  id: "2",
  name: "Green Court",
  location: "Akoka, Lagos",
  price: "₦500,000/year",
  shortNote: "Spacious mini flat with steady water.",
  description:
    "One bedroom and parlour, wardrobe, parking space and security at night.",
  media: {
    type: "video",
    url: "https://www.pexels.com/download/video/40467236/",
  },
  agent: {
    name: "Tunde",
    avatar: "https://i.pravatar.cc/101",
    whatsapp: "2348012345678",
  },
  likes: 57,
};

const C = {
  bg: "#FFFFFF",
  text: "#111111",
  sub: "#6B6B6B",
  line: "#EEEEEE",
  soft: "#F5F5F5",
  accent: "#111111",
};

export default function LodgeDetails() {
  // The id is still passed in and ready for real data later
  const { id } = useLocalSearchParams<{ id: string }>();
  const lodge: Lodge = { ...DEMO_LODGE, id: id ?? DEMO_LODGE.id };

  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  // Taller media so photos and videos are seen bigger
  const mediaHeight = Math.min(height * 0.68, width * 1.6);
  const [saved, setSaved] = useState(false);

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
    <ScreenContainer style={styles.screen}>
      <Stack.Screen options={{ headerShown: false }} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 110 + insets.bottom }}
      >
        {/* Media */}
        <View style={{ width, height: mediaHeight, backgroundColor: "#000" }}>
          {lodge.media.type === "video" ? (
            <DetailVideo url={lodge.media.url} />
          ) : (
            <Carousel
              urls={lodge.media.urls}
              width={width}
              height={mediaHeight}
            />
          )}

          <View
            style={[styles.topBar, { top: insets.top + 8 }]}
            pointerEvents="box-none"
          >
            <RoundButton onPress={() => router.back()} label="Go back">
              <HugeiconsIcon icon={ArrowLeft01Icon} size={20} color="#FFF" />
            </RoundButton>
            <RoundButton
              onPress={() => setSaved((s) => !s)}
              label={saved ? "Unsave" : "Save"}
            >
              <HugeiconsIcon
                icon={Bookmark02Icon}
                size={20}
                color={saved ? "#FFD60A" : "#FFF"}
                fill={saved ? "#FFD60A" : "none"}
              />
            </RoundButton>
          </View>
        </View>

        {/* Body */}
        <View style={styles.body}>
          <Text style={styles.price}>{lodge.price}</Text>
          <Text style={styles.name}>{lodge.name}</Text>

          <View style={styles.locationRow}>
            <HugeiconsIcon icon={Location01Icon} size={16} color={C.sub} />
            <Text style={styles.location}>{lodge.location}</Text>
          </View>

          <Text style={styles.note}>{lodge.shortNote}</Text>

          <View style={styles.divider} />

          <Text style={styles.sectionTitle}>About this place</Text>
          <Text style={styles.description}>{lodge.description}</Text>

          <View style={styles.divider} />

          <Text style={styles.sectionTitle}>Listed by</Text>
          <Pressable
            style={styles.agentCard}
            onPress={() =>
              router.push({
                pathname: "/agent/[id]",
                params: { id: String(lodge.agent.whatsapp) },
              })
            }
          >
            <Image source={lodge.agent.avatar} style={styles.avatar} />
            <View style={{ flex: 1 }}>
              <Text style={styles.agentName}>{lodge.agent.name}</Text>
              <Text style={styles.agentSub}>Listing agent · View profile</Text>
            </View>
            <Pressable style={styles.chatBtn} onPress={contact} hitSlop={8}>
              <HugeiconsIcon icon={Message01Icon} size={20} color={C.text} />
            </Pressable>
          </Pressable>

          <Pressable style={styles.report} onPress={report}>
            <HugeiconsIcon icon={Alert02Icon} size={16} color={C.sub} />
            <Text style={styles.reportText}>Report this listing</Text>
          </Pressable>
        </View>
      </ScrollView>

      {/* Sticky bottom bar */}
      <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 12 }]}>
        <View style={{ flex: 1 }}>
          <Text style={styles.barLabel}>Price</Text>
          <Text style={styles.barPrice} numberOfLines={1}>
            {lodge.price}
          </Text>
        </View>
        <Pressable style={styles.cta} onPress={contact}>
          <Text style={styles.ctaText}>Contact agent</Text>
        </Pressable>
      </View>
    </ScreenContainer>
  );
}

function RoundButton({
  children,
  onPress,
  label,
}: {
  children: React.ReactNode;
  onPress: () => void;
  label: string;
}) {
  return (
    <Pressable
      style={styles.round}
      onPress={onPress}
      accessibilityLabel={label}
      hitSlop={6}
    >
      {children}
    </Pressable>
  );
}

function Carousel({
  urls,
  width,
  height,
}: {
  urls: string[];
  width: number;
  height: number;
}) {
  const [page, setPage] = useState(0);
  const listRef = useRef<FlatList<string>>(null);

  return (
    <View style={StyleSheet.absoluteFill}>
      <FlatList
        ref={listRef}
        data={urls}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={(url, i) => `${i}-${url}`}
        onMomentumScrollEnd={(e) =>
          setPage(Math.round(e.nativeEvent.contentOffset.x / width))
        }
        getItemLayout={(_, index) => ({
          length: width,
          offset: width * index,
          index,
        })}
        renderItem={({ item }) => (
          <Image source={item} style={{ width, height }} contentFit="cover" />
        )}
      />

      {urls.length > 1 && (
        <>
          <View style={styles.counter}>
            <Text style={styles.counterText}>
              {page + 1} / {urls.length}
            </Text>
          </View>
          <View style={styles.dots}>
            {urls.map((url, i) => (
              <View
                key={`${i}-${url}`}
                style={[styles.dot, i === page && styles.dotActive]}
              />
            ))}
          </View>
        </>
      )}
    </View>
  );
}

const clamp = (n: number) => Math.min(1, Math.max(0, n));

const fmt = (s: number) => {
  const t = Math.max(0, Math.floor(s));
  const m = Math.floor(t / 60);
  const sec = t % 60;
  return `${m}:${sec < 10 ? "0" : ""}${sec}`;
};

function DetailVideo({ url }: { url: string }) {
  const [paused, setPaused] = useState(false);
  const [focused, setFocused] = useState(true);
  const [dragRatio, setDragRatio] = useState<number | null>(null);
  const [barWidth, setBarWidth] = useState(1);

  const player = useVideoPlayer(url, (p) => {
    p.loop = true;
    p.timeUpdateEventInterval = 0.1;
    p.play();
  });

  const time = useEvent(player, "timeUpdate");
  const duration = player.duration || 0;
  const current = time?.currentTime ?? 0;
  const ratio = dragRatio ?? (duration > 0 ? clamp(current / duration) : 0);

  // Pause when the user leaves this screen
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => setFocused(false);
    }, []),
  );

  useEffect(() => {
    if (focused && !paused) player.play();
    else player.pause();
  }, [focused, paused, player]);

  // Latest values for the gesture handler
  const barRef = useRef(1);
  const durRef = useRef(0);
  barRef.current = barWidth;
  durRef.current = duration;
  const startRatio = useRef(0);

  const scrubTo = (r: number) => {
    setDragRatio(r);
    if (durRef.current > 0) player.currentTime = r * durRef.current;
  };

  // Drag anywhere on the bar to scrub forward or back
  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => {
        startRatio.current = clamp(e.nativeEvent.locationX / barRef.current);
        scrubTo(startRatio.current);
      },
      onPanResponderMove: (_, g) =>
        scrubTo(clamp(startRatio.current + g.dx / barRef.current)),
      onPanResponderRelease: () => setDragRatio(null),
      onPanResponderTerminate: () => setDragRatio(null),
    }),
  ).current;

  return (
    <View style={StyleSheet.absoluteFill}>
      <VideoView
        player={player}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        nativeControls={false}
        allowsPictureInPicture={false}
      />

      {/* Tap once to pause, tap again to play */}
      <Pressable
        style={[StyleSheet.absoluteFill, styles.center]}
        onPress={() => setPaused((p) => !p)}
      >
        {paused && (
          <View style={styles.playBadge}>
            <HugeiconsIcon icon={PlayIcon} size={34} color="#FFF" />
          </View>
        )}
      </Pressable>

      {/* Scrubber */}
      <View style={styles.scrubWrap} pointerEvents="box-none">
        <View style={styles.timeRow} pointerEvents="none">
          <Text style={styles.timeText}>{fmt(ratio * duration)}</Text>
          <Text style={styles.timeText}>{fmt(duration)}</Text>
        </View>
        <View
          style={styles.scrub}
          onLayout={(e) => setBarWidth(e.nativeEvent.layout.width)}
          {...pan.panHandlers}
        >
          <View style={styles.track} pointerEvents="none">
            <View style={[styles.fill, { width: `${ratio * 100}%` }]} />
          </View>
          <View
            pointerEvents="none"
            style={[
              styles.thumb,
              dragRatio !== null && styles.thumbActive,
              { left: ratio * barWidth - (dragRatio !== null ? 9 : 6) },
            ]}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  center: { alignItems: "center", justifyContent: "center" },
  topBar: {
    position: "absolute",
    left: 14,
    right: 14,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  round: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.4)",
  },
  playBadge: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.4)",
  },
  scrubWrap: {
    position: "absolute",
    left: 16,
    right: 16,
    bottom: 34,
  },
  timeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 2,
  },
  timeText: {
    color: "#FFF",
    fontSize: 11,
    fontFamily: "SpaceGroteskMedium",
    textShadowColor: "rgba(0,0,0,0.8)",
    textShadowRadius: 4,
  },
  scrub: { height: 32, justifyContent: "center" },
  track: {
    height: 4,
    borderRadius: 2,
    overflow: "hidden",
    backgroundColor: "rgba(255,255,255,0.35)",
  },
  fill: { height: 4, backgroundColor: "#FFF" },
  thumb: {
    position: "absolute",
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: "#FFF",
  },
  thumbActive: { width: 18, height: 18, borderRadius: 9 },
  counter: {
    position: "absolute",
    right: 14,
    bottom: 34,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: "rgba(0,0,0,0.5)",
  },
  counterText: {
    color: "#FFF",
    fontSize: 12,
    fontFamily: "SpaceGroteskMedium",
  },
  dots: {
    position: "absolute",
    bottom: 40,
    alignSelf: "center",
    flexDirection: "row",
    gap: 5,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "rgba(255,255,255,0.45)",
  },
  dotActive: { width: 18, backgroundColor: "#FFF" },

  // Body sheet overlaps the media slightly for a polished look
  body: {
    marginTop: -22,
    paddingHorizontal: 20,
    paddingTop: 24,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    backgroundColor: C.bg,
  },
  price: { fontSize: 26, color: C.text, fontFamily: "SpaceGroteskBold" },
  name: {
    marginTop: 4,
    fontSize: 18,
    color: C.text,
    fontFamily: "SpaceGroteskMedium",
  },
  locationRow: {
    marginTop: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  location: { fontSize: 14, color: C.sub, fontFamily: "SpaceGroteskRegular" },
  note: {
    marginTop: 14,
    fontSize: 15,
    lineHeight: 22,
    color: C.text,
    fontFamily: "SpaceGroteskRegular",
  },
  divider: { height: 1, backgroundColor: C.line, marginVertical: 20 },
  sectionTitle: {
    marginBottom: 10,
    fontSize: 16,
    color: C.text,
    fontFamily: "SpaceGroteskBold",
  },
  description: {
    fontSize: 15,
    lineHeight: 24,
    color: "#333",
    fontFamily: "SpaceGroteskRegular",
  },
  agentCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
    borderRadius: 16,
    backgroundColor: C.soft,
  },
  avatar: { width: 48, height: 48, borderRadius: 24 },
  agentName: { fontSize: 16, color: C.text, fontFamily: "SpaceGroteskBold" },
  agentSub: {
    marginTop: 2,
    fontSize: 12,
    color: C.sub,
    fontFamily: "SpaceGroteskRegular",
  },
  chatBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFF",
  },
  report: {
    marginTop: 22,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    padding: 8,
  },
  reportText: { fontSize: 13, color: C.sub, fontFamily: "SpaceGroteskMedium" },
  bottomBar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    paddingHorizontal: 20,
    paddingTop: 12,
    backgroundColor: C.bg,
    borderTopWidth: 1,
    borderTopColor: C.line,
  },
  barLabel: { fontSize: 12, color: C.sub, fontFamily: "SpaceGroteskRegular" },
  barPrice: { fontSize: 18, color: C.text, fontFamily: "SpaceGroteskBold" },
  cta: {
    paddingHorizontal: 28,
    paddingVertical: 15,
    borderRadius: 30,
    backgroundColor: C.accent,
  },
  ctaText: { color: "#FFF", fontSize: 15, fontFamily: "SpaceGroteskBold" },
});
