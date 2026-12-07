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
  const [initializing, setInitializing] = useState(true);
  const agentOnSignIn = useRef(false);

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
      if (!next) setProfile(null);
    });

    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    const user = session?.user;
    if (!user) return;

    let active = true;

    (async () => {
      try {
        let next = await fetchProfile(user.id);

        if (!next) {
          next = await ensureProfile(user, agentOnSignIn.current);
        } else if (agentOnSignIn.current && next.role !== "agent") {
          next = await upgradeProfileToAgent(user.id);
        }

        agentOnSignIn.current = false;
        if (active) setProfile(next);
      } catch {
        if (active) setProfile(null);
      }
    })();

    return () => {
      active = false;
    };
  }, [session?.user]);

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
    queryClient.clear();
  }, [queryClient, session?.user.id]);

  const refreshProfile = useCallback(async () => {
    const userId = session?.user.id;
    if (!userId) return;

    const next = await fetchProfile(userId);
    setProfile(next);
  }, [session?.user.id]);

  const updateProfile = useCallback(
    async (patch: ProfilePatch) => {
      const userId = session?.user.id;
      if (!userId) return;

      const next = await updateProfileRow(userId, patch);
      setProfile(next);
    },
    [session?.user.id],
  );

  const upgradeToAgent = useCallback(async () => {
    const userId = session?.user.id;
    if (!userId) return;

    const next = await upgradeProfileToAgent(userId);
    setProfile(next);
    await queryClient.invalidateQueries({ queryKey: ["agent-overview"] });
  }, [queryClient, session?.user.id]);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      profile,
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
