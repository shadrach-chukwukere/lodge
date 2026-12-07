import type { ConfigContext, ExpoConfig } from "expo/config";

/**
 * Dynamic config on top of app.json.
 *
 * The Google Sign-In config plugin needs the reversed iOS client ID at
 * prebuild time. We only add it when it is configured so the app can still
 * run (without iOS Google Sign-In) before the Google Cloud clients exist.
 */
export default ({ config }: ConfigContext): ExpoConfig => {
  const iosUrlScheme = process.env.EXPO_PUBLIC_GOOGLE_IOS_URL_SCHEME?.trim();
  const plugins: NonNullable<ExpoConfig["plugins"]> = [...(config.plugins ?? [])];

  if (iosUrlScheme) {
    plugins.push([
      "@react-native-google-signin/google-signin",
      { iosUrlScheme },
    ]);
  } else {
    console.warn(
      "[app.config] EXPO_PUBLIC_GOOGLE_IOS_URL_SCHEME is missing — iOS Google Sign-In will not work until you add it and rebuild.",
    );
  }

  return {
    ...config,
    plugins,
  } as ExpoConfig;
};
