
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

// Public rows owned by a user that must be removed before the auth user is
// deleted. Deletes are ordered so child rows go first.
const OWNED_TABLES = [
  "notifications",
  "saved_lodges",
  "lodge_media",
  "lodges",
  "agent_entitlements",
  "subscription_payments",
  "profiles",
];

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const publishableKey = getPublishableKey();
    const serviceRoleKey = getSecretKey();

    if (!supabaseUrl || !publishableKey || !serviceRoleKey) {
      return jsonResponse({ error: "Account deletion is not configured." }, 500);
    }

    const authorization = req.headers.get("Authorization");
    if (!authorization?.startsWith("Bearer ")) {
      return jsonResponse({ error: "Authentication required." }, 401);
    }
    const token = authorization.replace("Bearer ", "");

    // Verify the caller's session.
    const supabaseAuth = createClient(supabaseUrl, publishableKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const {
      data: { user },
      error: authError,
    } = await supabaseAuth.auth.getUser(token);
    if (authError || !user) {
      return jsonResponse({ error: "Invalid user session." }, 401);
    }
    const userId = user.id;

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    // Delete all public rows owned by the user. Service role bypasses RLS.
    for (const table of OWNED_TABLES) {
      const { error } = await supabaseAdmin.from(table).delete().eq("user_id", userId);
      if (error) {
        console.error(`Delete ${table} failed:`, error);
        // Continue rather than aborting one table on a transient error.
      }
    }

    // Delete the auth account itself (requires service_role).
    const { error: deleteError } = await supabaseAdmin.auth.admin.deleteUser(
      userId,
    );
    if (deleteError) {
      console.error("Auth deleteUser failed:", deleteError);
      return jsonResponse(
        { error: "Could not delete your account. Please try again." },
        500,
      );
    }

    return jsonResponse({ success: true, userId });
  } catch (error) {
    console.error("Delete account error:", error);
    return jsonResponse(
      { error: error instanceof Error ? error.message : "Account deletion failed." },
      500,
    );
  }
});
