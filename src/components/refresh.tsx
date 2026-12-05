import { useHaptics } from "@/hooks/use-haptics";
import { Loading03Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react-native";
import { useEffect, type ReactNode } from "react";
import {
  StyleSheet,
  View,
  type ScrollViewProps,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  Easing,
  cancelAnimation,
  interpolate,
  runOnJS,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming,
} from "react-native-reanimated";

/** Drag distance (in px, after resistance) that arms the refresh. */
const TRIGGER = 64;
/** Where the content rests while fresh data is being fetched. */
const HOLD = 56;
/** Hard cap so the surface can never be dragged off the screen. */
const MAX_PULL = 132;
/** The surface follows the finger but with a soft, rubber-band resistance. */
const RESISTANCE = 0.55;

const SPRING = { damping: 24, stiffness: 260, mass: 0.8 } as const;

type Props = {
  refreshing: boolean;
  onRefresh: () => void;
  children: ReactNode;
  contentContainerStyle?: StyleProp<ViewStyle>;
  style?: StyleProp<ViewStyle>;
  showsVerticalScrollIndicator?: boolean;
  keyboardShouldPersistTaps?: ScrollViewProps["keyboardShouldPersistTaps"];
  keyboardDismissMode?: ScrollViewProps["keyboardDismissMode"];
  stickyHeaderIndices?: number[];
  scrollEnabled?: boolean;
};

/**
 * A ScrollView whose whole surface stretches and follows the finger when
 * dragged down from the top. There is no native RefreshControl and no spinner:
 * the screen itself is the interaction. On release it either springs back or
 * stays held until `refreshing` turns false, then settles into place with the
 * updated content already rendered underneath.
 */
export function PullToRefreshScrollView({
  refreshing,
  onRefresh,
  children,
  contentContainerStyle,
  style,
  showsVerticalScrollIndicator = false,
  keyboardShouldPersistTaps,
  keyboardDismissMode,
  stickyHeaderIndices,
  scrollEnabled = true,
}: Props) {
  const scrollY = useSharedValue(0);
  const pull = useSharedValue(0);
  const refreshingValue = useSharedValue(refreshing ? 1 : 0);
  const spin = useSharedValue(0);
  const startY = useSharedValue(0);
  const released = useSharedValue(false);
  const haptics = useHaptics();

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollY.value = event.contentOffset.y;
    },
  });

  // Manual activation keeps normal scrolling untouched: the gesture only takes
  // over when the list is already at the top and the finger is moving down.
  const panGesture = Gesture.Pan()
    .manualActivation(true)
    .onTouchesDown((event) => {
      released.value = false;
      startY.value = event.allTouches[0]?.y ?? 0;
    })
    .onTouchesMove((event, manager) => {
      if (refreshingValue.value > 0.5) {
        manager.fail();
        return;
      }

      const dy = (event.allTouches[0]?.y ?? 0) - startY.value;
      if (scrollY.value > 0.5) {
        manager.fail();
        return;
      }

      if (dy > 8) {
        manager.activate();
      } else if (dy < -8) {
        manager.fail();
      }
    })
    .onUpdate((event) => {
      const dy = event.translationY;
      pull.value = dy <= 0 ? 0 : Math.min(MAX_PULL, dy * RESISTANCE);
    })
    .onEnd(async () => {
      released.value = true;
      if (pull.value >= TRIGGER) {
        pull.value = withSpring(HOLD, SPRING);
        runOnJS(onRefresh)();
        runOnJS(haptics.light)();
      } else {
        pull.value = withSpring(0, SPRING);
      }
    })
    .onFinalize(() => {
      // A cancelled gesture (interrupted touch) must never leave the surface
      // stuck halfway down.
      if (!released.value) pull.value = withSpring(0, SPRING);
    });

  // Hold the surface down while work is in flight, then let it settle back.
  useEffect(() => {
    refreshingValue.value = withTiming(refreshing ? 1 : 0, { duration: 180 });
    pull.value = withSpring(refreshing ? HOLD : 0, SPRING);

    cancelAnimation(spin);
    if (refreshing) {
      // Continuous loop while the data is being fetched.
      spin.value = withRepeat(
        withTiming(360, { duration: 800, easing: Easing.linear }),
        -1,
        false,
      );
    } else {
      spin.value = withTiming(0, { duration: 200 });
    }
  }, [refreshing, pull, refreshingValue, spin]);

  const surfaceStyle = useAnimatedStyle(() => {
    const progress = Math.min(pull.value / MAX_PULL, 1);
    return {
      transform: [
        { translateY: pull.value },
        // Anchor is the top edge, so scaling reads as an elastic stretch.
        { scaleY: 1 + progress * 0.04 },
        { scaleX: 1 - progress * 0.014 },
      ],
    };
  });

  // The arrow turns as the surface is dragged and unwinds when it springs
  // back; during the fetch it keeps looping like a normal refresh control.
  const iconStyle = useAnimatedStyle(() => ({
    opacity: interpolate(pull.value, [4, 26], [0, 1], "clamp"),
    transform: [
      { scale: interpolate(pull.value, [0, TRIGGER], [0.7, 1], "clamp") },
      {
        rotate: `${Math.min(pull.value / TRIGGER, 1) * 180 + spin.value}deg`,
      },
    ],
  }));

  return (
    <GestureDetector gesture={panGesture}>
      <View style={[styles.container, style]}>
        <View pointerEvents="none" style={styles.indicator}>
          <Animated.View style={iconStyle}>
            <HugeiconsIcon
              icon={Loading03Icon}
              size={22}
              color="rgba(0, 0, 0, 0.55)"
            />
          </Animated.View>
        </View>

        <Animated.ScrollView
          onScroll={scrollHandler}
          scrollEventThrottle={16}
          bounces={false}
          alwaysBounceVertical={false}
          overScrollMode="never"
          showsVerticalScrollIndicator={showsVerticalScrollIndicator}
          keyboardShouldPersistTaps={keyboardShouldPersistTaps}
          keyboardDismissMode={keyboardDismissMode}
          stickyHeaderIndices={stickyHeaderIndices}
          scrollEnabled={scrollEnabled}
          contentContainerStyle={contentContainerStyle}
          style={[styles.scroll, surfaceStyle]}
        >
          {children}
        </Animated.ScrollView>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    overflow: "hidden",
  },

  scroll: {
    flex: 1,
    transformOrigin: "top",
  },

  indicator: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: HOLD,
    alignItems: "center",
    justifyContent: "center",
  },
});
