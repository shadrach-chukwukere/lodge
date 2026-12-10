
import { createClient } from "npm:@supabase/supabase-js@2";

const jsonResponse = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });

function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;

  let result = 0;

  for (let i = 0; i < a.length; i++) {
    result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }

  return result === 0;
}

function getSecretKey() {
  const keys = Deno.env.get("SUPABASE_SECRET_KEYS");

  if (keys) return JSON.parse(keys).default;

  return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
}

Deno.serve(async (req) => {
  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  try {
    const webhookSecret = Deno.env.get("FLW_SECRET_HASH");
    const signature = req.headers.get("verif-hash");

    if (
      !webhookSecret ||
      !signature ||
      !safeEqual(signature, webhookSecret)
    ) {
      return jsonResponse({ error: "Invalid webhook signature" }, 401);
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = getSecretKey();
    const flutterwaveSecret = Deno.env.get("FLW_SECRET_KEY");

    if (!supabaseUrl || !serviceRoleKey || !flutterwaveSecret) {
      throw new Error("Webhook service is not configured.");
    }

    const payload = await req.json();

    if (payload.event !== "charge.completed" || !payload.data?.id) {
      return jsonResponse({ received: true });
    }

    const transactionId = String(payload.data.id);

    // Always verify the transaction directly with Flutterwave.
    const verificationResponse = await fetch(
      `https://api.flutterwave.com/v3/transactions/${encodeURIComponent(transactionId)}/verify`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${flutterwaveSecret}`,
          Accept: "application/json",
        },
      }
    );

    if (!verificationResponse.ok) {
      console.error(
        "Flutterwave verification request failed:",
        await verificationResponse.text()
      );

      return jsonResponse({ error: "Verification temporarily failed" }, 500);
    }

    const verification = await verificationResponse.json();

    if (verification.status !== "success" || !verification.data) {
      return jsonResponse({ error: "Transaction verification failed" }, 500);
    }

    const transaction = verification.data;

    if (
      transaction.status !== "successful" ||
      !transaction.tx_ref ||
      !transaction.id
    ) {
      return jsonResponse({ received: true });
    }

    const supabaseAdmin = createClient(
      supabaseUrl,
      serviceRoleKey,
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      }
    );

    const { data: payment, error: paymentError } =
      await supabaseAdmin
        .from("subscription_payments")
        .select("id, tx_ref, amount, currency, status")
        .eq("tx_ref", transaction.tx_ref)
        .maybeSingle();

    if (paymentError) {
      console.error("Payment lookup failed:", paymentError);
      return jsonResponse({ error: "Payment lookup failed" }, 500);
    }

    if (!payment) {
      // Unknown references must never be treated as successful payments.
      return jsonResponse({ received: true });
    }

    if (payment.status === "successful") {
      return jsonResponse({ received: true, alreadyProcessed: true });
    }

    const matches =
      Number(transaction.amount) === Number(payment.amount) &&
      String(transaction.currency).toUpperCase() ===
        String(payment.currency).toUpperCase() &&
      String(transaction.tx_ref) === payment.tx_ref &&
      String(transaction.id) === transactionId;

    if (!matches) {
      console.error("Webhook transaction mismatch:", {
        txRef: transaction.tx_ref,
        transactionId,
      });

      return jsonResponse({ error: "Transaction mismatch" }, 400);
    }

    const { data: updatedPayments, error: updateError } =
      await supabaseAdmin
        .from("subscription_payments")
        .update({
          status: "successful",
          flutterwave_transaction_id: transactionId,
          updated_at: new Date().toISOString(),
        })
        .eq("id", payment.id)
        .eq("status", "pending")
        .select("id");

    if (updateError) {
      console.error("Payment update failed:", updateError);
      return jsonResponse({ error: "Payment update failed" }, 500);
    }

    return jsonResponse({
      received: true,
      processed: Boolean(updatedPayments?.length),
    });
  } catch (error) {
    console.error("Flutterwave webhook error:", error);

    return jsonResponse({ error: "Webhook processing failed" }, 500);
  }
});
