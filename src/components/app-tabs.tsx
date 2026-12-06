import {
  HeartIcon,
  Home01Icon,
  Search01Icon,
  UserCircle02Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react-native";
import { BlurView } from "expo-blur";
import { Tabs, router } from "expo-router";
import { useEffect } from "react";
import {
  Platform,
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
} from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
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

  useEffect(() => {
    translateX.value = withTiming(safeIndex * itemWidth, {
      duration: 280,
      easing: Easing.out(Easing.cubic),
    });
  }, [safeIndex, itemWidth, translateX]);

  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  return (
    <View
      pointerEvents="box-none"
      style={[styles.wrapper, { bottom: Math.max(insets.bottom, 10) + 8 }]}
    >
      <View style={[styles.shadow, { width: barWidth }]}>
        <View style={styles.bar}>
          {Platform.OS === "ios" && (
            <BlurView
              intensity={50}
              tint="light"
              style={StyleSheet.absoluteFill}
            />
          )}

          {activeIndex >= 0 && (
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
          )}

          {TABS.map((tab, index) => {
            const focused = index === activeIndex;

            return (
              <Pressable
                key={tab.name}
                onPress={() => {
                  if (!focused) router.navigate(tab.href as any);
                }}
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
    </View>
  );
}

export default function AppTabs() {
  return (
    <Tabs
      tabBar={(props) => <FloatingTabBar {...props} />}
      screenOptions={{ headerShown: false, animation: "fade" }}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="search" />
      <Tabs.Screen name="saved" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  wrapper: { position: "absolute", left: 0, right: 0, alignItems: "center" },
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
    backgroundColor: "rgba(15,15,18,0.9)",
  },
  item: { alignItems: "center", justifyContent: "center" },
  pressed: { opacity: 0.6 },
});
