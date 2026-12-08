import { ScreenContainer } from "@/components/containers";
import {
  useLodge,
  useReportLodge,
  useSavedIds,
  useSaveToggle,
} from "@/hooks/use-lodges";
import { useAuth } from "@/lib/auth";
import { getErrorMessage } from "@/lib/errors";
import { digitsOnly, formatPrice, initials } from "@/lib/format";
import type { LodgeMedia } from "@/lib/types";
import {
  Alert02Icon,
  ArrowLeft01Icon,
  Bookmark02Icon,
  Building02Icon,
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
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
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
import { CountUp } from "use-count-up";

const C = {
  bg: "#FFFFFF",
  text: "#111111",
  sub: "#6B6B6B",
  line: "#EEEEEE",
  soft: "#F5F5F5",
  accent: "#111111",
};

const REPORT_REASONS = [
  { label: "Fake or scam", value: "scam" },
  { label: "Bad or wrong info", value: "bad_info" },
  { label: "Already unavailable", value: "unavailable" },
  { label: "Something else", value: "other" },
] as const;

export default function LodgeDetails() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const mediaHeight = Math.min(height * 0.68, width * 1.6);

  const { profile } = useAuth();
  const query = useLodge(id);
  const saved = useSavedIds();
  const toggleSave = useSaveToggle();
  const report = useReportLodge();

  const lodge = query.data;
  const isSaved = lodge ? (saved.data?.has(lodge.id) ?? false) : false;

  const contact = async () => {
    if (!lodge) return;

    const phone = digitsOnly(lodge.agent.phone ?? "");
    if (!phone) {
      Alert.alert(
        "No WhatsApp number",
        "This agent has not added a contact number yet.",
      );
      return;
    }

    const text = encodeURIComponent(
      `Hi, I'm interested in ${lodge.name} on Haven`,
    );

    try {
      await openURL(`https://wa.me/${phone}?text=${text}`);
    } catch {
      Alert.alert("Could not open WhatsApp");
    }
  };

  const chooseReportReason = () => {
    if (!lodge) return;

    Alert.alert("Report listing", "What is wrong with this listing?", [
      ...REPORT_REASONS.map((reason) => ({
        text: reason.label,
        onPress: () =>
          report.mutate(
            { lodgeId: lodge.id, reason: reason.value },
            {
              onSuccess: () =>
                Alert.alert(
                  "Thanks for the report",
                  "Our team will review this listing.",
                ),
              onError: (error) =>
                Alert.alert("Could not send report", getErrorMessage(error)),
            },
          ),
      })),
      { text: "Cancel", style: "cancel" as const },
    ]);
  };

  if (query.isLoading) {
    return (
      <View style={styles.center}>
        <Stack.Screen options={{ headerShown: false }} />
        <ActivityIndicator />
      </View>
    );
  }

  if (query.isError) {
    return (
      <View style={styles.center}>
        <Stack.Screen options={{ headerShown: false }} />
        <Pressable onPress={() => void query.refetch()}>
          <Text style={styles.muted}>Could not load. Tap to retry.</Text>
        </Pressable>
      </View>
    );
  }

  if (!lodge) {
    return (
      <View style={styles.center}>
        <Stack.Screen options={{ headerShown: false }} />
        <Text style={styles.emptyTitle}>Listing not found</Text>
        <Text style={styles.muted}>It may have been removed by the agent.</Text>
        <Pressable style={styles.backHome} onPress={() => router.back()}>
          <Text style={styles.backHomeText}>Go back</Text>
        </Pressable>
      </View>
    );
  }

  const isOwner = lodge.agentId === profile?.id;

  return (
    <ScreenContainer
      style={styles.screen}
      edges={["left", "right"]}
      scrollEnabled={true}
      keyboardAvoiding={false}
      refreshing={query.isRefetching}
      onRefresh={() => void query.refetch()}
    >
      <Stack.Screen options={{ headerShown: false }} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 110 + insets.bottom }}
      >
        <View style={{ width, height: mediaHeight, backgroundColor: "#000" }}>
          {lodge.media.length > 0 ? (
            <MediaCarousel
              media={lodge.media}
              width={width}
              height={mediaHeight}
            />
          ) : (
            <View style={styles.mediaPlaceholder}>
              <HugeiconsIcon icon={Building02Icon} size={44} color="#B0B0B0" />
            </View>
          )}

          <View
            style={[styles.topBar, { top: insets.top + 8 }]}
            pointerEvents="box-none"
          >
            <RoundButton onPress={() => router.back()} label="Go back">
              <HugeiconsIcon icon={ArrowLeft01Icon} size={20} color="#FFF" />
            </RoundButton>
            <RoundButton
              onPress={() =>
                toggleSave.mutate({
                  lodgeId: lodge.id,
                  saved: !isSaved,
                })
              }
              label={isSaved ? "Unsave" : "Save"}
            >
              <HugeiconsIcon
                icon={Bookmark02Icon}
                size={20}
                color={isSaved ? "#FFD60A" : "#FFF"}
                fill={isSaved ? "#FFD60A" : "none"}
              />
            </RoundButton>
          </View>
        </View>

        <View style={styles.body}>
          <View style={styles.priceRow}>
            <Text style={styles.price}>
              <CountUp
                isCounting
                start={0}
                end={lodge.priceAmount}
                duration={1.5}
                formatter={(value) => formatPrice(Math.round(value))}
              />
            </Text>
            <View style={styles.condition}>
              <Text style={styles.conditionText}>{lodge.condition}</Text>
            </View>
          </View>

          <Text style={styles.name}>{lodge.name}</Text>

          <View style={styles.locationRow}>
            <HugeiconsIcon icon={Location01Icon} size={16} color={C.sub} />
            <Text style={styles.location}>{lodge.location}</Text>
          </View>

          {lodge.shortNote ? (
            <Text style={styles.note}>{lodge.shortNote}</Text>
          ) : null}

          <View style={styles.divider} />

          <Text style={styles.sectionTitle}>About this place</Text>
          <Text style={styles.description}>
            {lodge.description || "The agent has not added a description yet."}
          </Text>

          <View style={styles.divider} />

          <Text style={styles.sectionTitle}>Listed by</Text>
          <Pressable
            style={({ pressed }) => [
              styles.agentCard,
              pressed && styles.pressed,
            ]}
            onPress={() =>
              router.push({
                pathname: "/agent/[id]",
                params: { id: lodge.agentId },
              })
            }
          >
            <View style={styles.avatar}>
              {lodge.agent.avatar ? (
                <Image source={lodge.agent.avatar} style={styles.avatarImage} />
              ) : (
                <Text style={styles.avatarText}>
                  {initials(lodge.agent.name)}
                </Text>
              )}
            </View>
            <View style={styles.agentText}>
              <Text style={styles.agentName}>{lodge.agent.name}</Text>
              <Text style={styles.agentSub}>Listing agent · View profile</Text>
            </View>
            <Pressable
              style={styles.chatBtn}
              onPress={contact}
              hitSlop={8}
              accessibilityLabel="Chat on WhatsApp"
            >
              <HugeiconsIcon icon={Message01Icon} size={20} color={C.text} />
            </Pressable>
          </Pressable>

          <Pressable style={styles.report} onPress={chooseReportReason}>
            <HugeiconsIcon icon={Alert02Icon} size={16} color={C.sub} />
            <Text style={styles.reportText}>Report this listing</Text>
          </Pressable>
        </View>
      </ScrollView>

      <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 12 }]}>
        <View style={styles.barText}>
          <Text style={styles.barLabel}>Price</Text>
          <Text style={styles.barPrice} numberOfLines={1}>
            <CountUp
              isCounting
              start={0}
              end={lodge.priceAmount}
              duration={1.5}
              formatter={(value) => formatPrice(Math.round(value))}
            />
          </Text>
        </View>
        {isOwner ? (
          <Pressable
            style={styles.cta}
            onPress={() => router.push("/properties" as never)}
          >
            <Text style={styles.ctaText}>Manage listing</Text>
          </Pressable>
        ) : (
          <Pressable style={styles.cta} onPress={contact}>
            <Text style={styles.ctaText}>Contact agent</Text>
          </Pressable>
        )}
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

