import type { ConfigContext, ExpoConfig } from "expo/config";

// Must match the reversed iOS client ID configured in the Google Cloud
// project. Keeping it as a fallback means release builds do not silently lose
// iOS Google Sign-In when the env var is missing from the build environment.
const DEFAULT_GOOGLE_IOS_URL_SCHEME =
  "com.googleusercontent.apps.543745215218-uiou84rr3u8pfmueuuubeu8jvkumd72l";

/**
 * Dynamic config on top of app.json.
 *
 * The Google Sign-In config plugin needs the reversed iOS client ID at
 * prebuild time.
 */
export default ({ config }: ConfigContext): ExpoConfig => {
  const iosUrlScheme =
    process.env.EXPO_PUBLIC_GOOGLE_IOS_URL_SCHEME?.trim() ||
    DEFAULT_GOOGLE_IOS_URL_SCHEME;
  const plugins: NonNullable<ExpoConfig["plugins"]> = [...(config.plugins ?? [])];

  plugins.push([
    "@react-native-google-signin/google-signin",
    { iosUrlScheme },
  ]);

  return {
    ...config,
    plugins,
  } as ExpoConfig;
};
