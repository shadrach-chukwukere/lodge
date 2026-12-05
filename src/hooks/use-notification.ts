import { accentColour } from "@/constants/color";
import * as Notifications from "expo-notifications";
import { router } from "expo-router";
import { useCallback, useEffect } from "react";
import { Platform } from "react-native";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

type SendNotificationOptions = {
  title: string;
  body: string;
  imageUrl?: string;
};

export function useNotifications() {
  const requestPermission = useCallback(async () => {
    const current = await Notifications.getPermissionsAsync();

    if (current.granted) return true;

    const result = await Notifications.requestPermissionsAsync();
    return result.granted;
  }, []);

  const sendNotification = useCallback(
    async ({ title, body, imageUrl }: SendNotificationOptions) => {
      const granted = await requestPermission();

      if (!granted) {
        return null;
      }

      if (Platform.OS === "android") {
        await Notifications.setNotificationChannelAsync("default", {
          name: "General notifications",
          importance: Notifications.AndroidImportance.HIGH,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: accentColour,
        });
      }

      return Notifications.scheduleNotificationAsync({
        content: {
          title,
          body,
          sound: "default",
          data: {
            route: "/(tabs)",
          },
          ...(Platform.OS === "ios" && imageUrl
            ? {
                attachments: [
                  {
                    identifier: "notification-image",
                    url: imageUrl,
                    type: "image",
                  },
                ],
              }
            : {}),
        },
        trigger: null,
      });
    },
    [requestPermission],
  );

  return {
    requestPermission,
    sendNotification,
  };
}

export function useNotificationObserver() {
  useEffect(() => {
    let handledIdentifier: string | null = null;

    const handleResponse = (response: Notifications.NotificationResponse) => {
      const identifier = response.notification.request.identifier;

      if (handledIdentifier === identifier) return;
      handledIdentifier = identifier;

      router.replace("/(tabs)");

      void Notifications.clearLastNotificationResponseAsync();
    };

    const subscription =
      Notifications.addNotificationResponseReceivedListener(handleResponse);

    Notifications.getLastNotificationResponseAsync().then((response) => {
      if (response) handleResponse(response);
    });

    return () => subscription.remove();
  }, []);
}
