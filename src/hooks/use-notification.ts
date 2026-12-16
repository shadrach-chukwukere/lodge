import { useAuth } from "@/lib/auth";
import { getErrorMessage } from "@/lib/errors";
import { registerPushToken } from "@/lib/push";
import * as Notifications from "expo-notifications";
import { router } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, AppState, Linking } from "react-native";

export function usePushNotifications() {
  const { profile, updateProfile } = useAuth();
  const [busy, setBusy] = useState(false);
  const [permissionGranted, setPermissionGranted] = useState<boolean | null>(
    null,
  );

  const refreshPermission = useCallback(async () => {
    try {
      const permission = await Notifications.getPermissionsAsync();
      setPermissionGranted(permission.granted);
    } catch {
      // Leave the current state unchanged if permissions cannot be read.
    }
  }, []);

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

  // Re-check after the user returns from system settings.
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") void refreshPermission();
    });
    return () => subscription.remove();
  }, [refreshPermission]);

  const enabled = Boolean(
    profile?.push_enabled && permissionGranted === true,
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

        const registration = await registerPushToken(profile.id, {
          requestPermission: true,
        });

        if (!registration.ok) {
          Alert.alert("Could not enable notifications", registration.reason, [
            { text: "Not now", style: "cancel" },
            { text: "Open settings", onPress: () => void Linking.openSettings() },
          ]);
          const permission = await Notifications.getPermissionsAsync();
          setPermissionGranted(permission.granted);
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
