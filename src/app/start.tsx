// Save as app/start.tsx and make it the first screen of your app
import { accentColour } from "@/constants/color";
import { useHaptics } from "@/hooks/use-haptics";
import { Image } from "expo-image";
import { router, Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";

// Change this to your real home route
const HOME_ROUTE = "/(tabs)";

// Swap for your own image, e.g. require("@/assets/images/start.jpg")
const HERO = "https://picsum.photos/id/1018/1000/1400";

function GoogleIcon({ size = 20 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <Path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <Path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <Path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </Svg>
  );
}

export default function StartScreen() {
  const insets = useSafeAreaInsets();
  const [asAgent, setAsAgent] = useState(false);
  const haptics = useHaptics();

  const continueWithGoogle = async () => {
    await haptics.success();
    router.replace(HOME_ROUTE as any);
  };

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar style="light" />

      {/* Image at the top */}
      <View style={styles.hero}>
        <Image
          source={HERO}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
        />
        <View style={styles.shade} />
      </View>

      {/* Text */}
      <View style={styles.textBlock}>
        <Text style={styles.title}>Find your next lodge</Text>
        <Text style={styles.subtitle}>
          Browse verified lodges near campus and chat directly with agents.
        </Text>
      </View>

      {/* Bottom: checkbox + Google button */}
      <View style={[styles.bottom, { paddingBottom: insets.bottom + 20 }]}>
        <Pressable style={styles.google} onPress={continueWithGoogle}>
          <View style={styles.gBadge}>
            <GoogleIcon />
          </View>
          <Text style={styles.googleText}>Continue with Google</Text>
        </Pressable>

        <Pressable
          style={styles.checkRow}
          onPress={() => setAsAgent((v) => !v)}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: asAgent }}
          hitSlop={8}
        >
          <View style={[styles.box, asAgent && styles.boxChecked]}>
            {asAgent && <Text style={styles.tick}>✓</Text>}
          </View>
          <Text style={styles.checkText}>Sign in as an agent</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#FFF" },
  hero: {
    flex: 1,
    overflow: "hidden",
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    backgroundColor: "#DDD",
  },
  shade: { ...StyleSheet.absoluteFill, backgroundColor: "rgba(0,0,0,0.12)" },
  textBlock: { paddingHorizontal: 24, paddingTop: 24 },
  title: { fontSize: 28, color: "#111", fontFamily: "SpaceGroteskBold" },
  subtitle: {
    marginTop: 8,
    fontSize: 15,
    lineHeight: 22,
    color: "#666",
    fontFamily: "SpaceGroteskRegular",
  },
  bottom: { paddingHorizontal: 24, paddingTop: 24, gap: 16, marginBottom: 30 },
  checkRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    justifyContent: "center",
  },
  box: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: "#BBB",
    alignItems: "center",
    justifyContent: "center",
  },
  boxChecked: { backgroundColor: accentColour, borderColor: "#111" },
  tick: { color: "#FFF", fontSize: 14, lineHeight: 16, fontWeight: "700" },
  checkText: { fontSize: 14, color: "#222", fontFamily: "SpaceGroteskMedium" },
  google: {
    height: 54,
    borderRadius: 27,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  gBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFF",
  },
  gText: { fontSize: 14, color: "#4285F4", fontFamily: "SpaceGroteskBold" },
  googleText: { color: "#000", fontSize: 16, fontFamily: "SpaceGroteskBold" },
});
