import { StatusBar, type StatusBarStyle } from "expo-status-bar";
import type { ReactNode } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { SafeAreaView, type Edge } from "react-native-safe-area-context";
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
};

export function ScreenContainer({
  children,
  refreshing = false,
  onRefresh,
  backgroundColor = "#FFFFFF",
  statusBarStyle = "light",
  edges = ["top", "left", "right"],
  contentContainerStyle,
  style,
  keyboardAvoiding = true,
  keyboardVerticalOffset = 0,
  keyboardShouldPersistTaps = "handled",
  keyboardDismissMode = Platform.OS === "ios" ? "interactive" : "on-drag",
  scrollEnabled = true,
  showsVerticalScrollIndicator = false,
}: Props) {
  return (
    <SafeAreaView edges={edges} style={[styles.safeArea, { backgroundColor }]}>
      <StatusBar style={statusBarStyle} animated={true} />

      <KeyboardAvoidingView
        style={styles.keyboard}
        behavior={
          keyboardAvoiding && Platform.OS === "ios" ? "padding" : undefined
        }
        keyboardVerticalOffset={keyboardVerticalOffset}
      >
        {scrollEnabled ? (
          <PullToRefreshScrollView
            refreshing={refreshing}
            onRefresh={onRefresh ?? (() => {})}
            style={style}
            contentContainerStyle={contentContainerStyle}
            keyboardShouldPersistTaps={keyboardShouldPersistTaps}
            keyboardDismissMode={keyboardDismissMode}
            scrollEnabled={scrollEnabled}
            showsVerticalScrollIndicator={showsVerticalScrollIndicator}
          >
            {children}
          </PullToRefreshScrollView>
        ) : (
          <View style={[styles.keyboard, style, contentContainerStyle]}>
            {children}
          </View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  keyboard: {
    flex: 1,
  },
});
