import type { Session, User } from "@supabase/supabase-js";
import { useQueryClient } from "@tanstack/react-query";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { AppState } from "react-native";

import {
  ensureProfile,
  fetchProfile,
  updateProfileRow,
  upgradeToAgent as upgradeProfileToAgent,
} from "./profiles";
import { getErrorMessage } from "./errors";
import { signInWithGoogle, signOutGoogle } from "./google";
import { unregisterPushToken } from "./push";
import { supabase } from "./supabase";
import type { Profile } from "./types";

export type ProfilePatch = Partial<
  Pick<Profile, "full_name" | "phone" | "bio" | "avatar_url" | "push_enabled">
>;

type AuthContextValue = {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  profileError: string | null;
  initializing: boolean;
  signIn: (asAgent?: boolean) => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  updateProfile: (patch: ProfilePatch) => Promise<void>;
  upgradeToAgent: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [initializing, setInitializing] = useState(true);
  const agentOnSignIn = useRef(false);
  const sessionRef = useRef(session);

  // Keep the latest session for callbacks without re-running effects on token refresh.
  useEffect(() => {
    sessionRef.current = session;
  }, [session]);

  // Keep the Supabase session fresh while the app is in the foreground.
  useEffect(() => {
    if (AppState.currentState === "active") {
      supabase.auth.startAutoRefresh();
    }

    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") supabase.auth.startAutoRefresh();
      else supabase.auth.stopAutoRefresh();
    });

    return () => {
      subscription.remove();
      supabase.auth.stopAutoRefresh();
    };
  }, []);

  useEffect(() => {
    let active = true;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return;
        setSession(data.session);
        setInitializing(false);
      })
      .catch(() => {
        if (active) setInitializing(false);
      });

    const { data } = supabase.auth.onAuthStateChange((_event, next) => {
      if (!active) return;
      setSession(next);
      if (!next) {
        setProfile(null);
        setProfileError(null);
      }
    });

    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  const loadProfile = useCallback(async (userId: string, user: User | null) => {
    let next = await fetchProfile(userId);

    if (!next) {
      if (!user) throw new Error("Could not load your profile.");
      next = await ensureProfile(user, agentOnSignIn.current);
    } else if (agentOnSignIn.current && next.role !== "agent") {
      next = await upgradeProfileToAgent(userId);
    }

    agentOnSignIn.current = false;
    return next;
  }, []);

  const userId = session?.user.id;

  useEffect(() => {
    if (!userId) return;

    let active = true;

    (async () => {
      try {
        const next = await loadProfile(userId, sessionRef.current?.user ?? null);
        if (active) {
          setProfile(next);
          setProfileError(null);
        }
      } catch (error) {
        if (active) {
          setProfile(null);
          setProfileError(getErrorMessage(error));
        }
      }
    })();

    return () => {
      active = false;
    };
  }, [loadProfile, userId]);

  const signIn = useCallback(async (asAgent = false) => {
    agentOnSignIn.current = asAgent;
    try {
      await signInWithGoogle();
    } catch (error) {
      agentOnSignIn.current = false;
      throw error;
    }
  }, []);

  const signOut = useCallback(async () => {
    const userId = session?.user.id;

    if (userId) {
      await unregisterPushToken(userId).catch(() => {});
    }

    await signOutGoogle().catch(() => {});
    await supabase.auth.signOut().catch(() => {});
    setProfile(null);
    setProfileError(null);
    queryClient.clear();
  }, [queryClient, session?.user.id]);

  const refreshProfile = useCallback(async () => {
    const currentUserId = sessionRef.current?.user.id;
    if (!currentUserId) return;

    try {
      const next = await loadProfile(
        currentUserId,
        sessionRef.current?.user ?? null,
      );
      setProfile(next);
      setProfileError(null);
    } catch (error) {
      setProfileError(getErrorMessage(error));
    }
  }, [loadProfile]);

  const updateProfile = useCallback(
    async (patch: ProfilePatch) => {
      const userId = session?.user.id;
      if (!userId) return;

      const next = await updateProfileRow(userId, patch);
      setProfile(next);
      setProfileError(null);
    },
    [session?.user.id],
  );

  const upgradeToAgent = useCallback(async () => {
    const currentUserId = session?.user.id;
    if (!currentUserId) return;

    const next = await upgradeProfileToAgent(currentUserId);
    setProfile(next);
    setProfileError(null);
    await queryClient.invalidateQueries({ queryKey: ["agent-overview"] });
  }, [queryClient, session?.user.id]);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      profile,
      profileError,
      initializing,
      signIn,
      signOut,
      refreshProfile,
      updateProfile,
      upgradeToAgent,
    }),
    [
      session,
      profile,
      profileError,
      initializing,
      signIn,
      signOut,
      refreshProfile,
      updateProfile,
      upgradeToAgent,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
