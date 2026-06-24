// ============================================================================
// BOXINOW - Data Retention Edge Function
// Scheduled function for cleaning up old telemetry and archiving orders
// ============================================================================

import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// ============================================================================
// Types
// ============================================================================

interface RetentionResult {
  telemetry_deleted: number;
  orders_archived: number;
  partitions_dropped: number;
  started_at: string;
  completed_at: string;
  duration_ms: number;
}

interface RetentionConfig {
  telemetry_retention_days: number;
  order_archive_days: number;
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
// Default Configuration
// ============================================================================

const DEFAULT_CONFIG: RetentionConfig = {
  telemetry_retention_days: 90, // Keep telemetry for 90 days
  order_archive_days: 365, // Archive orders after 1 year
};

// ============================================================================
// Helper: Drop old telemetry partitions
// ============================================================================

async function dropOldPartitions(
  supabase: ReturnType<typeof createClient>,
  retentionDays: number
): Promise<number> {
  let droppedCount = 0;
  const now = new Date();
  
  // Calculate the cutoff date
  const cutoffDate = new Date(now);
  cutoffDate.setDate(cutoffDate.getDate() - retentionDays);
  
  // Generate partition names to check (last 12 months)
  for (let i = 0; i < 12; i++) {
    const partitionDate = new Date(cutoffDate);
    partitionDate.setMonth(partitionDate.getMonth() - i);
    
    const partitionName = `telemetry_logs_${partitionDate.getFullYear()}_${String(partitionDate.getMonth() + 1).padStart(2, '0')}`;
    
    // Check if partition exists and is older than retention period
    if (partitionDate < cutoffDate) {
      try {
        const { error } = await supabase.rpc('exec_sql', {
          sql: `DROP TABLE IF EXISTS public.${partitionName}`
        });
        
        if (!error) {
          droppedCount++;
          console.log(`Dropped partition: ${partitionName}`);
        }
      } catch (err) {
        console.error(`Failed to drop partition ${partitionName}:`, err);
      }
    }
  }
  
  return droppedCount;
}

// ============================================================================
// Helper: Archive old orders
// ============================================================================

async function archiveOldOrders(
  supabase: ReturnType<typeof createClient>,
  archiveDays: number
): Promise<number> {
  // Create archive table if it doesn't exist
  const { error: createTableError } = await supabase.rpc('exec_sql', {
    sql: `
      CREATE TABLE IF NOT EXISTS public.orders_archive (
        LIKE public.orders INCLUDING ALL
      );
    `
  });

  if (createTableError) {
    console.error("Failed to create archive table:", createTableError);
    // Try alternative approach
    try {
      await supabase.rpc('exec_sql', {
        sql: `
          CREATE TABLE IF NOT EXISTS public.orders_archive (
            id UUID PRIMARY KEY,
            order_code TEXT,
            customer_name TEXT,
            customer_phone TEXT,
            customer_lat DECIMAL(10,8),
            customer_lng DECIMAL(11,8),
            box_id UUID,
            driver_id UUID,
            status TEXT,
            pickup_lat DECIMAL(10,8),
            pickup_lng DECIMAL(11,8),
            pickup_address TEXT,
            delivery_address TEXT,
            total_amount DECIMAL(10,2),
            delivery_fee DECIMAL(10,2),
            payment_method TEXT,
            payment_status TEXT,
            notes TEXT,
            created_at TIMESTAMPTZ,
            updated_at TIMESTAMPTZ,
            archived_at TIMESTAMPTZ DEFAULT NOW()
          );
        `
      });
    } catch (fallbackErr) {
      console.error("Failed to create archive table (fallback):", fallbackErr);
      return 0;
    }
  }

  // Move old delivered/cancelled orders to archive
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - archiveDays);

  const { data: oldOrders, error: fetchError } = await supabase
    .from("orders")
    .select("id")
    .in("status", ["delivered", "cancelled"])
    .lt("created_at", cutoffDate.toISOString())
    .limit(1000); // Process in batches

  if (fetchError) {
    console.error("Failed to fetch old orders:", fetchError);
    return 0;
  }

  if (!oldOrders || oldOrders.length === 0) {
    console.log("No orders to archive");
    return 0;
  }

  let archivedCount = 0;

  // Archive orders in batches
  for (const order of oldOrders) {
    try {
      // Insert into archive
      const { error: insertError } = await supabase.rpc('exec_sql', {
        sql: `
          INSERT INTO public.orders_archive
          SELECT *, NOW() as archived_at
          FROM public.orders
          WHERE id = '${order.id}'
          ON CONFLICT (id) DO NOTHING;
        `
      });

      if (insertError) {
        console.error(`Failed to archive order ${order.id}:`, insertError);
        continue;
      }

      // Delete from main table
      const { error: deleteError } = await supabase
        .from("orders")
        .delete()
        .eq("id", order.id);

      if (deleteError) {
        console.error(`Failed to delete archived order ${order.id}:`, deleteError);
        continue;
      }

      archivedCount++;
    } catch (err) {
      console.error(`Error processing order ${order.id}:`, err);
    }
  }

