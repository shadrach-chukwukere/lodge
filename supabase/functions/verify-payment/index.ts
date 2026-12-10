
import { createClient } from "npm:@supabase/supabase-js@2";

const appLink = (paymentStatus: "success" | "cancelled" | "failed", txRef?: string) => {
  const scheme = Deno.env.get("HAVEN_APP_SCHEME")?.trim() || "haven";
  const params = new URLSearchParams({ payment: paymentStatus });
  if (txRef) params.set("tx_ref", txRef);
  return `${scheme}://agent/subscription?${params.toString()}`;
};

const htmlResponse = (
  message: string,
  status = 200,
  returnToApp?: string,
) =>
  new Response(
    `<!DOCTYPE html>
    <html>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>FUTO Payment</title>
        ${returnToApp ? `<meta http-equiv="refresh" content="0;url=${returnToApp}" />` : ""}
      </head>
      <body style="font-family:Arial,sans-serif;text-align:center;padding:60px 20px">
        <h2>FUTO Payment</h2>
        <p>${message}</p>
        ${returnToApp
          ? `<p><a href="${returnToApp}">Tap here to return to Haven</a></p>
             <script>
               window.location.replace(${JSON.stringify(returnToApp)});
             </script>`
          : "<p>You can close this page and return to the Haven app.</p>"}
      </body>
    </html>`,
    {
      status,
      headers: { "Content-Type": "text/html; charset=utf-8" },
    }
  );

const getSecretKey = () => {
  const keys = Deno.env.get("SUPABASE_SECRET_KEYS");

  if (keys) return JSON.parse(keys).default;

  return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
};

Deno.serve(async (req) => {
  if (req.method !== "GET") {
    return htmlResponse("Invalid request.", 405);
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
      return htmlResponse("Invalid payment reference.", 400);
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
      return htmlResponse("Payment record not found.", 404);
    }

    // Do not process a payment that has already been confirmed.
    if (payment.status === "successful") {
      return htmlResponse(
        "Your payment has already been confirmed.",
        200,
        appLink("success", txRef),
      );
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

      return htmlResponse(
        "You cancelled the payment.",
        200,
        appLink("cancelled", txRef),
      );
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
      return htmlResponse(
        "We could not verify your payment. Please contact support."
      );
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

      return htmlResponse(
        "Payment is not confirmed. Please contact support if you were charged."
      );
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

    return htmlResponse(
      "Payment verified successfully. Thank you!",
      200,
      appLink("success", txRef),
    );
  } catch (error) {
    console.error("Verify payment error:", error);

    return htmlResponse(
      "Something went wrong while verifying your payment. Please contact support.",
      500
    );
  }
});
