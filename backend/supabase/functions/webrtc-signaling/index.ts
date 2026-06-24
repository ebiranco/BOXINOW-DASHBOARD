// ============================================================================
// BOXINOW - WebRTC Signaling Edge Function
// Handles room management and WebRTC signaling via Supabase Realtime
// ============================================================================

import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// ============================================================================
// Types
// ============================================================================

type SignalAction = 
  | "create_room"
  | "join_room"
  | "offer"
  | "answer"
  | "ice_candidate"
  | "end_room";

interface SignalPayload {
  action: SignalAction;
  room_id?: string;
  caller_id?: string;
  callee_id?: string;
  offer?: RTCSessionDescriptionInit;
  answer?: RTCSessionDescriptionInit;
  candidate?: RTCIceCandidateInit;
}

interface Room {
  id: string;
  caller_id: string;
  callee_id: string | null;
  status: "ringing" | "active" | "ended";
  created_at: string;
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
// Helper: Generate unique room ID
// ============================================================================

function generateRoomId(): string {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).substring(2, 8);
  return `room_${timestamp}_${random}`;
}

// ============================================================================
// Helper: Create call record
// ============================================================================

async function createCallRecord(
  supabase: ReturnType<typeof createClient>,
  roomId: string,
  callerId: string,
  calleeId: string | null
): Promise<Room> {
  const { data, error } = await supabase
    .from("voice_calls")
    .insert({
      caller_id: callerId,
      receiver_id: calleeId || callerId, // Temporary, updated when callee joins
      room_id: roomId,
      status: "ringing",
    })
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to create call record: ${error.message}`);
  }

  return data as Room;
}

// ============================================================================
// Helper: Update call status
// ============================================================================

async function updateCallStatus(
  supabase: ReturnType<typeof createClient>,
  roomId: string,
  status: "active" | "ended",
  receiverId?: string
): Promise<void> {
  const updateData: Record<string, unknown> = { status };

  if (status === "ended") {
    updateData.ended_at = new Date().toISOString();
  }

  if (receiverId) {
    updateData.receiver_id = receiverId;
  }

  const { error } = await supabase
    .from("voice_calls")
    .update(updateData)
    .eq("room_id", roomId);

  if (error) {
    console.error(`Failed to update call status: ${error.message}`);
  }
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

    // Create client with user's JWT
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
    // 3. Parse and validate request body
    // -----------------------------------------------------------------------
    const payload: SignalPayload = await req.json();

    if (!payload.action) {
      return new Response(
        JSON.stringify({
          error: "Missing required field",
          required: ["action"],
        }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // -----------------------------------------------------------------------
    // 4. Handle different signaling actions
    // -----------------------------------------------------------------------
    let responsePayload: Record<string, unknown> = {};

    switch (payload.action) {
      // -------------------------------------------------------------------
      // 4.1 Create Room (Caller initiates call)
      // -------------------------------------------------------------------
      case "create_room": {
        const roomId = generateRoomId();
        
        // Create call record in database
        const room = await createCallRecord(
          supabase,
          roomId,
          user.id,
          payload.callee_id || null
        );

        // Broadcast to room channel
        const channel = supabase.channel(`webrtc:${roomId}`);
        
        await channel.send({
          type: "broadcast",
          event: "incoming_call",
          payload: {
            room_id: roomId,
            caller_id: user.id,
            callee_id: payload.callee_id,
            status: "ringing",
            created_at: room.created_at,
          },
        });

        responsePayload = {
          room_id: roomId,
          status: "ringing",
          created_at: room.created_at,
        };
        break;
      }

      // -------------------------------------------------------------------
      // 4.2 Join Room (Callee accepts call)
      // -------------------------------------------------------------------
      case "join_room": {
        if (!payload.room_id) {
          return new Response(
            JSON.stringify({ error: "room_id required for join_room" }),
            {
              status: 400,
              headers: { ...corsHeaders, "Content-Type": "application/json" },
            }
          );
        }

        // Update call record
        await updateCallStatus(
          supabase,
          payload.room_id,
          "active",
          user.id
        );

        // Broadcast joined event
        const channel = supabase.channel(`webrtc:${payload.room_id}`);
        
        await channel.send({
          type: "broadcast",
          event: "call_joined",
          payload: {
            room_id: payload.room_id,
            callee_id: user.id,
            status: "active",
          },
        });

        responsePayload = {
          room_id: payload.room_id,
          status: "active",
        };
        break;
      }

      // -------------------------------------------------------------------
      // 4.3 Offer (Caller sends SDP offer)
      // -------------------------------------------------------------------
      case "offer": {
        if (!payload.room_id || !payload.offer) {
          return new Response(
            JSON.stringify({ error: "room_id and offer required" }),
            {
              status: 400,
              headers: { ...corsHeaders, "Content-Type": "application/json" },
            }
          );
        }

        const channel = supabase.channel(`webrtc:${payload.room_id}`);
        
        await channel.send({
          type: "broadcast",
          event: "offer",
          payload: {
            room_id: payload.room_id,
            offer: payload.offer,
            sender_id: user.id,
          },
        });

        responsePayload = {
          room_id: payload.room_id,
          forwarded: true,
        };
        break;
      }

      // -------------------------------------------------------------------
      // 4.4 Answer (Callee sends SDP answer)
      // -------------------------------------------------------------------
      case "answer": {
        if (!payload.room_id || !payload.answer) {
          return new Response(
            JSON.stringify({ error: "room_id and answer required" }),
            {
              status: 400,
              headers: { ...corsHeaders, "Content-Type": "application/json" },
            }
          );
        }

        const channel = supabase.channel(`webrtc:${payload.room_id}`);
        
        await channel.send({
          type: "broadcast",
          event: "answer",
          payload: {
            room_id: payload.room_id,
            answer: payload.answer,
            sender_id: user.id,
          },
        });

        responsePayload = {
          room_id: payload.room_id,
          forwarded: true,
        };
        break;
      }

      // -------------------------------------------------------------------
      // 4.5 ICE Candidate (Exchange ICE candidates)
      // -------------------------------------------------------------------
      case "ice_candidate": {
        if (!payload.room_id || !payload.candidate) {
          return new Response(
            JSON.stringify({ error: "room_id and candidate required" }),
            {
              status: 400,
              headers: { ...corsHeaders, "Content-Type": "application/json" },
            }
          );
        }

        const channel = supabase.channel(`webrtc:${payload.room_id}`);
        
        await channel.send({
          type: "broadcast",
          event: "ice_candidate",
          payload: {
            room_id: payload.room_id,
            candidate: payload.candidate,
            sender_id: user.id,
          },
        });

        responsePayload = {
          room_id: payload.room_id,
          forwarded: true,
        };
        break;
      }

      // -------------------------------------------------------------------
      // 4.6 End Room (Either party ends call)
      // -------------------------------------------------------------------
      case "end_room": {
        if (!payload.room_id) {
          return new Response(
            JSON.stringify({ error: "room_id required for end_room" }),
            {
              status: 400,
              headers: { ...corsHeaders, "Content-Type": "application/json" },
            }
          );
        }

        // Update call record
        await updateCallStatus(supabase, payload.room_id, "ended");

        // Broadcast ended event
        const channel = supabase.channel(`webrtc:${payload.room_id}`);
        
        await channel.send({
          type: "broadcast",
          event: "call_ended",
          payload: {
            room_id: payload.room_id,
            ended_by: user.id,
            status: "ended",
          },
        });

        responsePayload = {
          room_id: payload.room_id,
          status: "ended",
        };
        break;
      }

      // -------------------------------------------------------------------
      // Unknown action
      // -------------------------------------------------------------------
      default:
        return new Response(
          JSON.stringify({
            error: "Unknown action",
            valid_actions: [
              "create_room",
              "join_room",
              "offer",
              "answer",
              "ice_candidate",
              "end_room",
            ],
          }),
          {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
    }

    // -----------------------------------------------------------------------
    // 5. Return success response
    // -----------------------------------------------------------------------
    return new Response(
      JSON.stringify({
        success: true,
        data: responsePayload,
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
