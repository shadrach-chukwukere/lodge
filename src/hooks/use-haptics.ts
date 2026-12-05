import * as Haptics from "expo-haptics";
import { useCallback } from "react";

export function useHaptics() {
  const selection = useCallback(() => {
    return Haptics.selectionAsync();
  }, []);

  const light = useCallback(() => {
    return Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, []);

  const medium = useCallback(() => {
    return Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  }, []);

  const heavy = useCallback(() => {
    return Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
  }, []);

  const success = useCallback(() => {
    return Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }, []);

  const warning = useCallback(() => {
    return Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
  }, []);

  const error = useCallback(() => {
    return Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
  }, []);

  return {
    selection,
    light,
    medium,
    heavy,
    success,
    warning,
    error,
  };
}
