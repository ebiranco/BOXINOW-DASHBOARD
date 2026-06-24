import { SupabaseClient } from "@supabase/supabase-js";
import { logger } from "./logger.js";
import { validatePayload, TelemetryPayload } from "./validation.js";
import { BatchWriter, TelemetryRecord } from "./batch-writer.js";

export class TelemetryProcessor {
  private batchWriter: BatchWriter;
  private supabase: SupabaseClient;
  private processedCount = 0;
  private failedCount = 0;
  private lastProcessTime = 0;

  constructor(supabase: SupabaseClient) {
    this.supabase = supabase;
    this.batchWriter = new BatchWriter(supabase);
  }

  processTelemetry(boxId: string, rawData: Buffer): void {
    let payload: TelemetryPayload;

    try {
      payload = JSON.parse(rawData.toString()) as TelemetryPayload;
    } catch {
      this.failedCount++;
      logger.warn("Invalid JSON received", { boxId });
      return;
    }

    // Inject box_id from topic if missing
    if (!payload.box_id) {
      payload.box_id = boxId;
    }

    // Validate payload
    const validation = validatePayload(payload);
    if (!validation.valid) {
      this.failedCount++;
      logger.warn("Payload validation failed", {
        boxId,
        errors: validation.errors,
      });
      return;
    }

    // Map to database record
    const record: TelemetryRecord = {
      box_id: boxId,
      timestamp: payload.timestamp,
      gps_lat: payload.gps.lat,
      gps_lng: payload.gps.lng,
      gps_speed: payload.gps.speed,
      gps_heading: payload.gps.heading,
      temp_cold: payload.sensors.temp_cold,
      temp_hot: payload.sensors.temp_hot,
      cpu_temp: payload.sensors.cpu_temp,
      air_quality: payload.sensors.air_quality,
      humidity: payload.sensors.humidity,
      battery_voltage: payload.battery.voltage,
      battery_percentage: payload.battery.percentage,
      battery_charging: payload.battery.charging,
      fan_speed_cold: payload.fans.speed_cold,
      fan_speed_hot: payload.fans.speed_hot,
    };

    // Add to batch writer for bulk insert
    this.batchWriter.addRecord(record);

    // Update boxes table with latest telemetry (fire-and-forget)
    this.updateBoxLatest(boxId, payload).catch((err) => {
      logger.error("Failed to update box latest telemetry", {
        boxId,
        error: err.message,
      });
    });

    // Write LoRa links if present
    if (payload.lora) {
      this.writeLoRaLinks(boxId, payload).catch((err) => {
        logger.error("Failed to write LoRa links", {
          boxId,
          error: err.message,
        });
      });
    }

    // Write helmet data if present
    if (payload.helmet) {
      this.writeHelmetData(boxId, payload).catch((err) => {
        logger.error("Failed to write helmet data", {
          boxId,
          error: err.message,
        });
      });
    }

    this.processedCount++;
    this.lastProcessTime = Date.now();
  }

  private async updateBoxLatest(
    boxId: string,
    payload: TelemetryPayload
  ): Promise<void> {
    const { error } = await this.supabase.from("boxes").upsert(
      {
        id: boxId,
        last_lat: payload.gps.lat,
        last_lng: payload.gps.lng,
        last_speed: payload.gps.speed,
        battery_pct: payload.battery.percentage,
        battery_charging: payload.battery.charging,
        temp_cold: payload.sensors.temp_cold,
        temp_hot: payload.sensors.temp_hot,
        last_seen: new Date(payload.timestamp).toISOString(),
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id" }
    );

    if (error) {
      logger.error("Box upsert failed", {
        boxId,
        error: error.message,
        code: error.code,
      });
    }
  }

  private async writeLoRaLinks(
    boxId: string,
    payload: TelemetryPayload
  ): Promise<void> {
    if (!payload.lora?.peers) return;

    const links = payload.lora.peers.map((peerId) => ({
      source_box_id: boxId,
      target_box_id: peerId,
      rssi: payload.lora!.rssi,
      snr: payload.lora!.snr,
      recorded_at: new Date(payload.timestamp).toISOString(),
    }));

    const { error } = await this.supabase.from("lora_links").insert(links);

    if (error) {
      logger.error("LoRa links insert failed", {
        boxId,
        error: error.message,
      });
    }
  }

  private async writeHelmetData(
    boxId: string,
    payload: TelemetryPayload
  ): Promise<void> {
    if (!payload.helmet) return;

    const { error } = await this.supabase.from("helmet_data").insert({
      box_id: boxId,
      battery_pct: payload.helmet.battery_pct,
      signal_strength: payload.helmet.signal_strength,
      paired: payload.helmet.paired,
      recorded_at: new Date(payload.timestamp).toISOString(),
    });

    if (error) {
      logger.error("Helmet data insert failed", {
        boxId,
        error: error.message,
      });
    }
  }

  getStats() {
    return {
      processed: this.processedCount,
      failed: this.failedCount,
      lastProcessTime: this.lastProcessTime,
      batchMetrics: this.batchWriter.getMetrics(),
    };
  }

  async flush(): Promise<void> {
    await this.batchWriter.flush();
  }

  destroy(): void {
    this.batchWriter.destroy();
  }
}
