// ============================================================================
// BOXINOW - Publish Route Edge Function
// Handles route creation, order status updates, and Realtime broadcasting
// ============================================================================

import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// ============================================================================
// Types
// ============================================================================

interface RoutePayload {
  order_id: string;
  box_id: string;
  polyline: string;
  waypoints: Array<{ lat: number; lng: number; name?: string }>;
  estimated_duration_min?: number;
  distance_km?: number;
}

interface SupabaseUser {
  id: string;
  email?: string;
}

interface SupabaseProfile {
  id: string;
  role: "admin" | "operator" | "driver";
  full_name: string;
}

// ============================================================================
// CORS Headers
// ============================================================================

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

// ============================================================================
// Main Handler
// ============================================================================

serve(async (req: Request) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    // -----------------------------------------------------------------------
    // 1. Initialize Supabase client with auth
    // -----------------------------------------------------------------------
    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
    const authHeader = req.headers.get("Authorization");

    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: "Missing authorization header" }),
        {
          status: 401,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // Create client with user's JWT for RLS
    const supabase = createClient(supabaseUrl, supabaseKey, {
      global: { headers: { Authorization: authHeader } },
    });

    // -----------------------------------------------------------------------
    // 2. Validate JWT and extract user
    // -----------------------------------------------------------------------
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: "Unauthorized", details: authError?.message }),
        {
          status: 401,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // -----------------------------------------------------------------------
    // 3. Check user role (admin or operator required)
    // -----------------------------------------------------------------------
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (profileError || !profile) {
      return new Response(
        JSON.stringify({ error: "Profile not found", details: profileError?.message }),
        {
          status: 404,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    if (!["admin", "operator"].includes(profile.role)) {
      return new Response(
        JSON.stringify({
          error: "Forbidden",
          message: "Only admin or operator can publish routes",
        }),
        {
          status: 403,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // -----------------------------------------------------------------------
    // 4. Parse and validate request body
    // -----------------------------------------------------------------------
    const payload: RoutePayload = await req.json();

    // Validate required fields
    if (!payload.order_id || !payload.box_id || !payload.polyline) {
      return new Response(
        JSON.stringify({
          error: "Missing required fields",
          required: ["order_id", "box_id", "polyline"],
        }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // Validate order exists and is in assignable state
    const { data: order, error: orderError } = await supabase
      .from("orders")
      .select("id, status, box_id")
      .eq("id", payload.order_id)
      .single();

    if (orderError || !order) {
      return new Response(
        JSON.stringify({ error: "Order not found", details: orderError?.message }),
        {
          status: 404,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    if (order.status === "delivered" || order.status === "cancelled") {
      return new Response(
        JSON.stringify({
          error: "Invalid order status",
          message: `Order is already ${order.status}`,
        }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // Validate box exists and is active
    const { data: box, error: boxError } = await supabase
      .from("boxes")
      .select("id, status, driver_id")
      .eq("id", payload.box_id)
      .single();

    if (boxError || !box) {
      return new Response(
        JSON.stringify({ error: "Box not found", details: boxError?.message }),
        {
          status: 404,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    if (box.status !== "active") {
      return new Response(
        JSON.stringify({
          error: "Box not active",
          message: `Box status is ${box.status}`,
        }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // -----------------------------------------------------------------------
    // 5. Create route record
    // -----------------------------------------------------------------------
    const routeData = {
      order_id: payload.order_id,
      box_id: payload.box_id,
      polyline: payload.polyline,
      waypoints: JSON.stringify(payload.waypoints || []),
      estimated_duration_min: payload.estimated_duration_min || 0,
      distance_km: payload.distance_km || 0,
      status: "active",
    };

    const { data: route, error: routeError } = await supabase
      .from("routes")
      .insert(routeData)
      .select()
      .single();

    if (routeError) {
      return new Response(
        JSON.stringify({ error: "Failed to create route", details: routeError.message }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // -----------------------------------------------------------------------
    // 6. Update order status and assign box/driver
    // -----------------------------------------------------------------------
    const { error: updateError } = await supabase
      .from("orders")
      .update({
        status: "assigned",
        box_id: payload.box_id,
        driver_id: box.driver_id,
      })
      .eq("id", payload.order_id);

    if (updateError) {
      console.error("Failed to update order:", updateError);
    }

    // -----------------------------------------------------------------------
    // 7. Broadcast route via Realtime channel
    // -----------------------------------------------------------------------
    const channelName = `route:${payload.box_id}`;
    const channel = supabase.channel(channelName);

    const broadcastResult = await channel.send({
      type: "broadcast",
      event: "route_published",
      payload: {
        route_id: route.id,
        order_id: payload.order_id,
        box_id: payload.box_id,
        polyline: payload.polyline,
        waypoints: payload.waypoints,
        estimated_duration_min: route.estimated_duration_min,
        distance_km: route.distance_km,
        published_by: user.id,
        published_at: new Date().toISOString(),
      },
    });

    console.log(`Route broadcast to ${channelName}:`, broadcastResult);

    // -----------------------------------------------------------------------
    // 8. Return success response
    // -----------------------------------------------------------------------
    return new Response(
      JSON.stringify({
        success: true,
        data: {
          route,
          order_status: "assigned",
          broadcast_channel: channelName,
        },
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    console.error("Unexpected error:", error);
    return new Response(
      JSON.stringify({
        error: "Internal server error",
        message: error instanceof Error ? error.message : "Unknown error",
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
