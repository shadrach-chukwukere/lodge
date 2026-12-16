import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { AndroidImportance } from "expo-notifications";
import { Platform } from "react-native";

import { supabase } from "./supabase";

const TOKEN_KEY = "expo-push-token";

export type PushRegistration =
  | { ok: true; token: string }
  | { ok: false; reason: string; permissionDenied?: boolean };

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

function projectId() {
  const extra = Constants.expoConfig?.extra as
    | { eas?: { projectId?: string } }
    | undefined;
  return extra?.eas?.projectId ?? Constants.easConfig?.projectId;
}

async function ensureAndroidChannel() {
  if (Platform.OS !== "android") return;
  await Notifications.setNotificationChannelAsync("haven_notifications_v2", {
    name: "General notifications",
    importance: AndroidImportance.HIGH,
    sound: "notify.wav",
    vibrationPattern: [0, 250, 250, 250],
    lightColor: "#0077BE",
  });
}

async function saveToken(userId: string, token: string) {
  const previousToken = await AsyncStorage.getItem(TOKEN_KEY).catch(() => null);

  // Keep tokens for every device the user is signed in on. Only remove the
  // previous token from this device if Expo rotated it.
  const { error: upsertError } = await supabase
    .from("push_tokens")
    .upsert(
      { user_id: userId, token, platform: Platform.OS },
      { onConflict: "user_id,token" },
    );
  if (upsertError) throw upsertError;

  if (previousToken && previousToken !== token) {
    const { error: cleanupError } = await supabase
      .from("push_tokens")
      .delete()
      .eq("user_id", userId)
      .eq("token", previousToken);
    if (cleanupError) {
      console.warn("[push] Could not remove rotated token", cleanupError.message);
    }
  }

  // Local storage is only a cache for sign-out cleanup and rotation cleanup;
  // the DB is the source of truth, so a storage failure must not discard a
  // successfully saved token.
  await AsyncStorage.setItem(TOKEN_KEY, token).catch(() => {});
}

/**
 * Registers the current device with Expo and stores the resulting token in
 * Supabase. Every failure is returned with a reason instead of being swallowed.
 */
export async function registerPushToken(
  userId: string,
  {
    requestPermission = false,
    devicePushToken,
  }: {
    requestPermission?: boolean;
    devicePushToken?: Notifications.DevicePushToken;
  } = {},
): Promise<PushRegistration> {
  if (Platform.OS === "web" || !Device.isDevice) {
    return {
      ok: false,
      reason:
        "Push notifications need a physical device (or an emulator with Google Play services) and a development build — not Expo Go.",
    };
  }

  // The channel must exist before the Android 13+ permission prompt.
  try {
    await ensureAndroidChannel();
  } catch (error) {
    return {
      ok: false,
      reason: `Could not create the notification channel: ${String(error)}`,
    };
  }

  let permission = await Notifications.getPermissionsAsync();
  if (!permission.granted && requestPermission) {
    permission = await Notifications.requestPermissionsAsync();
  }
  if (!permission.granted) {
    return {
      ok: false,
      permissionDenied: true,
      reason: permission.canAskAgain
        ? "Notification permission was not granted."
        : "Notifications are blocked in device settings. Enable them there and try again.",
    };
  }

  const id = projectId();
  if (!id) {
    return { ok: false, reason: "Missing EAS project ID in the app config." };
  }

  let token: string;
  try {
    // getExpoPushTokenAsync resolves to { data: string }, not a bare string.
    // Pass the rotated device token through when called from the token
    // listener so it does not call getDevicePushTokenAsync (which would emit
    // the listener event again).
    const result = await Notifications.getExpoPushTokenAsync(
      devicePushToken
        ? { projectId: id, devicePushToken }
        : { projectId: id },
    );
    token = result.data;
  } catch (error) {
    return {
      ok: false,
      reason: `Could not get an Expo push token. Check that FCM/APNs credentials are uploaded to EAS and that the device is online. ${
        error instanceof Error ? error.message : String(error)
      }`,
    };
  }

  if (!token) {
    return { ok: false, reason: "Expo returned an empty push token." };
  }

  try {
    await saveToken(userId, token);
  } catch (error) {
    return {
      ok: false,
      reason: `Could not save the push token. Check the push_tokens table policies. ${
        error instanceof Error ? error.message : String(error)
      }`,
    };
  }

  return { ok: true, token };
}

export async function unregisterPushToken(userId: string) {
  const token = await AsyncStorage.getItem(TOKEN_KEY);
  await AsyncStorage.removeItem(TOKEN_KEY).catch(() => {});

  if (!token) return;

  await supabase
    .from("push_tokens")
    .delete()
    .eq("user_id", userId)
    .eq("token", token);
}
