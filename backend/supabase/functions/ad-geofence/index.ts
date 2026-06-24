// ============================================================================
// BOXINOW - Ad Geofence Edge Function
// Queries active advertisements within radius and logs impressions
// ============================================================================

import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// ============================================================================
// Types
// ============================================================================

interface GeofenceRequest {
  box_id: string;
  lat: number;
  lng: number;
}

interface Advertisement {
  id: string;
  title: string;
  description: string;
  media_url: string;
  media_type: "image" | "video";
  target_radius_km: number;
  lat: number;
  lng: number;
  start_date: string;
  end_date: string;
  impressions_count: number;
}

interface GeofenceResponse {
  success: boolean;
  data: {
    matched_ads: Advertisement[];
    total_matched: number;
    box_id: string;
    location: { lat: number; lng: number };
  };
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
// Haversine Distance Calculation (server-side)
// ============================================================================

function calculateDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371; // Earth's radius in km
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function toRadians(degrees: number): number {
  return degrees * (Math.PI / 180);
}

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
    // 1. Initialize Supabase client
    // -----------------------------------------------------------------------
    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

    const supabase = createClient(supabaseUrl, supabaseKey);

    // -----------------------------------------------------------------------
    // 2. Parse and validate request body
    // -----------------------------------------------------------------------
    const payload: GeofenceRequest = await req.json();

    if (!payload.box_id || payload.lat === undefined || payload.lng === undefined) {
      return new Response(
        JSON.stringify({
          error: "Missing required fields",
          required: ["box_id", "lat", "lng"],
        }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // Validate coordinates
    if (payload.lat < -90 || payload.lat > 90 || payload.lng < -180 || payload.lng > 180) {
      return new Response(
        JSON.stringify({
          error: "Invalid coordinates",
          message: "Lat must be -90 to 90, Lng must be -180 to 180",
        }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // Validate box exists
    const { data: box, error: boxError } = await supabase
      .from("boxes")
      .select("id, status")
      .eq("id", payload.box_id)
      .single();

    if (boxError || !box) {
      return new Response(
        JSON.stringify({ error: "Box not found" }),
        {
          status: 404,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // -----------------------------------------------------------------------
    // 3. Query active advertisements within radius
    // -----------------------------------------------------------------------
    // Fetch all active ads (we'll filter by distance in code for accuracy)
    const { data: ads, error: adsError } = await supabase
      .from("advertisements")
      .select("*")
      .eq("is_active", true)
      .lte("start_date", new Date().toISOString())
      .gte("end_date", new Date().toISOString());

    if (adsError) {
      console.error("Failed to query ads:", adsError);
      return new Response(
        JSON.stringify({ error: "Failed to query advertisements" }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // -----------------------------------------------------------------------
    // 4. Filter ads by distance (using Haversine)
    // -----------------------------------------------------------------------
    const matchedAds: Advertisement[] = [];

    for (const ad of ads || []) {
      const distance = calculateDistance(
        payload.lat,
        payload.lng,
        ad.lat,
        ad.lng
      );

      // Check if box is within the ad's target radius
      if (distance <= ad.target_radius_km) {
        matchedAds.push({
          ...ad,
          // Add computed distance for reference
          distance_km: distance,
        } as Advertisement & { distance_km: number });
      }
    }

    // -----------------------------------------------------------------------
    // 5. Log impressions for matched ads
    // -----------------------------------------------------------------------
    const impressionPromises = matchedAds.map(async (ad) => {
      // Insert impression record
      const { error: insertError } = await supabase
        .from("ad_impressions")
        .insert({
          ad_id: ad.id,
          box_id: payload.box_id,
          lat: payload.lat,
          lng: payload.lng,
        });

      if (insertError) {
        console.error(`Failed to log impression for ad ${ad.id}:`, insertError);
      }

      // Increment impressions count on the ad
      const { error: updateError } = await supabase
        .from("advertisements")
        .update({
          impressions_count: ad.impressions_count + 1,
        })
        .eq("id", ad.id);

      if (updateError) {
        console.error(`Failed to update impressions count for ad ${ad.id}:`, updateError);
      }
    });

    // Wait for all impressions to be logged
    await Promise.allSettled(impressionPromises);

    // -----------------------------------------------------------------------
    // 6. Return response with matched ads
    // -----------------------------------------------------------------------
    const response: GeofenceResponse = {
      success: true,
      data: {
        matched_ads: matchedAds.map((ad) => ({
          id: ad.id,
          title: ad.title,
          description: ad.description,
          media_url: ad.media_url,
          media_type: ad.media_type,
          target_radius_km: ad.target_radius_km,
          lat: ad.lat,
          lng: ad.lng,
          start_date: ad.start_date,
          end_date: ad.end_date,
          impressions_count: ad.impressions_count + 1, // Include the new impression
        })),
        total_matched: matchedAds.length,
        box_id: payload.box_id,
        location: { lat: payload.lat, lng: payload.lng },
      },
    };

    return new Response(JSON.stringify(response), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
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
