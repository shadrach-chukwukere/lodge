import { accentColour } from "@/constants/color";
import { Fonts } from "@/constants/fonts";
import {
  fetchMyAgentEntitlement,
  reconcileExpiredEntitlement,
  type AgentEntitlement,
} from "@/lib/entitlements";
import { supabase } from "@/lib/supabase";
import {
  ArrowLeft01Icon,
  ArrowUpRight01Icon,
  Building02Icon,
  CheckmarkBadge01Icon,
  CrownIcon,
  HelpCircleIcon,
  Notification01Icon,
  UserGroupIcon,
} from "@/lib/icons";
import { HugeiconsIcon } from "@hugeicons/react-native";
import * as Linking from "expo-linking";
import { router, Stack, useLocalSearchParams } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  AppState,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { SafeAreaView } from "react-native-safe-area-context";

type SubscriptionPlan = {
  id: string;
  name: string;
  price_ngn: number;
  currency: string;
  billing_period: string | null;
  description: string | null;
  features: string[];
};

type PendingPayment = {
  txRef: string;
  planId: string;
  createdAt: number;
};

const SUPPORT_EMAIL = "support@haven.app";
const PENDING_PAYMENT_KEY = "haven_pending_payment";

const formatPrice = (amount: number) =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(amount);

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;

