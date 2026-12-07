import { GoogleSignin, isSuccessResponse } from "@react-native-google-signin/google-signin";
import { Platform } from "react-native";

import { supabase } from "./supabase";

export class GoogleSignInCancelled extends Error {
  constructor() {
    super("Google sign-in cancelled");
    this.name = "GoogleSignInCancelled";
  }
}

let configured = false;

function configure() {
  if (configured) return;

  const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
  if (!webClientId) {
    throw new Error(
      "Google Sign-In is not configured. Add EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID to .env.local.",
    );
  }

  GoogleSignin.configure({
    webClientId,
    iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID,
    scopes: ["email", "profile"],
    offlineAccess: false,
  });
  configured = true;
}

/**
 * Native Google account sheet -> Google ID token -> Supabase session.
 * No browser and no redirect URL (signInWithIdToken).
 */
export async function signInWithGoogle() {
  if (Platform.OS === "web") {
    throw new Error("Google Sign-In is available in the Haven mobile app.");
  }

  configure();

  if (Platform.OS === "android") {
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
  }

  const response = await GoogleSignin.signIn();
  if (!isSuccessResponse(response)) {
    throw new GoogleSignInCancelled();
  }

  let idToken = response.data.idToken;
  if (!idToken) {
    const tokens = await GoogleSignin.getTokens();
    idToken = tokens.idToken;
  }

  if (!idToken) {
    throw new Error("Google did not return an ID token.");
  }

  const { data, error } = await supabase.auth.signInWithIdToken({
    provider: "google",
    token: idToken,
  });

  if (error) throw error;
  return data;
}

export async function signOutGoogle() {
  try {
    await GoogleSignin.signOut();
  } catch {
    // Not signed in with the native SDK; nothing to clear.
  }
}
