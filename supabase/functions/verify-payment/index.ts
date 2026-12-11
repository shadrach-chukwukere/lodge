
import { createClient } from "npm:@supabase/supabase-js@2";

const appLink = (paymentStatus: "success" | "cancelled" | "failed", txRef?: string) => {
  const params = new URLSearchParams({ payment: paymentStatus });
  if (txRef) params.set("tx_ref", txRef);
  return `haven://agent/subscription?${params.toString()}`;
};

const redirectToApp = (
  paymentStatus: "success" | "cancelled" | "failed",
  txRef?: string,
) =>
  new Response(null, {
    status: 302,
    headers: {
      Location: appLink(paymentStatus, txRef),
      "Cache-Control": "no-store",
    },
  });

const getSecretKey = () => {
  const keys = Deno.env.get("SUPABASE_SECRET_KEYS");

  if (keys) return JSON.parse(keys).default;

  return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
};

Deno.serve(async (req) => {
  if (req.method !== "GET") {
    return redirectToApp("failed");
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = getSecretKey();
    const flutterwaveSecret = Deno.env.get("FLW_SECRET_KEY");

    if (!supabaseUrl || !serviceRoleKey || !flutterwaveSecret) {
      throw new Error("Payment verification is not configured.");
    }

    const url = new URL(req.url);

    const txRef = url.searchParams.get("tx_ref");
    const redirectStatus = url.searchParams.get("status");

    if (!txRef || !/^FUTO_[0-9a-f-]{36}$/i.test(txRef)) {
      return redirectToApp("failed");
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
        .eq("tx_ref", txRef)
        .single();

    if (paymentError || !payment) {
      return redirectToApp("failed", txRef);
    }

    // Do not process a payment that has already been confirmed.
    if (payment.status === "successful") {
      return redirectToApp("success", txRef);
    }

    if (redirectStatus === "cancelled") {
      await supabaseAdmin
        .from("subscription_payments")
        .update({
          status: "cancelled",
          updated_at: new Date().toISOString(),
        })
        .eq("tx_ref", txRef)
        .eq("status", "pending");

      return redirectToApp("cancelled", txRef);
    }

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

    if (!verificationResponse.ok || verification.status !== "success") {
      console.error("Flutterwave verification failed:", verification);
      return redirectToApp("failed", txRef);
    }

    const transaction = verification.data;

    const isValid =
      transaction?.status === "successful" &&
      transaction?.tx_ref === payment.tx_ref &&
      String(transaction?.currency).toUpperCase() ===
        payment.currency.toUpperCase() &&
      Number(transaction?.amount) === Number(payment.amount);

    if (!isValid) {
      console.error("Payment verification mismatch:", {
        txRef,
        transactionStatus: transaction?.status,
        transactionAmount: transaction?.amount,
        expectedAmount: payment.amount,
        transactionCurrency: transaction?.currency,
        expectedCurrency: payment.currency,
      });

      return redirectToApp("failed", txRef);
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

    return redirectToApp("success", txRef);
  } catch (error) {
    console.error("Verify payment error:", error);

    const txRef = new URL(req.url).searchParams.get("tx_ref");
    return redirectToApp(
      "failed",
      txRef && /^FUTO_[0-9a-f-]{36}$/i.test(txRef) ? txRef : undefined,
    );
  }
});
