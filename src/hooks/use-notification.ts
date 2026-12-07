import { useAuth } from "@/lib/auth";
import { getErrorMessage } from "@/lib/errors";
import { registerPushToken } from "@/lib/push";
import * as Notifications from "expo-notifications";
import { router } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, Linking } from "react-native";

export function usePushNotifications() {
  const { profile, updateProfile } = useAuth();
  const [busy, setBusy] = useState(false);
  const [permissionGranted, setPermissionGranted] = useState<boolean | null>(
    null,
  );

  useEffect(() => {
    let active = true;
    Notifications.getPermissionsAsync()
      .then((permission) => {
        if (active) setPermissionGranted(permission.granted);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const enabled = Boolean(
    profile?.push_enabled && permissionGranted !== false,
  );

  const setEnabled = useCallback(
    async (next: boolean) => {
      if (!profile) return;
      setBusy(true);

      try {
        if (!next) {
          await updateProfile({ push_enabled: false });
          return;
        }

        const token = await registerPushToken(profile.id, {
          requestPermission: true,
        });

        if (!token) {
          Alert.alert(
            "Notifications are off",
            "Allow notifications in your device settings to hear about new properties from agents you follow.",
            [
              { text: "Not now", style: "cancel" },
              { text: "Open settings", onPress: () => void Linking.openSettings() },
            ],
          );
          setPermissionGranted(false);
          return;
        }

        setPermissionGranted(true);
        await updateProfile({ push_enabled: true });
      } catch (error) {
        Alert.alert(
          "Could not update notifications",
          getErrorMessage(error),
        );
      } finally {
        setBusy(false);
      }
    },
    [profile, updateProfile],
  );

  return { enabled, busy, setEnabled };
}

/**
 * Opens the property a tapped push notification points at. If the app is
 * signed out, the target is remembered and opened after sign-in.
 */
export function useNotificationObserver(sessionReady: boolean) {
  const handled = useRef<string | null>(null);
  const pending = useRef<string | null>(null);

  useEffect(() => {
    const handle = (response: Notifications.NotificationResponse) => {
      const identifier = response.notification.request.identifier;
      if (handled.current === identifier) return;
      handled.current = identifier;

      const data = response.notification.request.content.data as
        | Record<string, unknown>
        | undefined;
      const lodgeId =
        typeof data?.lodge_id === "string" ? data.lodge_id : null;

      void Notifications.clearLastNotificationResponseAsync();

      if (!sessionReady) {
        pending.current = lodgeId ?? "notification";
        return;
      }

      if (lodgeId) router.push(`/lodge/${lodgeId}` as never);
      else router.push("/notification" as never);
    };

    const subscription =
      Notifications.addNotificationResponseReceivedListener(handle);

    Notifications.getLastNotificationResponseAsync().then((response) => {
      if (response) handle(response);
    });

    return () => subscription.remove();
  }, [sessionReady]);

  useEffect(() => {
    if (!sessionReady || !pending.current) return;

    const target = pending.current;
    pending.current = null;

    if (target === "notification") router.push("/notification" as never);
    else router.push(`/lodge/${target}` as never);
  }, [sessionReady]);
}
