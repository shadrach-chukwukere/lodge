import type { ReactNode } from "react";
import { useRef } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  StatusBarStyle,
  StyleSheet,
  useWindowDimensions,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
  type Edge,
} from "react-native-safe-area-context";
import { PullToRefreshScrollView } from "./refresh";

type Props = {
  children: ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
  backgroundColor?: string;
  statusBarStyle?: StatusBarStyle;
  edges?: Edge[];
  contentContainerStyle?: StyleProp<ViewStyle>;
  style?: StyleProp<ViewStyle>;
  keyboardAvoiding?: boolean;
  keyboardVerticalOffset?: number;
  keyboardShouldPersistTaps?: "always" | "never" | "handled";
  keyboardDismissMode?: "none" | "on-drag" | "interactive";
  scrollEnabled?: boolean;
  showsVerticalScrollIndicator?: boolean;
  // Refresh only works if the finger starts in this top part of the screen
  // (0.5 = top half). Set to 1 to allow from anywhere.
  refreshZone?: number;
};

export function ScreenContainer({
  children,
  refreshing = false,
  onRefresh,
  backgroundColor = "#FFFFFF",
  statusBarStyle = "dark-content",
  edges = ["top", "left", "right"],
  contentContainerStyle,
  style,
  keyboardAvoiding = true,
  keyboardVerticalOffset = 0,
  keyboardShouldPersistTaps = "handled",
  keyboardDismissMode = Platform.OS === "ios" ? "interactive" : "on-drag",
  scrollEnabled = true,
  showsVerticalScrollIndicator = false,
  refreshZone = 0.5,
}: Props) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();

  // The top inset is NOT applied by SafeAreaView anymore. It is applied as
  // padding inside the scroll content, so content starts below the status
  // bar but scrolls up through it.
  const padTop = edges.includes("top");
  const safeEdges = edges.filter((e) => e !== "top");
  const topPadding = { paddingTop: padTop ? insets.top : 0 };

  // Remember where the last touch started (observing only, never blocks touches)
  const startY = useRef(0);
  const guardedRefresh = () => {
    if (startY.current > height * refreshZone) return;
    onRefresh?.();
  };

  return (
    <View
      style={[styles.root, { backgroundColor }]}
      onTouchStartCapture={(e) => {
        startY.current = e.nativeEvent.pageY;
      }}
    >
      <StatusBar animated barStyle={statusBarStyle} />

      <SafeAreaView edges={safeEdges} style={styles.root}>
        <KeyboardAvoidingView
          style={styles.root}
          behavior={
            keyboardAvoiding && Platform.OS === "ios" ? "padding" : undefined
          }
          keyboardVerticalOffset={keyboardVerticalOffset}
        >
          {scrollEnabled ? (
            <PullToRefreshScrollView
              refreshing={refreshing}
              onRefresh={guardedRefresh}
              style={style}
              contentContainerStyle={[topPadding, contentContainerStyle]}
              keyboardShouldPersistTaps={keyboardShouldPersistTaps}
              keyboardDismissMode={keyboardDismissMode}
              scrollEnabled={scrollEnabled}
              showsVerticalScrollIndicator={showsVerticalScrollIndicator}
            >
              {children}
            </PullToRefreshScrollView>
          ) : (
            <View
              style={[styles.root, topPadding, style, contentContainerStyle]}
            >
              {children}
            </View>
          )}
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
