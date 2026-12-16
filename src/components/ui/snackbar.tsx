import { Fonts } from "@/constants/fonts";
import { useEffect, useRef } from "react";
import {
  AccessibilityInfo,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export type SnackbarProps = {
  /** Controls whether the snackbar is shown. */
  visible: boolean;
  /** Message shown inside the snackbar. */
  message: string;
  /** Optional label for the single action button. */
  actionText?: string;
  /** Called when the action button is pressed. */
  onAction?: () => void;
  /** Called when the auto-dismiss timer expires or the action is pressed. */
  onDismiss?: () => void;
  /** Auto-dismiss delay in ms. Use 0 to keep it visible until dismissed. */
  duration?: number;
  /** Extra space below the snackbar (e.g. to clear a floating tab bar). */
  bottomOffset?: number;
};

const DEFAULT_DURATION = 4000;
const HIDDEN_TRANSLATE_Y = 28;

/**
 * A custom animated snackbar that slides up from the bottom of the screen.
 *
 * ```tsx
 * const [visible, setVisible] = useState(false);
 *
 * <Snackbar
 *   visible={visible}
 *   message="Payment confirmed."
 *   actionText="View"
 *   onAction={() => router.push("/agent/subscription")}
 *   onDismiss={() => setVisible(false)}
 * />
 * ```
 *
 * Render it as the last child of a full-screen `View` (or `SafeAreaView`).
 */
export function Snackbar({
  visible,
  message,
  actionText,
  onAction,
  onDismiss,
  duration = DEFAULT_DURATION,
  bottomOffset = 0,
}: SnackbarProps) {
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const progress = useSharedValue(0);
  const onDismissRef = useRef(onDismiss);
  const onActionRef = useRef(onAction);

  useEffect(() => {
    onDismissRef.current = onDismiss;
    onActionRef.current = onAction;
  });

  useEffect(() => {
    if (visible) {
      progress.value = reduceMotion
        ? 1
        : withSpring(1, { damping: 18, stiffness: 220, mass: 0.7 });
    } else {
      progress.value = reduceMotion
        ? 0
        : withTiming(0, { duration: 180, easing: Easing.in(Easing.quad) });
    }
  }, [visible, reduceMotion, progress]);

  useEffect(() => {
    if (!visible || duration <= 0) return;
    const timer = setTimeout(() => {
      onDismissRef.current?.();
    }, duration);
    return () => clearTimeout(timer);
  }, [visible, duration]);

  useEffect(() => {
    if (!visible || !message || Platform.OS !== "ios") return;
    AccessibilityInfo.announceForAccessibility(message);
  }, [visible, message]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [
      { translateY: (1 - progress.value) * HIDDEN_TRANSLATE_Y },
    ],
  }));

  const handleAction = () => {
    onActionRef.current?.();
    onDismissRef.current?.();
  };

  return (
    <View
      pointerEvents="box-none"
      style={[styles.wrapper, { bottom: insets.bottom + 16 + bottomOffset }]}
      accessibilityElementsHidden={!visible}
      importantForAccessibility={visible ? "auto" : "no-hide-descendants"}
    >
      <Animated.View
        pointerEvents={visible ? "auto" : "none"}
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
        style={[styles.snackbar, animatedStyle]}
      >
        <Text style={styles.message}>{message}</Text>
        {actionText ? (
          <Pressable
            onPress={handleAction}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={actionText}
            style={({ pressed }) => [styles.action, pressed && styles.pressed]}
          >
            <Text style={styles.actionText}>{actionText}</Text>
          </Pressable>
        ) : null}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: "absolute",
    left: 16,
    right: 16,
    alignItems: "center",
    zIndex: 1000,
  },
  snackbar: {
    width: "100%",
    maxWidth: 560,
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 16,
    backgroundColor: "#14191F",
    boxShadow: "0px 12px 32px rgba(0, 0, 0, 0.24)",
    elevation: 8,
  },
  message: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
    color: "#F5F7FA",
    fontFamily: Fonts.medium,
  },
  action: {
    minHeight: 36,
    justifyContent: "center",
    paddingHorizontal: 6,
    borderRadius: 8,
  },
  actionText: {
    fontSize: 13,
    color: "#7CC8F5",
    fontFamily: Fonts.bold,
    letterSpacing: 0.2,
  },
  pressed: {
    opacity: 0.65,
  },
});
