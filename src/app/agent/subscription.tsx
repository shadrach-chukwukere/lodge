import { supabase } from "@/lib/supabase";
import { fetchMyAgentEntitlement, reconcileExpiredEntitlement, type AgentEntitlement } from "@/lib/entitlements";
import { router } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useCallback, useEffect, useState } from "react";
import {
    ActivityIndicator,
    Pressable,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from "react-native";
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

const formatPrice = (amount: number) =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(amount);

export default function SubscriptionScreen() {
  const [plan, setPlan] = useState<SubscriptionPlan | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState("");
  const [entitlement, setEntitlement] = useState<AgentEntitlement | null>(null);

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

  useEffect(() => {
    const load = async () => {
      await fetchPlan();
      setLoading(false);
    };

    load();
  }, [fetchPlan]);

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

      const { data, error: paymentError } = await supabase.functions.invoke(
        "create-payment",
        {
          body: {
            planId: plan.id,
          },
        },
      );

      if (paymentError) throw paymentError;

      if (!data?.checkoutUrl || !data?.txRef) {
        throw new Error("Unable to initialize payment.");
      }

      const result = await WebBrowser.openBrowserAsync(data.checkoutUrl);

      if (result.type === "cancel") {
        return;
      }

      await fetchPlan();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to initialize payment. Please try again.",
      );
    } finally {
      setPaying(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <View style={styles.header}>
          <Pressable
            onPress={() => router.back()}
            style={styles.backButton}
            hitSlop={12}
          >
            <Text style={styles.backText}>‹</Text>
          </Pressable>

          <Text style={styles.headerTitle}>Subscription</Text>

          <View style={styles.headerSpacer} />
        </View>

        <View style={styles.intro}>
          <View style={styles.label}>
            <View style={styles.labelDot} />
            <Text style={styles.labelText}>AGENT MEMBERSHIP</Text>
          </View>

          <Text style={styles.title}>Grow your reach on Haven.</Text>

          <Text style={styles.subtitle}>
            Get your properties in front of students searching for their next
            home.
          </Text>
        </View>

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#111111" />
            <Text style={styles.loadingText}>Loading subscription...</Text>
          </View>
        ) : error && !plan ? (
          <View style={styles.errorCard}>
            <Text style={styles.errorTitle}>Something went wrong</Text>
            <Text style={styles.errorText}>{error}</Text>

            <Pressable style={styles.retryButton} onPress={onRefresh}>
              <Text style={styles.retryText}>Try again</Text>
            </Pressable>
          </View>
        ) : plan ? (
          <View style={styles.planCard}>
            <View style={styles.planTop}>
              <View style={styles.planInfo}>
                <Text style={styles.planName}>{plan.name}</Text>
                <Text style={styles.planDescription}>
                  {plan.description || "Your membership plan for Haven agents."}
                </Text>
              </View>

              <View style={styles.planBadge}>
                <Text style={styles.planBadgeText}>
                  {entitlement?.status === "active" ? "ACTIVE" : "AVAILABLE"}
                </Text>
              </View>
            </View>

            <View style={styles.priceContainer}>
              <Text style={styles.price}>{formatPrice(plan.price_ngn)}</Text>
              <Text style={styles.priceCaption}>
                {plan.billing_period
                  ? `per ${plan.billing_period}`
                  : "Current subscription price"}
              </Text>
              {entitlement?.status === "active" && entitlement.expires_at ? (
                <Text style={styles.entitlementText}>
                  Active until{" "}
                  {new Date(entitlement.expires_at).toLocaleDateString()}
                </Text>
              ) : null}
            </View>

            <View style={styles.separator} />

            <Text style={styles.featuresTitle}>What&apos;s included</Text>

            <View style={styles.features}>
              {plan.features.map((feature, index) => (
                <View key={`${index}-${feature}`} style={styles.featureRow}>
                  <View style={styles.checkCircle}>
                    <Text style={styles.check}>✓</Text>
                  </View>

                  <Text style={styles.featureText}>{feature}</Text>
                </View>
              ))}
            </View>

            <Pressable
              style={({ pressed }) => [
                styles.subscribeButton,
                pressed && styles.buttonPressed,
                paying && styles.buttonDisabled,
              ]}
              onPress={handleSubscribe}
              disabled={paying}
            >
              {paying ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <>
                  <Text style={styles.subscribeText}>
                    {entitlement?.status === "active"
                      ? "Renew membership"
                      : "Continue to payment"}
                  </Text>
                  <Text style={styles.buttonArrow}>→</Text>
                </>
              )}
            </Pressable>

            <Text style={styles.secureText}>
              Payments are securely processed by Flutterwave.
            </Text>

            {error ? <Text style={styles.paymentError}>{error}</Text> : null}
          </View>
        ) : null}

        <View style={styles.footer}>
          <Text style={styles.footerTitle}>Need help?</Text>
          <Text style={styles.footerText}>
            Contact the Haven team if you have questions about your
            subscription.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  content: {
    paddingHorizontal: 22,
    paddingBottom: 36,
  },
  header: {
    height: 54,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: "center",
  },
  backText: {
    fontFamily: "SpaceGrotesk-Medium",
    fontSize: 36,
    color: "#111111",
    lineHeight: 40,
  },
  headerTitle: {
    fontFamily: "SpaceGrotesk-SemiBold",
    fontSize: 17,
    color: "#111111",
  },
  headerSpacer: {
    width: 40,
  },
  intro: {
    marginTop: 35,
    marginBottom: 28,
  },
  label: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 8,
    marginBottom: 17,
  },
  labelDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#00A652",
  },
  labelText: {
    fontFamily: "SpaceGrotesk-SemiBold",
    fontSize: 11,
    letterSpacing: 1,
    color: "#666666",
  },
  title: {
    fontFamily: "SpaceGrotesk-Bold",
    fontSize: 32,
    lineHeight: 39,
    letterSpacing: -1.2,
    color: "#111111",
  },
  subtitle: {
    fontFamily: "SpaceGrotesk-Regular",
    fontSize: 15,
    lineHeight: 23,
    color: "#777777",
    marginTop: 12,
    maxWidth: 310,
  },
  loadingContainer: {
    minHeight: 280,
    justifyContent: "center",
    alignItems: "center",
    gap: 14,
  },
  loadingText: {
    fontFamily: "SpaceGrotesk-Medium",
    fontSize: 14,
    color: "#777777",
  },
  planCard: {
    borderWidth: 1,
    borderColor: "#E9E9E9",
    borderRadius: 22,
    padding: 21,
    backgroundColor: "#FFFFFF",
  },
  planTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 12,
  },
  planInfo: {
    flex: 1,
  },
  planName: {
    fontFamily: "SpaceGrotesk-Bold",
    fontSize: 21,
    color: "#111111",
  },
  planDescription: {
    fontFamily: "SpaceGrotesk-Regular",
    fontSize: 13,
    lineHeight: 20,
    color: "#777777",
    marginTop: 7,
  },
  planBadge: {
    backgroundColor: "#EAF8F0",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
  },
  planBadgeText: {
    fontFamily: "SpaceGrotesk-SemiBold",
    fontSize: 9,
    letterSpacing: 0.5,
    color: "#008A45",
  },
  priceContainer: {
    marginTop: 28,
    marginBottom: 25,
  },
  price: {
    fontFamily: "SpaceGrotesk-Bold",
    fontSize: 43,
    letterSpacing: -1.5,
    color: "#111111",
  },
  priceCaption: {
    fontFamily: "SpaceGrotesk-Regular",
    fontSize: 12,
    color: "#888888",
    marginTop: 3,
  },
  entitlementText: {
    fontFamily: "SpaceGrotesk-Medium",
    fontSize: 12,
    color: "#008A45",
    marginTop: 6,
  },
  separator: {
    height: 1,
    backgroundColor: "#EEEEEE",
    marginBottom: 22,
  },
  featuresTitle: {
    fontFamily: "SpaceGrotesk-SemiBold",
    fontSize: 14,
    color: "#111111",
    marginBottom: 17,
  },
  features: {
    gap: 15,
  },
  featureRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
  },
  checkCircle: {
    width: 21,
    height: 21,
    borderRadius: 11,
    backgroundColor: "#EAF8F0",
    alignItems: "center",
    justifyContent: "center",
  },
  check: {
    fontFamily: "SpaceGrotesk-Bold",
    fontSize: 12,
    color: "#008A45",
  },
  featureText: {
    flex: 1,
    fontFamily: "SpaceGrotesk-Medium",
    fontSize: 13,
    color: "#444444",
  },
  subscribeButton: {
    height: 55,
    backgroundColor: "#111111",
    borderRadius: 13,
    marginTop: 30,
    paddingHorizontal: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  buttonPressed: {
    opacity: 0.8,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  subscribeText: {
    fontFamily: "SpaceGrotesk-SemiBold",
    fontSize: 14,
    color: "#FFFFFF",
  },
  buttonArrow: {
    fontFamily: "SpaceGrotesk-Medium",
    fontSize: 22,
    color: "#FFFFFF",
  },
  secureText: {
    fontFamily: "SpaceGrotesk-Regular",
    fontSize: 11,
    color: "#999999",
    textAlign: "center",
    marginTop: 15,
  },
  errorCard: {
    borderWidth: 1,
    borderColor: "#EEEEEE",
    borderRadius: 18,
    padding: 22,
    marginTop: 10,
  },
  errorTitle: {
    fontFamily: "SpaceGrotesk-SemiBold",
    fontSize: 17,
    color: "#111111",
  },
  errorText: {
    fontFamily: "SpaceGrotesk-Regular",
    fontSize: 13,
    lineHeight: 20,
    color: "#777777",
    marginTop: 7,
  },
  retryButton: {
    alignSelf: "flex-start",
    marginTop: 17,
    paddingVertical: 9,
    paddingHorizontal: 16,
    backgroundColor: "#111111",
    borderRadius: 9,
  },
  retryText: {
    fontFamily: "SpaceGrotesk-SemiBold",
    fontSize: 12,
    color: "#FFFFFF",
  },
  footer: {
    marginTop: 32,
    paddingHorizontal: 3,
  },
  footerTitle: {
    fontFamily: "SpaceGrotesk-SemiBold",
    fontSize: 14,
    color: "#333333",
  },
  footerText: {
    fontFamily: "SpaceGrotesk-Regular",
    fontSize: 12,
    lineHeight: 19,
    color: "#888888",
    marginTop: 6,
  },
  paymentError: {
    fontFamily: "SpaceGrotesk-Medium",
    fontSize: 12,
    color: "#D14343",
    textAlign: "center",
    marginTop: 12,
  },
});
