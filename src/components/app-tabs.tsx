import { accentColour } from "@/constants/color";
import {
  HeartIcon,
  Home01Icon,
  Search01Icon,
  UserCircle02Icon,
} from "@/lib/icons";
import { HugeiconsIcon } from "@hugeicons/react-native";
import { BlurView } from "expo-blur";
import { Tabs, router } from "expo-router";
import { useCallback, useEffect } from "react";
import {
  Easing as NativeEasing,
  Platform,
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
} from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const PADDING = 5;
const BORDER = 1;
const BAR_HEIGHT = 60;

const TABS = [
  { name: "index", href: "/", label: "Home", icon: Home01Icon },
  { name: "search", href: "/search", label: "Search", icon: Search01Icon },
  { name: "saved", href: "/saved", label: "Saved", icon: HeartIcon },
  {
    name: "profile",
    href: "/profile",
    label: "Profile",
    icon: UserCircle02Icon,
  },
] as const;

function FloatingTabBar({ state }: any) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();

  const barWidth = Math.min(width - insets.left - insets.right - 40, 320);
  const itemWidth = (barWidth - (PADDING + BORDER) * 2) / TABS.length;
  const itemHeight = BAR_HEIGHT - (PADDING + BORDER) * 2;

  const routeName = state.routes[state.index]?.name ?? "";

  const activeIndex = TABS.findIndex(
    (tab) => routeName === tab.name || routeName === `${tab.name}/index`,
  );

  const safeIndex = Math.max(activeIndex, 0);

  const translateX = useSharedValue(safeIndex * itemWidth);
  const dragStartX = useSharedValue(0);
  const isDragging = useSharedValue(false);

  const selectTab = useCallback((index: number) => {
    const tab = TABS[index];

    if (tab) router.navigate(tab.href as any);
  }, []);

  useEffect(() => {
    if (!isDragging.get()) {
      translateX.set(
        withTiming(safeIndex * itemWidth, {
          duration: 180,
          easing: Easing.out(Easing.cubic),
        }),
      );
    }
  }, [safeIndex, itemWidth, translateX, isDragging]);

  const panGesture = Gesture.Pan()
    .activeOffsetX([-8, 8])
    .failOffsetY([-12, 12])
    .onStart(() => {
      isDragging.set(true);
      dragStartX.set(translateX.get());
    })
    .onUpdate((event) => {
      const maxX = (TABS.length - 1) * itemWidth;

      translateX.set(
        Math.max(0, Math.min(maxX, dragStartX.get() + event.translationX)),
      );
    })
    .onEnd(() => {
      const index = Math.max(
        0,
        Math.min(TABS.length - 1, Math.round(translateX.get() / itemWidth)),
      );

      translateX.set(
        withSpring(index * itemWidth, {
          damping: 22,
          stiffness: 240,
          mass: 0.8,
        }),
      );

      isDragging.set(false);
      runOnJS(selectTab)(index);
    })
    .onFinalize(() => {
      isDragging.set(false);
    });

  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.get() }],
  }));

  return (
    <View
      pointerEvents="box-none"
      style={[styles.wrapper, { bottom: Math.max(insets.bottom, 10) + 8 }]}
    >
      <GestureDetector gesture={panGesture}>
        <View style={[styles.shadow, { width: barWidth }]}>
          <View style={styles.bar}>
            {Platform.OS === "ios" && (
              <BlurView
                intensity={50}
                tint="light"
                style={StyleSheet.absoluteFill}
              />
            )}

            <Animated.View
              pointerEvents="none"
              style={[
                styles.indicator,
                {
                  width: itemWidth,
                  height: itemHeight,
                  borderRadius: itemHeight / 2,
                },
                indicatorStyle,
              ]}
            />

            {TABS.map((tab, index) => {
              const focused = index === activeIndex;

              return (
                <Pressable
                  key={tab.name}
                  onPress={() => selectTab(index)}
                  accessibilityRole="tab"
                  accessibilityLabel={tab.label}
                  accessibilityState={{ selected: focused }}
                  style={({ pressed }) => [
                    styles.item,
                    { width: itemWidth, height: itemHeight },
                    pressed && styles.pressed,
                  ]}
                >
                  <HugeiconsIcon
                    icon={tab.icon}
                    size={22}
                    color={focused ? "#FFFFFF" : "#333333"}
                    strokeWidth={focused ? 2.2 : 1.8}
                  />
                </Pressable>
              );
            })}
          </View>
        </View>
      </GestureDetector>
    </View>
  );
}

export default function AppTabs() {
  const { width } = useWindowDimensions();

  return (
    <Tabs
      tabBar={(props) => <FloatingTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        animation: "shift",
        transitionSpec: {
          animation: "timing",
          config: {
            duration: 100,
            easing: NativeEasing.inOut(NativeEasing.cubic),
          },
        },
        sceneStyleInterpolator: ({ current }) => ({
          sceneStyle: {
            transform: [
              {
                translateX: current.progress.interpolate({
                  inputRange: [-1, 0, 1],
                  outputRange: [-width, 0, width],
                }),
              },
            ],
          },
        }),
      }}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="search" />
      <Tabs.Screen name="saved" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: "absolute",
    left: 0,
    right: 0,
    alignItems: "center",
  },
  shadow: {
    borderRadius: BAR_HEIGHT / 2,
    boxShadow: "0px 8px 24px rgba(0,0,0,0.18)",
  },
  bar: {
    flexDirection: "row",
    alignItems: "center",
    height: BAR_HEIGHT,
    padding: PADDING,
    overflow: "hidden",
    borderRadius: BAR_HEIGHT / 2,
    borderWidth: BORDER,
    borderColor: "rgba(255,255,255,0.9)",
    backgroundColor:
      Platform.OS === "ios"
        ? "rgba(255,255,255,0.35)"
        : "rgba(245,245,248,0.86)",
  },
  indicator: {
    position: "absolute",
    top: PADDING,
    left: PADDING,
    backgroundColor: accentColour,
  },
  item: {
    alignItems: "center",
    justifyContent: "center",
  },
  pressed: {
    opacity: 0.6,
  },
});
