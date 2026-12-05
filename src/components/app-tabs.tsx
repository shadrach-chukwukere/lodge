import {
  HeartIcon,
  Home01Icon,
  Search01Icon,
  UserCircle02Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react-native";
import { Tabs, router } from "expo-router";
import { useEffect } from "react";
import { Pressable, StyleSheet, View, useWindowDimensions } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const PADDING = 5;

const TABS = [
  { name: "index", href: "/", label: "Home", icon: Home01Icon },
  { name: "search", href: "/search", label: "Search", icon: Search01Icon },
  { name: "saved", href: "/search/results", label: "Saved", icon: HeartIcon },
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

  const compact = width < 350;
  const barWidth = Math.min(width - insets.left - insets.right - 32, 320);

  const barHeight = compact ? 50 : 54;
  const itemWidth = (barWidth - PADDING * 2) / TABS.length;
  const itemHeight = barHeight - PADDING * 2;

  const routeName = state.routes[state.index]?.name;
  const activeIndex = TABS.findIndex((tab) => tab.name === routeName);

  const translateX = useSharedValue(Math.max(activeIndex, 0) * itemWidth);

  useEffect(() => {
    translateX.value = withSpring(Math.max(activeIndex, 0) * itemWidth, {
      damping: 18,
      stiffness: 180,
    });
  }, [activeIndex, itemWidth]);

  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.wrapper,
        {
          bottom: Math.max(insets.bottom, 10) + 8,
          paddingLeft: insets.left,
          paddingRight: insets.right,
        },
      ]}
    >
      <View
        style={[
          styles.bar,
          {
            width: barWidth,
            height: barHeight,
          },
        ]}
      >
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
                if (focused) return;
                router.navigate(tab.href as any);
              }}
              accessibilityRole="tab"
              accessibilityLabel={tab.label}
              accessibilityState={{ selected: focused }}
              hitSlop={4}
              style={({ pressed }) => [
                styles.item,
                {
                  width: itemWidth,
                  height: itemHeight,
                },
                pressed && styles.pressed,
              ]}
            >
              <HugeiconsIcon
                icon={tab.icon}
                size={compact ? 20 : 22}
                color={focused ? "#FFFFFF" : "#777777"}
                strokeWidth={1.8}
              />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function AppTabs() {
  return (
    <Tabs
      tabBar={(props) => <FloatingTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        animation: "fade",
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
  bar: {
    flexDirection: "row",
    alignItems: "center",
    padding: PADDING,
    backgroundColor: "#FFFFFF",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "#E5E5E5",
    borderRadius: 32,
  },
  indicator: {
    position: "absolute",
    top: PADDING,
    left: PADDING,
    backgroundColor: "#000000",
  },
  item: {
    alignItems: "center",
    justifyContent: "center",
  },
  pressed: {
    opacity: 0.65,
  },
});
