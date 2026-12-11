
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const jsonResponse = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
    },
  });

const RATE_LIMIT_MS = 60_000; // max one new checkout per user per minute
const REUSE_WINDOW_MS = 10 * 60 * 1000; // reuse a pending checkout for 10 min

const getSecretKey = () => {
  const keys = Deno.env.get("SUPABASE_SECRET_KEYS");
  if (keys) return JSON.parse(keys).default;
  return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
};

const getPublishableKey = () => {
  const keys = Deno.env.get("SUPABASE_PUBLISHABLE_KEYS");
  if (keys) return JSON.parse(keys).default;
  return Deno.env.get("SUPABASE_ANON_KEY");
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const flutterwaveSecret = Deno.env.get("FLW_SECRET_KEY");
    const publishableKey = getPublishableKey();
    const serviceRoleKey = getSecretKey();

    if (
      !supabaseUrl ||
      !flutterwaveSecret ||
      !publishableKey ||
      !serviceRoleKey
    ) {
      throw new Error("Payment service is not configured.");
    }

    const redirectUrl = new URL(
      "/functions/v1/verify-payment?format=json",
      supabaseUrl,
    ).toString();

    const authorization = req.headers.get("Authorization");

    if (!authorization?.startsWith("Bearer ")) {
      return jsonResponse({ error: "Authentication required." }, 401);
    }

    const token = authorization.replace("Bearer ", "");

    const supabaseAuth = createClient(supabaseUrl, publishableKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    const {
      data: { user },
      error: authError,
    } = await supabaseAuth.auth.getUser(token);

    if (authError || !user) {
      return jsonResponse({ error: "Invalid user session." }, 401);
    }

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    const body = await req.json();
    const planId = body.planId;

    if (
      typeof planId !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        planId,
      )
    ) {
      return jsonResponse({ error: "Invalid subscription plan." }, 400);
    }

    const { data: plan, error: planError } = await supabaseAdmin
      .from("subscription_plans")
      .select("id, name, price_ngn, currency, billing_period, is_active")
      .eq("id", planId)
      .eq("is_active", true)
      .single();

    if (planError || !plan) {
      return jsonResponse(
        { error: "Subscription plan not found." },
        404,
      );
    }

    const amount = Number(plan.price_ngn);
    const currency = String(plan.currency).toUpperCase();

    if (
      !Number.isSafeInteger(amount) ||
      amount <= 0 ||
      currency !== "NGN"
    ) {
      return jsonResponse(
        { error: "Invalid subscription pricing configuration." },
        400,
      );
    }

    if (!user.email) {
      return jsonResponse(
        { error: "Your account needs an email address to make payment." },
        400,
      );
    }

    // --- Rate limit: one new checkout per user per minute ---
    const now = new Date().toISOString();
    const minuteAgo = new Date(Date.now() - RATE_LIMIT_MS).toISOString();
    const { data: recent } = await supabaseAdmin
      .from("subscription_payments")
      .select("id")
      .eq("user_id", user.id)
      .gte("created_at", minuteAgo)
      .maybeSingle();

    if (recent) {
      return jsonResponse(
        { error: "A payment was started recently. Please try again shortly." },
        429,
      );
    }

    // --- Idempotency: reuse an existing pending checkout (<10 min old) ---
    const tenMinAgo = new Date(Date.now() - REUSE_WINDOW_MS).toISOString();
    const { data: existing } = await supabaseAdmin
      .from("subscription_payments")
      .select("id, tx_ref, checkout_url, status, amount, currency, created_at")
      .eq("user_id", user.id)
      .eq("plan_id", plan.id)
      .eq("status", "pending")
      .gte("created_at", tenMinAgo)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (existing?.checkout_url) {
      return jsonResponse({
        success: true,
        checkoutUrl: existing.checkout_url,
        txRef: existing.tx_ref,
        amount: existing.amount,
        currency: existing.currency,
        reused: true,
      });
    }

    const txRef = `FUTO_${crypto.randomUUID()}`;

    const { error: insertError } = await supabaseAdmin
      .from("subscription_payments")
      .insert({
        user_id: user.id,
        plan_id: plan.id,
        tx_ref: txRef,
        amount,
        currency,
        status: "pending",
      });

    if (insertError) {
      console.error("Payment record creation failed:", insertError);
      throw new Error("Could not create payment record.");
    }

    const customerName =
      user.user_metadata?.full_name ||
      user.user_metadata?.name ||
      user.email.split("@")[0];

    const customerPhone =
      user.phone ||
      user.user_metadata?.phone ||
      undefined;

    const flutterwaveResponse = await fetch(
      "https://api.flutterwave.com/v3/payments",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${flutterwaveSecret}`,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          tx_ref: txRef,
          amount,
          currency,
          redirect_url: redirectUrl,
          customer: {
            email: user.email,
            name: customerName,
            ...(customerPhone ? { phone_number: customerPhone } : {}),
          },
          customizations: {
            title: "Haven",
            description: plan.name,
          },
        }),
      }
    );

    const flutterwaveData = await flutterwaveResponse.json();

    if (
      !flutterwaveResponse.ok ||
      flutterwaveData.status !== "success" ||
      !flutterwaveData.data?.link
    ) {
      console.error("Flutterwave initialization failed:", flutterwaveData);

      await supabaseAdmin
        .from("subscription_payments")
        .update({
          status: "failed",
          updated_at: new Date().toISOString(),
        })
        .eq("tx_ref", txRef);

      throw new Error("Flutterwave could not initialize your payment.");
    }

    const checkoutUrl = flutterwaveData.data.link;

    const { error: updateError } = await supabaseAdmin
      .from("subscription_payments")
      .update({
        checkout_url: checkoutUrl,
        updated_at: new Date().toISOString(),
      })
      .eq("tx_ref", txRef);

    if (updateError) {
      console.error("Checkout URL save failed:", updateError);
      throw new Error("Could not save payment details.");
    }

    return jsonResponse({
      success: true,
      checkoutUrl,
      txRef,
      amount,
      currency,
      reused: false,
    });
  } catch (error) {
    console.error("Create payment error:", error);

    return jsonResponse(
      {
        error:
          error instanceof Error
            ? error.message
            : "Unable to initialize payment.",
      },
      500,
    );
  }
});
