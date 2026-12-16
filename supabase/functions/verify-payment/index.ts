import { createClient } from "npm:@supabase/supabase-js@2";

const SITE_URL =
  Deno.env.get("SITE_URL") ?? "https://haven-app-eight.vercel.app";

const getSecretKey = () => {
  const keys = Deno.env.get("SUPABASE_SECRET_KEYS");

  if (keys) {
    return JSON.parse(keys).default;
  }

  return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
};

const wantsJson = (req: Request) =>
  new URL(req.url).searchParams.get("format") === "json";

const respond = (
  req: Request,
  status: "success" | "pending" | "failed",
  txRef?: string,
) => {
  if (wantsJson(req)) {
    const paymentStatus = status === "success" ? "successful" : status;

    return Response.json(
      {
        verified: status === "success",
        status: paymentStatus,
        payment: {
          status: paymentStatus,
        },
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  }

  const url = new URL("/payment/return", SITE_URL);

  url.searchParams.set("status", status);

  if (txRef) {
    url.searchParams.set("tx_ref", txRef);
  }

  return new Response(null, {
    status: 302,
    headers: {
      Location: url.toString(),
      "Cache-Control": "no-store",
    },
  });
};

Deno.serve(async (req) => {
  if (req.method !== "GET") {
    return respond(req, "failed");
  }

  const url = new URL(req.url);
  const txRef = url.searchParams.get("tx_ref");

  if (!txRef || !/^FUTO_[0-9a-f-]{36}$/i.test(txRef)) {
    return respond(req, "failed");
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = getSecretKey();
    const flutterwaveSecret = Deno.env.get("FLW_SECRET_KEY");

    if (!supabaseUrl || !serviceRoleKey || !flutterwaveSecret) {
      console.error("Payment verification environment variables are missing.");

      return respond(req, "failed", txRef);
    }

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    const { data: payment, error: paymentError } = await supabaseAdmin
      .from("subscription_payments")
      .select("id, tx_ref, amount, currency, status")
      .eq("tx_ref", txRef)
      .single();

    if (paymentError || !payment) {
      console.error("Payment not found:", paymentError);

      return respond(req, "failed", txRef);
    }

    // Already confirmed.
    if (payment.status === "successful") {
      return respond(req, "success", payment.tx_ref);
    }

    // Do not reprocess payments already marked as failed.
    if (payment.status === "failed" || payment.status === "cancelled") {
      return respond(req, "failed", txRef);
    }

    // Verify directly with Flutterwave.
    const verificationResponse = await fetch(
      `https://api.flutterwave.com/v3/transactions/verify_by_reference?tx_ref=${encodeURIComponent(txRef)}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${flutterwaveSecret}`,
          Accept: "application/json",
        },
        signal: AbortSignal.timeout(15000),
      },
    );

    const verification = await verificationResponse.json();

    if (!verificationResponse.ok || verification.status !== "success") {
      console.error("Flutterwave verification failed:", verification);

      return respond(req, "pending", txRef);
    }

    const transaction = verification.data;

    // Validate transaction details before updating the database.
    const amountsMatch =
      String(transaction?.tx_ref) === payment.tx_ref &&
      String(transaction?.currency).toUpperCase() ===
        String(payment.currency).toUpperCase() &&
      Number(transaction?.amount) === Number(payment.amount);

    if (!amountsMatch) {
      console.error("Payment verification mismatch:", {
        txRef,
        transactionAmount: transaction?.amount,
        expectedAmount: payment.amount,
        transactionCurrency: transaction?.currency,
        expectedCurrency: payment.currency,
      });

      return respond(req, "failed", txRef);
    }

    // Payment is not yet successful.
    if (transaction?.status !== "successful") {
      const status = String(transaction?.status ?? "pending");

      return respond(req, status === "failed" ? "failed" : "pending", txRef);
    }

    // Update only pending payments.
    const { data: updatedPayment, error: updateError } = await supabaseAdmin
      .from("subscription_payments")
      .update({
        status: "successful",
        flutterwave_transaction_id: String(transaction.id),
        updated_at: new Date().toISOString(),
      })
      .eq("tx_ref", txRef)
      .eq("status", "pending")
      .select("id, status")
      .maybeSingle();

    if (updateError) {
      console.error("Payment update failed:", updateError);

      throw new Error("Could not update payment status.");
    }

    // Handle concurrent webhook/callback updates.
    if (!updatedPayment) {
      const { data: latestPayment, error: latestError } = await supabaseAdmin
        .from("subscription_payments")
        .select("status")
        .eq("tx_ref", txRef)
        .single();

      if (latestError || latestPayment?.status !== "successful") {
        throw new Error("Payment status could not be confirmed.");
      }
    }

    // The database trigger activates the agent entitlement.
    return respond(req, "success", txRef);
  } catch (error) {
    console.error("Verify payment error:", error);

    return respond(req, "pending", txRef);
  }
});
