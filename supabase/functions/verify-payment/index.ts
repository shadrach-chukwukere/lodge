
import { createClient } from "npm:@supabase/supabase-js@2";

const RATE_LIMIT_MS = 3000; // max one verification per tx_ref per 3s

const SITE_URL =
  Deno.env.get("SITE_URL") ?? "https://haven-app-eight.vercel.app";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
};

const jsonResponse = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    },
  });

const getSecretKey = () => {
  const keys = Deno.env.get("SUPABASE_SECRET_KEYS");
  if (keys) return JSON.parse(keys).default;
  return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
};

const redirectToReturn = (status: string, txRef?: string) => {
  const url = new URL(`${SITE_URL}/payment/return`);
  url.searchParams.set("status", status);
  if (txRef) url.searchParams.set("tx_ref", txRef);
  return new Response(null, {
    status: 302,
    headers: {
      Location: url.toString(),
      "Cache-Control": "no-store",
    },
  });
};

const rateLimitKey = (txRef: string) => `rate_limit:${txRef}`;

Deno.serve(async (req) => {
  if (req.method !== "GET") {
    return redirectToReturn("failed");
  }

  const url = new URL(req.url);
  const txRef = url.searchParams.get("tx_ref");
  const format = url.searchParams.get("format");
  const isJson = format === "json";

  if (!txRef || !/^FUTO_[0-9a-f-]{36}$/i.test(txRef)) {
    if (isJson) {
      return jsonResponse({ error: "invalid tx_ref", verified: false }, 400);
    }
    return redirectToReturn("failed");
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = getSecretKey();
    const flutterwaveSecret = Deno.env.get("FLW_SECRET_KEY");

    if (!supabaseUrl || !serviceRoleKey || !flutterwaveSecret) {
      if (isJson) {
        return jsonResponse(
          { error: "Payment verification is not configured.", verified: false },
          500,
        );
      }
      return redirectToReturn("failed");
    }

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    // --- Rate limit: skip re-verification within RATE_LIMIT_MS ---
    const { data: limitRow } = await supabaseAdmin
      .from("payment_rate_limits")
      .select("last_verified_at, check_count")
      .eq("tx_ref", txRef)
      .maybeSingle();

    const now = new Date().toISOString();
    const recentlyChecked =
      limitRow &&
      Date.now() - new Date(limitRow.last_verified_at).getTime() <
        RATE_LIMIT_MS;

    if (recentlyChecked) {
      // Return the last-known status without calling Flutterwave again.
      const { data: cached } = await supabaseAdmin
        .from("subscription_payments")
        .select("id, tx_ref, amount, currency, status, flutterwave_transaction_id, updated_at")
        .eq("tx_ref", txRef)
        .single();
      if (isJson) {
        return jsonResponse({
          payment: cached ?? null,
          txRef,
          verified: cached?.status === "successful",
          rateLimited: true,
        });
      }
      return redirectToReturn(cached?.status ?? "failed", txRef);
    }

    await supabaseAdmin
      .from("payment_rate_limits")
      .upsert(
        {
          tx_ref: txRef,
          last_verified_at: now,
          updated_at: now,
        },
        { onConflict: "tx_ref" },
      );

    const { data: payment, error: paymentError } = await supabaseAdmin
      .from("subscription_payments")
      .select("id, tx_ref, amount, currency, status")
      .eq("tx_ref", txRef)
      .single();

    if (paymentError || !payment) {
      if (isJson) {
        return jsonResponse({ error: "payment not found", verified: false }, 404);
      }
      return redirectToReturn("failed");
    }

    // Already confirmed — nothing to do.
    if (payment.status === "successful") {
      if (isJson) {
        return jsonResponse({
          payment,
          txRef: payment.tx_ref,
          verified: true,
          alreadyProcessed: true,
        });
      }
      return redirectToReturn("success", payment.tx_ref);
    }

    // Always verify with Flutterwave before changing state.
    const verificationResponse = await fetch(
      `https://api.flutterwave.com/v3/transactions/verify_by_reference?tx_ref=${encodeURIComponent(txRef)}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${flutterwaveSecret}`,
          Accept: "application/json",
        },
      }
    );

    const verification = await verificationResponse.json();

    if (!verificationResponse.ok) {
      // Transient Flutterwave error — caller should retry.
      console.error("Flutterwave verification request failed:", verification);
      if (isJson) {
        return jsonResponse(
          { error: "verification request failed", verified: false },
          502,
        );
      }
      return redirectToReturn("failed", txRef);
    }

    if (verification.status !== "success") {
      console.error("Flutterwave verification unsuccessful:", verification);
      if (isJson) {
        return jsonResponse(
          { error: "verification unsuccessful", verified: false },
          502,
        );
      }
      return redirectToReturn("failed", txRef);
    }

    const transaction = verification.data;

    const amountsMatch =
      String(transaction?.tx_ref) === payment.tx_ref &&
      String(transaction?.currency).toUpperCase() ===
        payment.currency.toUpperCase() &&
      Number(transaction?.amount) === Number(payment.amount);

    // Still being processed by Flutterwave (e.g. bank transfer pending).
    // Don't flip the row to failed — the webhook or a later retry can confirm it.
    if (transaction?.status !== "successful") {
      const flwStatus = String(transaction?.status ?? "pending");
      if (isJson) {
        return jsonResponse({
          verified: false,
          status: flwStatus,
          payment: { ...payment, status: flwStatus },
          txRef,
          error: "Payment is still being processed.",
        });
      }
      return redirectToReturn(flwStatus === "failed" ? "failed" : "pending", txRef);
    }

    if (!amountsMatch) {
      console.error("Payment verification mismatch:", {
        txRef,
        transactionStatus: transaction?.status,
        transactionAmount: transaction?.amount,
        expectedAmount: payment.amount,
        transactionCurrency: transaction?.currency,
        expectedCurrency: payment.currency,
      });
      if (isJson) {
        return jsonResponse(
          { error: "verification mismatch", verified: false },
          400,
        );
      }
      return redirectToReturn("failed", txRef);
    }

    const { error: updateError } = await supabaseAdmin
      .from("subscription_payments")
      .update({
        status: "successful",
        flutterwave_transaction_id: String(transaction.id),
        updated_at: new Date().toISOString(),
      })
      .eq("tx_ref", txRef)
      .eq("status", "pending");

    if (updateError) {
      console.error("Payment update failed:", updateError);
      throw new Error("Could not update payment status.");
    }

    const updated = {
      ...payment,
      status: "successful" as const,
      flutterwave_transaction_id: String(transaction.id),
    };

    if (isJson) {
      return jsonResponse({
        payment: updated,
        txRef: payment.tx_ref,
        verified: true,
        alreadyProcessed: false,
      });
    }

    return redirectToReturn("success", txRef);
  } catch (error) {
    console.error("Verify payment error:", error);

    if (isJson) {
      return jsonResponse(
        { error: "verification error", verified: false },
        500,
      );
    }
    const safeTxRef =
      txRef && /^FUTO_[0-9a-f-]{36}$/i.test(txRef) ? txRef : undefined;
    return redirectToReturn("failed", safeTxRef);
  }
});