function MediaCarousel({
  media,
  width,
  height,
}: {
  media: LodgeMedia[];
  width: number;
  height: number;
}) {
  const [page, setPage] = useState(0);
  const [focused, setFocused] = useState(true);
  const [scrubbing, setScrubbing] = useState(false);

  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => setFocused(false);
    }, []),
  );

  return (
    <View style={StyleSheet.absoluteFill}>
      <FlatList
        data={media}
        horizontal
        pagingEnabled
        scrollEnabled={!scrubbing}
        showsHorizontalScrollIndicator={false}
        keyExtractor={(item) => item.id}
        onMomentumScrollEnd={(event) =>
          setPage(Math.round(event.nativeEvent.contentOffset.x / width))
        }
        getItemLayout={(_, index) => ({
          length: width,
          offset: width * index,
          index,
        })}
        renderItem={({ item, index }) => (
          <View style={{ width, height }}>
            {item.kind === "video" ? (
              <DetailVideo
                url={item.url}
                active={focused && index === page}
                onScrubbingChange={setScrubbing}
              />
            ) : (
              <Image
                source={item.url}
                style={{ width, height }}
                contentFit="cover"
                transition={160}
              />
            )}
          </View>
        )}
      />

      {media.length > 1 && (
        <>
          <View style={styles.counter}>
            <Text style={styles.counterText}>
              {page + 1} / {media.length}
            </Text>
          </View>
          <View style={styles.dots} pointerEvents="none">
            {media.map((item, index) => (
              <View
                key={item.id}
                style={[styles.dot, index === page && styles.dotActive]}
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

function DetailVideo({
  url,
  active,
  onScrubbingChange,
}: {
  url: string;
  active: boolean;
  onScrubbingChange: (scrubbing: boolean) => void;
}) {
  const [paused, setPaused] = useState(false);
  const [scrubbing, setScrubbing] = useState(false);
  const [scrubRatio, setScrubRatio] = useState(0);
  const trackWidth = useRef(0);
  const startRatio = useRef(0);
  const scrubActive = useRef(false);

  const player = useVideoPlayer(url, (p) => {
    p.loop = true;
    p.timeUpdateEventInterval = 0.1;
  });

  const time = useEvent(player, "timeUpdate");
  const duration = player.duration || 0;
  const current = time?.currentTime ?? 0;
  const playRatio = duration > 0 ? clamp(current / duration) : 0;
  const ratio = scrubbing ? scrubRatio : playRatio;
  const shownTime = scrubbing ? scrubRatio * duration : current;

  useEffect(() => {
    if (active && !paused && !scrubbing) player.play();
    else player.pause();
  }, [active, paused, scrubbing, player]);

  const pan = useMemo(() => {
    const finish = (r: number | null) => {
      if (r !== null && player.duration > 0) {
        player.seekBy(r * player.duration - player.currentTime);
        setScrubRatio(r);
      }
      scrubActive.current = false;
      setScrubbing(false);
      onScrubbingChange(false);
    };

    // eslint-disable-next-line react-hooks/refs -- refs are only read in touch handlers
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => {
        if (trackWidth.current <= 0 || !(player.duration > 0)) {
          scrubActive.current = false;
          return;
        }
        scrubActive.current = true;
        startRatio.current = clamp(
          e.nativeEvent.locationX / trackWidth.current,
        );
        setScrubRatio(startRatio.current);
        setScrubbing(true);
        onScrubbingChange(true);
      },
      onPanResponderMove: (_, g) => {
        if (!scrubActive.current) return;
        setScrubRatio(clamp(startRatio.current + g.dx / trackWidth.current));
      },
      onPanResponderRelease: (_, g) => {
        if (!scrubActive.current) return;
        finish(clamp(startRatio.current + g.dx / trackWidth.current));
      },
      onPanResponderTerminate: () => {
        if (scrubActive.current) finish(null);
      },
    });
  }, [player, onScrubbingChange]);

  return (
    <View style={StyleSheet.absoluteFill}>
      <VideoView
        player={player}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        nativeControls={false}
        allowsPictureInPicture={false}
      />

      <Pressable
        style={[StyleSheet.absoluteFill, styles.center]}
        onPress={() => setPaused((p) => !p)}
        accessibilityLabel={paused ? "Play video" : "Pause video"}
      >
        {paused && (
          <View style={styles.playBadge}>
            <HugeiconsIcon icon={PlayIcon} size={34} color="#FFF" />
          </View>
        )}
      </Pressable>

      <View style={styles.scrubWrap} pointerEvents="box-none">
        <Text style={styles.timeText}>{fmt(shownTime)}</Text>
        <View
          style={styles.scrubHit}
          onLayout={(e) => {
            trackWidth.current = e.nativeEvent.layout.width;
          }}
          accessibilityRole="adjustable"
          accessibilityLabel="Video position"
          {...pan.panHandlers}
        >
          <View
            style={[styles.track, scrubbing && styles.trackActive]}
            pointerEvents="none"
          >
            <View style={[styles.fill, { width: `${ratio * 100}%` }]} />
          </View>
          <View
            pointerEvents="none"
            style={[
              styles.thumb,
              scrubbing && styles.thumbActive,
              { left: `${ratio * 100}%` },
            ]}
          />
        </View>
        <Text style={styles.timeText}>{fmt(duration)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingHorizontal: 32,
  },
  muted: {
    fontSize: 14,
    color: "#777",
    textAlign: "center",
    fontFamily: "SpaceGroteskRegular",
  },
  emptyTitle: {
    fontSize: 18,
    color: "#111",
    fontFamily: "SpaceGroteskBold",
  },
  backHome: {
    marginTop: 8,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 24,
    backgroundColor: "#111",
  },
  backHomeText: {
    color: "#FFF",
    fontFamily: "SpaceGroteskBold",
    fontSize: 14,
  },
  mediaPlaceholder: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F0F0F0",
  },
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
    bottom: 28,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  scrubHit: { flex: 1, height: 36, justifyContent: "center" },
  timeText: {
    color: "#FFF",
    fontSize: 11,
    fontFamily: "SpaceGroteskMedium",
    textShadowColor: "rgba(0,0,0,0.8)",
    textShadowRadius: 4,
  },
  track: {
    height: 4,
    borderRadius: 2,
    overflow: "hidden",
    backgroundColor: "rgba(255,255,255,0.35)",
  },
  trackActive: { height: 6, borderRadius: 3 },
  fill: { height: "100%", backgroundColor: "#FFF" },
  thumb: {
    position: "absolute",
    width: 12,
    height: 12,
    borderRadius: 6,
    marginLeft: -6,
    backgroundColor: "#FFF",
  },
  thumbActive: {
    width: 18,
    height: 18,
    borderRadius: 9,
    marginLeft: -9,
  },
  counter: {
    position: "absolute",
    right: 14,
    bottom: 72,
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
    bottom: 72,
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
  body: {
    marginTop: -22,
    paddingHorizontal: 20,
    paddingTop: 24,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    backgroundColor: C.bg,
  },
  priceRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  price: { fontSize: 26, color: C.text, fontFamily: "SpaceGroteskBold" },
  condition: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: C.soft,
  },
  conditionText: {
    fontSize: 11,
    color: C.sub,
    fontFamily: "SpaceGroteskMedium",
  },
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
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    backgroundColor: "#EAF4FA",
  },
  avatarImage: { width: "100%", height: "100%" },
  avatarText: {
    fontFamily: "SpaceGroteskBold",
    fontSize: 17,
    color: "#0077BE",
  },
  agentText: { flex: 1 },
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
  reportText: {
    fontSize: 13,
    color: C.sub,
    fontFamily: "SpaceGroteskMedium",
  },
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
  barText: { flex: 1 },
  barLabel: {
    fontSize: 12,
    color: C.sub,
    fontFamily: "SpaceGroteskRegular",
  },
  barPrice: { fontSize: 18, color: C.text, fontFamily: "SpaceGroteskBold" },
  cta: {
    paddingHorizontal: 28,
    paddingVertical: 15,
    borderRadius: 30,
    backgroundColor: C.accent,
  },
  ctaText: { color: "#FFF", fontSize: 15, fontFamily: "SpaceGroteskBold" },
  pressed: { opacity: 0.75 },
});
