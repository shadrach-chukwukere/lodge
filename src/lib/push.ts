import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { AndroidImportance } from "expo-notifications";
import { Platform } from "react-native";

import { supabase } from "./supabase";

const TOKEN_KEY = "expo-push-token";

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
  await Notifications.setNotificationChannelAsync("default", {
    name: "General notifications",
    importance: AndroidImportance.HIGH,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: "#0077BE",
  });
}

export async function registerPushToken(
  userId: string,
  { requestPermission = false }: { requestPermission?: boolean } = {},
) {
  if (Platform.OS === "web" || !Device.isDevice) return null;

  let permission = await Notifications.getPermissionsAsync();

  if (!permission.granted && requestPermission) {
    permission = await Notifications.requestPermissionsAsync();
  }

  if (!permission.granted) return null;

  await ensureAndroidChannel();

  const id = projectId();
  if (!id) return null;

  try {
    const { data: token } = await Notifications.getExpoPushTokenAsync({
      projectId: id,
    });

    const { error } = await supabase.from("push_tokens").upsert(
      { user_id: userId, token, platform: Platform.OS },
      { onConflict: "user_id,token", ignoreDuplicates: true },
    );

    if (error) throw error;

    await AsyncStorage.setItem(TOKEN_KEY, token).catch(() => {});
    return token;
  } catch {
    return null;
  }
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
