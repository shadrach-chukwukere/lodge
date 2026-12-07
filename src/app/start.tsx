import { accentColour } from "@/constants/color";
import { useHaptics } from "@/hooks/use-haptics";
import { useAuth } from "@/lib/auth";
import { getErrorMessage } from "@/lib/errors";
import { GoogleSignInCancelled } from "@/lib/google";
import { Image } from "expo-image";
import { router, Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const HERO =
  "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1000&q=80";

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
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.30-4.53 6.16-4.53z"
      />
    </Svg>
  );
}

export default function StartScreen() {
  const insets = useSafeAreaInsets();
  const haptics = useHaptics();
  const { session, signIn } = useAuth();
  const [asAgent, setAsAgent] = useState(false);
  const [busy, setBusy] = useState(false);
  // Age-gate & terms state
  const [isOver13, setIsOver13] = useState<boolean | null>(null);
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  useEffect(() => {
    if (session) router.replace("/(tabs)");
  }, [session]);

  const continueWithGoogle = async () => {
    // Requires terms acceptance and age verification
    if (!acceptedTerms) {
      Alert.alert("Terms required", "Please accept the Terms and Privacy Policy before signing in.");
      return;
    }
    if (isOver13 === false) {
      Alert.alert("Age required", "You must be at least 13 years old to use Haven.");
      return;
    }
    if (isOver13 === null) {
      // User hasn't answered yet — prompt them
      Alert.alert(
        "Age verification",
        "How old are you? You must be 13 or older.\n\n" +
          "(If you are under 13, please have a parent or guardian sign in for you.)",
        [
          {
            text: "I'm 13 or older",
            onPress: () => setIsOver13(true),
            style: "default",
          },
          {
            text: "I'm under 13",
            onPress: () => setIsOver13(false),
            style: "cancel",
          },
        ],
      );
      return;
    }
    if (busy) return;
    setBusy(true);

    try {
      await haptics.light();
      await signIn(asAgent);
      await haptics.success();
      router.replace("/(tabs)");
    } catch (error) {
      if (error instanceof GoogleSignInCancelled) return;
      Alert.alert("Sign-in failed", getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar style="light" />

      <View style={styles.hero}>
        <Image
          source={HERO}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
        />
        <View style={styles.shade} />
      </View>

      <View style={styles.textBlock}>
        <Text style={styles.title}>Find your next lodge</Text>
        <Text style={styles.subtitle}>
          Browse verified lodges near campus, follow trusted agents and get
          notified the moment a new room is listed.
        </Text>
      </View>

      <View style={[styles.bottom, { paddingBottom: insets.bottom + 20 }]}>
        <Pressable
          style={({ pressed }) => [
            styles.google,
            pressed && styles.pressed,
            busy && styles.disabled,
          ]}
          onPress={continueWithGoogle}
          disabled={busy}
        >
          <View style={styles.gBadge}>
            {busy ? (
              <ActivityIndicator size="small" color="#4285F4" />
            ) : (
              <GoogleIcon />
            )}
          </View>
          <Text style={styles.googleText}>
            {busy ? "Signing in..." : "Continue with Google"}
          </Text>
        </Pressable>

        {/* Terms acceptance */}
        <Pressable
          style={styles.checkRow}
          onPress={() => setAcceptedTerms((value) => !value)}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: acceptedTerms }}
          hitSlop={8}
          disabled={busy}
        >
          <View style={[styles.box, acceptedTerms && styles.boxChecked]}>
            {acceptedTerms && <Text style={styles.tick}>✓</Text>}
          </View>
          <Text style={styles.checkText}>I accept Terms & Privacy Policy</Text>
        </Pressable>

        {/* Age verification prompt (shown if not answered yet) */}
        {isOver13 === null && (
          <Pressable
            style={styles.checkRow}
            onPress={() => setIsOver13(true)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: false }}
            hitSlop={8}
          >
            <View style={[styles.box, false && styles.boxChecked]}>
              {/* empty - just for layout */}
            </View>
            <Text style={styles.checkText}>I am 13 or older</Text>
          </Pressable>
        )}

        <Pressable
          style={styles.checkRow}
          onPress={() => setAsAgent((value) => !value)}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: asAgent }}
          hitSlop={8}
          disabled={busy}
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
  google: {
    height: 54,
    borderRadius: 27,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    backgroundColor: "#F5F5F5",
  },
  gBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFF",
  },
  googleText: { color: "#000", fontSize: 16, fontFamily: "SpaceGroteskBold" },
  pressed: { opacity: 0.8 },
  disabled: { opacity: 0.6 },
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
});