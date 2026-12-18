import { accentColour } from "@/constants/color";
import { useHaptics } from "@/hooks/use-haptics";
import { useAuth } from "@/lib/auth";
import { getErrorMessage } from "@/lib/errors";
import { GoogleSignInCancelled } from "@/lib/google";
import { Image } from "expo-image";
import { ObserveInteractiveMarker } from "expo-observe";
import { router, Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import * as WebBrowser from "expo-web-browser";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  BackHandler,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Path, Svg } from "react-native-svg";

const HERO =
  "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1000&q=80";

const TERMS_URL = "https://haven-app-eight.vercel.app/terms";
const PRIVACY_URL = "https://haven-app-eight.vercel.app/privacy";

const ROLES = [
  {
    isAgent: false,
    title: "I'm looking for a lodge",
    hint: "Browse rooms and follow agents",
  },
  {
    isAgent: true,
    title: "I'm an agent",
    hint: "List lodges and reach students",
  },
];

export default function StartScreen() {
  const insets = useSafeAreaInsets();
  const haptics = useHaptics();
  const { session, signIn } = useAuth();
  const [step, setStep] = useState<1 | 2>(1);
  const [asAgent, setAsAgent] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (session) router.replace("/(tabs)");
  }, [session]);

  // Android back button goes to step 1 instead of leaving the screen
  useEffect(() => {
    if (step !== 2) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (!busy) setStep(1);
      return true;
    });
    return () => sub.remove();
  }, [step, busy]);

  const goToStep = (next: 1 | 2) => {
    haptics.light();
    setStep(next);
  };

  const selectRole = (isAgent: boolean) => {
    haptics.light();
    setAsAgent(isAgent);
  };

  const handleSignIn = async () => {
    if (busy) return;
    setBusy(true);

    try {
      await haptics.light();
      await signIn(asAgent);
      await haptics.success();
      // The session effect above handles navigation
    } catch (error) {
      if (!(error instanceof GoogleSignInCancelled)) {
        Alert.alert("Sign-in failed", getErrorMessage(error));
      }
    } finally {
      setBusy(false);
    }
  };

  const openLink = async (url: string) => {
    try {
      await WebBrowser.openBrowserAsync(url);
    } catch (error) {
      Alert.alert("Couldn't open page", getErrorMessage(error));
    }
  };

  return (
    <View style={styles.screen}>
      <ObserveInteractiveMarker />
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar style="light" />

      <View style={styles.hero}>
        <Image
          source={HERO}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
        />
        <View style={styles.shade} />

        {step === 2 && (
          <Pressable
            style={[styles.back, { top: insets.top + 8 }]}
            onPress={() => goToStep(1)}
            disabled={busy}
            accessibilityRole="button"
            accessibilityLabel="Go back"
            hitSlop={10}
          >
            <Svg width={22} height={22} viewBox="0 0 24 24">
              <Path
                d="M15 5l-7 7 7 7"
                stroke="#111"
                strokeWidth={2.4}
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
            </Svg>
          </Pressable>
        )}
      </View>

      <View style={[styles.content, { paddingBottom: insets.bottom + 16 }]}>
        <View style={styles.progress}>
          {[1, 2].map((n) => (
            <View key={n} style={[styles.bar, n <= step && styles.barActive]} />
          ))}
        </View>

        {step === 1 ? (
          <>
            <View>
              <Text style={styles.title}>Find your next lodge</Text>
              <Text style={styles.subtitle}>How will you use Haven?</Text>
            </View>

            <View style={styles.roles}>
              {ROLES.map((role) => {
                const selected = asAgent === role.isAgent;
                return (
                  <Pressable
                    key={role.title}
                    style={[styles.role, selected && styles.roleSelected]}
                    onPress={() => selectRole(role.isAgent)}
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}
                  >
                    <View style={styles.roleBody}>
                      <Text style={styles.roleTitle}>{role.title}</Text>
                      <Text style={styles.roleHint}>{role.hint}</Text>
                    </View>
                    <View
                      style={[styles.radio, selected && styles.radioSelected]}
                    />
                  </Pressable>
                );
              })}
            </View>

            <Pressable
              style={({ pressed }) => [
                styles.primary,
                pressed && styles.pressed,
              ]}
              onPress={() => goToStep(2)}
              accessibilityRole="button"
            >
              <Text style={styles.primaryText}>Continue</Text>
            </Pressable>
          </>
        ) : (
          <>
            <View>
              <Text style={styles.title}>
                {asAgent ? "Sign in as an agent" : "Create your account"}
              </Text>
              <Text style={styles.subtitle}>
                {asAgent
                  ? "List your lodges and connect with students looking near campus."
                  : "Browse verified lodges, follow trusted agents and get notified of new rooms."}
              </Text>
            </View>

            <Pressable
              style={({ pressed }) => [
                styles.google,
                pressed && styles.pressed,
              ]}
              onPress={handleSignIn}
              disabled={busy}
              accessibilityRole="button"
            >
              {busy ? (
                <ActivityIndicator size="small" color="#4285F4" />
              ) : (
                <GoogleIcon />
              )}
              <Text style={styles.googleText}>
                {busy ? "Signing in..." : "Continue with Google"}
              </Text>
            </Pressable>

            <Text style={styles.legal}>
              By continuing, you confirm you are 13 or older and agree to our{" "}
              <Text
                style={styles.link}
                onPress={() => openLink(TERMS_URL)}
                accessibilityRole="link"
              >
                Terms
              </Text>{" "}
              and{" "}
              <Text
                style={styles.link}
                onPress={() => openLink(PRIVACY_URL)}
                accessibilityRole="link"
              >
                Privacy Policy
              </Text>
              .
            </Text>
          </>
        )}
      </View>
    </View>
  );
}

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
  back: {
    position: "absolute",
    left: 20,
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFF",
  },
  content: { paddingHorizontal: 24, paddingTop: 20, gap: 20 },
  progress: { flexDirection: "row", gap: 6, alignSelf: "center" },
  bar: { width: 28, height: 4, borderRadius: 2, backgroundColor: "#E5E5E5" },
  barActive: { backgroundColor: accentColour },
  title: {
    fontSize: 28,
    color: "#111",
    textAlign: "center",
    fontFamily: "SpaceGroteskBold",
  },
  subtitle: {
    marginTop: 8,
    fontSize: 15,
    lineHeight: 22,
    color: "#666",
    textAlign: "center",
    fontFamily: "SpaceGroteskRegular",
  },
  roles: { gap: 12 },
  role: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 16,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: "#E5E5E5",
  },
  roleSelected: { borderColor: accentColour, backgroundColor: "#FAFAFA" },
  roleBody: { flex: 1, gap: 2 },
  roleTitle: { fontSize: 16, color: "#111", fontFamily: "SpaceGroteskBold" },
  roleHint: { fontSize: 13, color: "#666", fontFamily: "SpaceGroteskRegular" },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: "#CCC",
  },
  radioSelected: { borderWidth: 7, borderColor: accentColour },
  primary: {
    height: 54,
    borderRadius: 27,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: accentColour,
  },
  primaryText: { color: "#FFF", fontSize: 16, fontFamily: "SpaceGroteskBold" },
  google: {
    height: 54,
    borderRadius: 27,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    backgroundColor: "#F5F5F5",
  },
  googleText: { color: "#000", fontSize: 16, fontFamily: "SpaceGroteskBold" },
  pressed: { opacity: 0.8 },
  legal: {
    fontSize: 12,
    lineHeight: 18,
    color: "#777",
    textAlign: "center",
    fontFamily: "SpaceGroteskRegular",
  },
  link: {
    color: "#111",
    textDecorationLine: "underline",
    fontFamily: "SpaceGroteskMedium",
  },
});