  return archivedCount;
}

// ============================================================================
// Main Handler
// ============================================================================

serve(async (req: Request) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const startTime = Date.now();
  const startedAt = new Date().toISOString();

  try {
    // -----------------------------------------------------------------------
    // 1. Initialize Supabase client with service role
    // -----------------------------------------------------------------------
    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

    const supabase = createClient(supabaseUrl, supabaseKey);

    // -----------------------------------------------------------------------
    // 2. Parse configuration from request or use defaults
    // -----------------------------------------------------------------------
    let config: RetentionConfig = DEFAULT_CONFIG;

    if (req.method === "POST") {
      try {
        const body = await req.json();
        config = {
          telemetry_retention_days: body.telemetry_retention_days || DEFAULT_CONFIG.telemetry_retention_days,
          order_archive_days: body.order_archive_days || DEFAULT_CONFIG.order_archive_days,
        };
      } catch {
        // Use default config if body parsing fails
      }
    }

    console.log("Data retention job started with config:", config);

    // -----------------------------------------------------------------------
    // 3. Clean up old telemetry logs
    // -----------------------------------------------------------------------
    console.log(`Deleting telemetry logs older than ${config.telemetry_retention_days} days...`);

    const telemetryCutoff = new Date();
    telemetryCutoff.setDate(telemetryCutoff.getDate() - config.telemetry_retention_days);

    const { count: telemetryDeleted, error: telemetryError } = await supabase
      .from("telemetry_logs")
      .delete()
      .lt("received_at", telemetryCutoff.toISOString());

    if (telemetryError) {
      console.error("Failed to delete old telemetry:", telemetryError);
    }

    console.log(`Deleted ${telemetryDeleted || 0} telemetry records`);

    // -----------------------------------------------------------------------
    // 4. Drop old partitions
    // -----------------------------------------------------------------------
    console.log("Dropping old telemetry partitions...");
    const partitionsDropped = await dropOldPartitions(
      supabase,
      config.telemetry_retention_days
    );
    console.log(`Dropped ${partitionsDropped} old partitions`);

    // -----------------------------------------------------------------------
    // 5. Archive old orders
    // -----------------------------------------------------------------------
    console.log(`Archiving orders older than ${config.order_archive_days} days...`);
    const ordersArchived = await archiveOldOrders(
      supabase,
      config.order_archive_days
    );
    console.log(`Archived ${ordersArchived} orders`);

    // -----------------------------------------------------------------------
    // 6. Clean up old ad impressions (keep for 1 year)
    // -----------------------------------------------------------------------
    const impressionCutoff = new Date();
    impressionCutoff.setFullYear(impressionCutoff.getFullYear() - 1);

    const { error: impressionError } = await supabase
      .from("ad_impressions")
      .delete()
      .lt("viewed_at", impressionCutoff.toISOString());

    if (impressionError) {
      console.error("Failed to clean old impressions:", impressionError);
    }

    // -----------------------------------------------------------------------
    // 7. Clean up old LoRa links (keep for 30 days)
    // -----------------------------------------------------------------------
    const loraCutoff = new Date();
    loraCutoff.setDate(loraCutoff.getDate() - 30);

    const { error: loraError } = await supabase
      .from("lora_links")
      .delete()
      .lt("measured_at", loraCutoff.toISOString());

    if (loraError) {
      console.error("Failed to clean old LoRa links:", loraError);
    }

    // -----------------------------------------------------------------------
    // 8. Clean up old notifications (keep for 90 days)
    // -----------------------------------------------------------------------
    const notificationCutoff = new Date();
    notificationCutoff.setDate(notificationCutoff.getDate() - 90);

    const { error: notifError } = await supabase
      .from("notifications")
      .delete()
      .lt("created_at", notificationCutoff.toISOString())
      .eq("read", true);

    if (notifError) {
      console.error("Failed to clean old notifications:", notifError);
    }

    // -----------------------------------------------------------------------
    // 9. Build and return result
    // -----------------------------------------------------------------------
    const completedAt = new Date().toISOString();
    const durationMs = Date.now() - startTime;

    const result: RetentionResult = {
      telemetry_deleted: telemetryDeleted || 0,
      orders_archived: ordersArchived,
      partitions_dropped: partitionsDropped,
      started_at: startedAt,
      completed_at: completedAt,
      duration_ms: durationMs,
    };

    console.log("Data retention job completed:", result);

    return new Response(
      JSON.stringify({
        success: true,
        data: result,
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