async function getPendingPayment(): Promise<PendingPayment | null> {
  try {
    const raw = await AsyncStorage.getItem(PENDING_PAYMENT_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as PendingPayment;
  } catch {
    return null;
  }
}

async function setPendingPayment(payment: PendingPayment | null) {
  try {
    if (payment) {
      await AsyncStorage.setItem(PENDING_PAYMENT_KEY, JSON.stringify(payment));
    } else {
      await AsyncStorage.removeItem(PENDING_PAYMENT_KEY);
    }
  } catch {
    // Storage failures must not block the payment flow.
  }
}

type PaymentStatus = "idle" | "checking" | "success" | "failed" | "cancelled" | "pending";

export default function SubscriptionScreen() {
  const params = useLocalSearchParams<{
    payment?: string;
    tx_ref?: string;
  }>();
  const [plan, setPlan] = useState<SubscriptionPlan | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState("");
  const [entitlement, setEntitlement] = useState<AgentEntitlement | null>(null);
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>("idle");
  const appState = useRef(AppState.currentState);

  const fetchPlan = useCallback(async () => {
    setError("");
    await reconcileExpiredEntitlement().catch(() => {});

    const { data, error: fetchError } = await supabase
      .from("subscription_plans")
      .select(
        "id, name, price_ngn, currency, billing_period, description, features",
      )
      .eq("name", "Normal Plan")
      .eq("is_active", true)
      .single();

    if (fetchError) {
      setPlan(null);
      setError("Unable to load the subscription plan. Please try again.");
      return;
    }

    setPlan(data as SubscriptionPlan);
    try {
      setEntitlement(await fetchMyAgentEntitlement());
    } catch {
      setEntitlement(null);
    }
  }, []);

  /**
   * Asks the server to confirm a payment. The server is the source of truth:
   * it verifies with Flutterwave and updates the payment row, so the client
   * never trusts the browser redirect alone.
   */
  const verifyPayment = useCallback(
    async (txRef: string) => {
      if (!supabaseUrl) return;
      setPaymentStatus("checking");
      try {
        const res = await fetch(
          `${supabaseUrl}/functions/v1/verify-payment?format=json&tx_ref=${encodeURIComponent(
            txRef,
          )}`,
          { headers: { Accept: "application/json" } },
        );
        if (!res.ok) {
          setPaymentStatus("failed");
          return;
        }
        const body = await res.json();
        if (body.verified) {
          await setPendingPayment(null);
          setPaymentStatus("success");
          await fetchPlan();
        } else if (
          body.rateLimited ||
          body.status === "pending" ||
          body.payment?.status === "pending"
        ) {
          setPaymentStatus("pending");
        } else {
          setPaymentStatus("failed");
        }
      } catch {
        setPaymentStatus("failed");
      }
    },
    [fetchPlan],
  );

  useEffect(() => {
    const load = async () => {
      await fetchPlan();
      setLoading(false);

      // Resume any in-flight payment when the screen mounts (covers the case
      // where the app was killed or backgrounded while OPay/the bank was open).
      const pending = await getPendingPayment();
      if (pending) {
        void verifyPayment(pending.txRef);
      } else if (params.tx_ref) {
        void verifyPayment(params.tx_ref);
      }
    };
    void load();
  }, [fetchPlan, verifyPayment, params.tx_ref]);

  // Re-check a pending payment whenever the app returns to the foreground.
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (next) => {
      if (appState.current !== "active" && next === "active") {
        const pending = getPendingPayment();
        void pending.then((p) => p && verifyPayment(p.txRef));
      }
      appState.current = next;
    });
    return () => subscription.remove();
  }, [verifyPayment]);

  // Deep-link return (haven://agent/subscription?payment=...&tx_ref=...).
  useEffect(() => {
    const subscription = Linking.addEventListener("url", ({ url }) => {
      try {
        const parsed = Linking.parse(url);
        if (parsed?.queryParams?.tx_ref) {
          void verifyPayment(parsed.queryParams.tx_ref as string);
        }
      } catch {
        // Ignore unparseable deep links.
      }
    });
    return () => subscription.remove();
  }, [verifyPayment]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchPlan();
    setRefreshing(false);
  };

  const handleSubscribe = async () => {
    if (!plan || paying) return;

    try {
      setPaying(true);
      setError("");
      setPaymentStatus("checking");

      const { data, error: paymentError } = await supabase.functions.invoke(
        "create-payment",
        { body: { planId: plan.id } },
      );

      if (paymentError) throw paymentError;
      if (!data?.checkoutUrl || !data?.txRef) {
        throw new Error("Unable to initialize payment.");
      }

      // Remember the checkout so we can confirm it after the user returns from
      // OPay / the bank / Flutterwave, even if the app is backgrounded.
      await setPendingPayment({
        txRef: data.txRef,
        planId: plan.id,
        createdAt: Date.now(),
      });

      // Open the checkout in a regular browser. We deliberately do NOT await a
      // deep-link callback: custom-scheme redirects are blocked by OPay/bank
      // browsers and would lose the auth session. The server confirms the
      // payment when the user comes back (AppState / deep link / mount).
      await WebBrowser.openBrowserAsync(data.checkoutUrl).catch(() => {
        // The browser may already be closed by the time this resolves; the
        // payment is still confirmed via verifyPayment on return.
      });

      // Confirm immediately in case Flutterwave redirects before the webhook
      // arrives, then rely on AppState / deep-link for the final confirmation.
      await verifyPayment(data.txRef);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to initialize payment. Please try again.",
      );
      setPaymentStatus("failed");
    } finally {
      setPaying(false);
    }
  };

  const isActive = entitlement?.status === "active";
  const paymentNotice =
    paymentStatus === "success"
      ? "Payment confirmed. Your membership is now active."
      : paymentStatus === "cancelled"
        ? "Payment cancelled. No membership charge was completed."
        : paymentStatus === "failed"
          ? "We could not confirm the payment. Refresh the page to check your membership."
          : "";

  return (
    <SafeAreaView style={styles.screen} edges={["top", "bottom"]}>
      <Stack.Screen options={{ headerShown: false }} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <View style={styles.header}>
          <Pressable
            onPress={() => router.back()}
            style={({ pressed }) => [styles.back, pressed && styles.pressed]}
            accessibilityLabel="Back"
            hitSlop={8}
          >
            <HugeiconsIcon icon={ArrowLeft01Icon} size={20} color="#111111" />
          </Pressable>
          <Text style={styles.headerTitle}>Membership</Text>
          <View style={styles.headerSpacer} />
        </View>

        <View style={styles.hero}>
          <View style={styles.heroIcon}>
            <HugeiconsIcon icon={CrownIcon} size={24} color="#FFFFFF" />
          </View>
          <Text style={styles.eyebrow}>HAVEN AGENT</Text>
          <Text style={styles.title}>Grow your reach on Haven.</Text>
          <Text style={styles.subtitle}>
            Publish listings and connect with students looking for their next
            place.
          </Text>
        </View>

        {paymentNotice || paymentStatus === "checking" || paymentStatus === "pending" ? (
          <View
            style={[
              styles.paymentNotice,
              paymentStatus === "cancelled" && styles.paymentNoticeMuted,
              paymentStatus === "checking" && styles.paymentNoticeMuted,
              paymentStatus === "pending" && styles.paymentNoticeMuted,
            ]}
          >
            <View style={styles.paymentNoticeIcon}>
              {paymentStatus === "checking" || paymentStatus === "pending" ? (
                <ActivityIndicator size="small" color={accentColour} />
              ) : (
                <HugeiconsIcon
                  icon={
                    paymentStatus === "cancelled"
                      ? HelpCircleIcon
                      : CheckmarkBadge01Icon
                  }
                  size={18}
                  color={
                    paymentStatus === "cancelled" ? "#777777" : accentColour
                  }
                />
              )}
            </View>
            <Text
              selectable
              style={[
                styles.paymentNoticeText,
                (paymentStatus === "cancelled" ||
                  paymentStatus === "checking" ||
                  paymentStatus === "pending") &&
                  styles.paymentNoticeTextMuted,
              ]}
            >
              {paymentNotice ||
                (paymentStatus === "checking"
                  ? "Confirming your payment…"
                  : paymentStatus === "pending"
                    ? "Still confirming your payment. You can close this screen."
                    : "")}
            </Text>
            {paymentStatus === "pending" && (
              <Pressable
                onPress={() => {
                  const pending = getPendingPayment();
                  void pending.then((p) => p && verifyPayment(p.txRef));
                }}
                style={styles.checkButton}
              >
                <Text style={styles.checkButtonText}>Check payment status</Text>
              </Pressable>
            )}
          </View>
        ) : null}

        {loading ? (
          <View style={styles.loading}>
            <ActivityIndicator size="large" color={accentColour} />
            <Text style={styles.loadingText}>Loading membership...</Text>
          </View>
        ) : error && !plan ? (
          <View style={styles.errorCard}>
            <View style={styles.errorIcon}>
              <HugeiconsIcon icon={Building02Icon} size={22} color="#777777" />
            </View>
            <Text style={styles.errorTitle}>Could not load membership</Text>
            <Text selectable style={styles.errorText}>
              {error}
            </Text>
            <Pressable
              onPress={onRefresh}
              style={({ pressed }) => [styles.retry, pressed && styles.pressed]}
            >
              <Text style={styles.retryText}>Try again</Text>
            </Pressable>
          </View>
        ) : plan ? (
          <View style={styles.planCard}>
            {isActive ? (
              <View style={styles.activeCard}>
                <View style={styles.activeIcon}>
                  <HugeiconsIcon
                    icon={CheckmarkBadge01Icon}
                    size={20}
                    color={accentColour}
                  />
                </View>
                <View style={styles.activeCopy}>
                  <Text style={styles.activeTitle}>Membership active</Text>
                  {entitlement?.expires_at ? (
                    <Text style={styles.activeText}>
                      Valid until{" "}
                      {new Date(entitlement.expires_at).toLocaleDateString()}
                    </Text>
                  ) : null}
                </View>
              </View>
            ) : null}

            <View style={styles.planHeader}>
              <View style={styles.planCopy}>
                <Text style={styles.planName}>{plan.name}</Text>
                <Text style={styles.planDescription}>
                  {plan.description ||
                    "One membership for serious Haven agents."}
                </Text>
              </View>
              <View style={[styles.status, isActive && styles.statusActive]}>
                <View
                  style={[styles.statusDot, isActive && styles.statusDotActive]}
                />
                <Text
                  style={[
                    styles.statusText,
                    isActive && styles.statusTextActive,
                  ]}
                >
                  {isActive ? "Active" : "Available"}
                </Text>
              </View>
            </View>

            <View style={styles.priceRow}>
              <Text style={styles.price}>{formatPrice(plan.price_ngn)}</Text>
              <Text style={styles.pricePeriod}>
                {plan.billing_period ? ` / ${plan.billing_period}` : ""}
              </Text>
            </View>

            <View style={styles.divider} />

            <Text style={styles.featuresTitle}>What&apos;s included</Text>

            <View style={styles.features}>
              {(plan.features.length > 0
                ? plan.features
                : [
                    "Publish your property listings",
                    "Reach students searching near campus",
                    "Manage listings from your profile",
                  ]
              ).map((feature, index) => (
                <View key={`${index}-${feature}`} style={styles.featureRow}>
                  <View style={styles.featureIcon}>
                    {index === 0 ? (
                      <HugeiconsIcon
                        icon={Building02Icon}
                        size={18}
                        color={accentColour}
                      />
                    ) : index === 1 ? (
                      <HugeiconsIcon
                        icon={UserGroupIcon}
                        size={18}
                        color={accentColour}
                      />
                    ) : (
                      <HugeiconsIcon
                        icon={Notification01Icon}
                        size={18}
                        color={accentColour}
                      />
                    )}
                  </View>
                  <Text style={styles.featureText}>{feature}</Text>
                </View>
              ))}
            </View>

            <Pressable
              onPress={handleSubscribe}
              disabled={paying}
              style={({ pressed }) => [
                styles.primary,
                pressed && styles.pressed,
                paying && styles.disabled,
              ]}
            >
              {paying ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <>
                  <Text style={styles.primaryText}>
                    {isActive ? "Renew membership" : "Continue to payment"}
                  </Text>
                  <View style={styles.primaryIcon}>
                    <HugeiconsIcon
                      icon={ArrowUpRight01Icon}
                      size={18}
                      color="#FFFFFF"
                    />
                  </View>
                </>
              )}
            </Pressable>

            <Text style={styles.secureText}>
              Secure payment processed by Flutterwave
            </Text>

            {error ? (
              <Text selectable style={styles.paymentError}>
                {error}
              </Text>
            ) : null}
          </View>
        ) : null}

        <Pressable
          onPress={() => Linking.openURL(`mailto:${SUPPORT_EMAIL}`)}
          style={({ pressed }) => [styles.helpCard, pressed && styles.pressed]}
        >
          <View style={styles.helpIcon}>
            <HugeiconsIcon icon={HelpCircleIcon} size={20} color="#777777" />
          </View>
          <View style={styles.helpCopy}>
            <Text style={styles.helpTitle}>Need help?</Text>
            <Text style={styles.helpText}>{SUPPORT_EMAIL}</Text>
          </View>
          <HugeiconsIcon icon={ArrowUpRight01Icon} size={17} color="#999999" />
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  content: {
    maxWidth: 640,
    width: "100%",
    alignSelf: "center",
    paddingHorizontal: 16,
    paddingBottom: 40,
  },
  header: {
    height: 62,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  back: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F2F2F2",
  },
  headerTitle: {
    fontSize: 18,
    color: "#111111",
    fontFamily: Fonts.bold,
  },
  headerSpacer: {
    width: 40,
  },
  hero: {
    alignItems: "center",
    gap: 7,
    paddingHorizontal: 12,
    paddingTop: 24,
    paddingBottom: 22,
  },
  heroIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: accentColour,
  },
  eyebrow: {
    marginTop: 5,
    fontSize: 10,
    lineHeight: 14,
    letterSpacing: 1.2,
    color: accentColour,
    fontFamily: Fonts.bold,
  },
  title: {
    maxWidth: 360,
    textAlign: "center",
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.5,
    color: "#111111",
    fontFamily: Fonts.bold,
  },
  subtitle: {
    maxWidth: 360,
    textAlign: "center",
    fontSize: 14,
    lineHeight: 21,
    color: "#777777",
    fontFamily: Fonts.regular,
  },
  paymentNotice: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 12,
    padding: 12,
    borderRadius: 14,
    backgroundColor: "#EAF4FA",
  },
  paymentNoticeMuted: {
    backgroundColor: "#F2F2F2",
  },
  paymentNoticeIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF",
  },
  paymentNoticeText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
    color: "#445B69",
    fontFamily: Fonts.medium,
  },
  paymentNoticeTextMuted: {
    color: "#666666",
  },
  checkButton: {
    marginLeft: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: "rgba(0,119,190,0.10)",
  },
  checkButtonText: {
    fontSize: 11,
    color: accentColour,
    fontFamily: Fonts.semiBold,
  },
  loading: {
    minHeight: 260,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  loadingText: {
    fontSize: 13,
    color: "#777777",
    fontFamily: Fonts.medium,
  },
  errorCard: {
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 28,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#EEEEEE",
  },
  errorIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F2F2F2",
  },
  errorTitle: {
    fontSize: 17,
    color: "#111111",
    fontFamily: Fonts.bold,
  },
  errorText: {
    textAlign: "center",
    fontSize: 13,
    lineHeight: 19,
    color: "#777777",
    fontFamily: Fonts.regular,
  },
  retry: {
    marginTop: 6,
    height: 44,
    paddingHorizontal: 18,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#111111",
  },
  retryText: {
    fontSize: 13,
    color: "#FFFFFF",
    fontFamily: Fonts.bold,
  },
  planCard: {
    gap: 16,
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#EEEEEE",
    backgroundColor: "#FFFFFF",
  },
  activeCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
    borderRadius: 14,
    backgroundColor: "#EAF4FA",
  },
  activeIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF",
  },
  activeCopy: {
    flex: 1,
    gap: 2,
  },
  activeTitle: {
    fontSize: 13,
    color: "#111111",
    fontFamily: Fonts.bold,
  },
  activeText: {
    fontSize: 12,
    color: "#666666",
    fontFamily: Fonts.regular,
  },
  planHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  planCopy: {
    flex: 1,
    gap: 4,
  },
  planName: {
    fontSize: 20,
    color: "#111111",
    fontFamily: Fonts.bold,
  },
  planDescription: {
    fontSize: 12,
    lineHeight: 18,
    color: "#777777",
    fontFamily: Fonts.regular,
  },
  status: {
    height: 28,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 9,
    borderRadius: 14,
    backgroundColor: "#F2F2F2",
  },
  statusActive: {
    backgroundColor: "#EAF4FA",
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: "#999999",
  },
  statusDotActive: {
    backgroundColor: accentColour,
  },
  statusText: {
    fontSize: 10,
    color: "#777777",
    fontFamily: Fonts.semiBold,
  },
  statusTextActive: {
    color: accentColour,
  },
  priceRow: {
    flexDirection: "row",
    alignItems: "baseline",
  },
  price: {
    fontSize: 38,
    lineHeight: 44,
    letterSpacing: -1,
    color: "#111111",
    fontFamily: Fonts.bold,
  },
  pricePeriod: {
    fontSize: 12,
    color: "#888888",
    fontFamily: Fonts.regular,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: "#EEEEEE",
  },
  featuresTitle: {
    fontSize: 14,
    color: "#111111",
    fontFamily: Fonts.semiBold,
  },
  features: {
    gap: 10,
  },
  featureRow: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 10,
    borderRadius: 14,
    backgroundColor: "#F7F9FA",
  },
  featureIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#EAF4FA",
  },
  featureText: {
    flex: 1,
    fontSize: 13,
    color: "#333333",
    fontFamily: Fonts.medium,
  },
  primary: {
    height: 54,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingLeft: 20,
    paddingRight: 8,
    borderRadius: 27,
    backgroundColor: accentColour,
  },
  primaryText: {
    fontSize: 15,
    color: "#FFFFFF",
    fontFamily: Fonts.bold,
  },
  primaryIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.18)",
  },
  secureText: {
    textAlign: "center",
    fontSize: 11,
    color: "#999999",
    fontFamily: Fonts.regular,
  },
  paymentError: {
    textAlign: "center",
    fontSize: 12,
    lineHeight: 18,
    color: "#D14343",
    fontFamily: Fonts.medium,
  },
  helpCard: {
    minHeight: 64,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginTop: 12,
    paddingHorizontal: 12,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#EEEEEE",
  },
  helpIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F2F2F2",
  },
  helpCopy: {
    flex: 1,
    gap: 2,
  },
  helpTitle: {
    fontSize: 13,
    color: "#222222",
    fontFamily: Fonts.semiBold,
  },
  helpText: {
    fontSize: 12,
    color: "#888888",
    fontFamily: Fonts.regular,
  },
  pressed: {
    opacity: 0.72,
  },
  disabled: {
    opacity: 0.55,
  },
});
