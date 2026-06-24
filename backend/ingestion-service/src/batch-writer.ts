import { SupabaseClient } from "@supabase/supabase-js";
import { logger } from "./logger.js";
import { config } from "./config.js";

export interface TelemetryRecord {
  box_id: string;
  timestamp: number;
  gps_lat: number;
  gps_lng: number;
  gps_speed: number;
  gps_heading: number;
  temp_cold: number;
  temp_hot: number;
  cpu_temp: number;
  air_quality: number;
  humidity: number;
  battery_voltage: number;
  battery_percentage: number;
  battery_charging: boolean;
  fan_speed_cold: number;
  fan_speed_hot: number;
}

export interface BatchMetrics {
  messagesReceived: number;
  messagesProcessed: number;
  messagesFailed: number;
  totalBatches: number;
  avgBatchSize: number;
  lastFlushTime: number;
}

export class BatchWriter {
  private buffer: TelemetryRecord[] = [];
  private flushTimer: ReturnType<typeof setInterval> | null = null;
  private supabase: SupabaseClient;
  private maxRetries = 3;
  private metrics: BatchMetrics = {
    messagesReceived: 0,
    messagesProcessed: 0,
    messagesFailed: 0,
    totalBatches: 0,
    avgBatchSize: 0,
    lastFlushTime: 0,
  };

  constructor(supabase: SupabaseClient) {
    this.supabase = supabase;
    this.startFlushTimer();
  }

  private startFlushTimer(): void {
    this.flushTimer = setInterval(async () => {
      if (this.buffer.length > 0) {
        await this.flush();
      }
    }, config.ingestion.flushIntervalMs);
  }

  addRecord(record: TelemetryRecord): void {
    this.buffer.push(record);
    this.metrics.messagesReceived++;

    if (this.buffer.length >= config.ingestion.batchSize) {
      this.flush().catch((err) => {
        logger.error("Unhandled flush error", { error: err.message });
      });
    }
  }

  async flush(): Promise<number> {
    if (this.buffer.length === 0) return 0;

    const batch = this.buffer.splice(0, config.ingestion.batchSize);
    const startTime = Date.now();

    for (let attempt = 1; attempt <= this.maxRetries; attempt++) {
      try {
        const { error } = await this.supabase
          .from("telemetry_logs")
          .insert(batch);

        if (error) {
          logger.error("Supabase insert failed", {
            attempt,
            error: error.message,
            code: error.code,
          });
          if (attempt === this.maxRetries) {
            this.metrics.messagesFailed += batch.length;
            logger.error("Batch insert failed after all retries", {
              batchSize: batch.length,
            });
            return 0;
          }
          // Exponential backoff between retries
          await new Promise((r) => setTimeout(r, 200 * attempt));
          continue;
        }

        const elapsed = Date.now() - startTime;
        this.metrics.messagesProcessed += batch.length;
        this.metrics.totalBatches++;
        this.metrics.avgBatchSize =
          this.metrics.messagesProcessed / this.metrics.totalBatches;
        this.metrics.lastFlushTime = Date.now();

        logger.debug("Batch flush completed", {
          batchSize: batch.length,
          elapsedMs: elapsed,
          remaining: this.buffer.length,
        });

        return batch.length;
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        logger.error("Batch flush exception", { attempt, error: msg });
        if (attempt === this.maxRetries) {
          this.metrics.messagesFailed += batch.length;
          return 0;
        }
        await new Promise((r) => setTimeout(r, 200 * attempt));
      }
    }

    return 0;
  }

  getMetrics(): BatchMetrics {
    return { ...this.metrics };
  }

  destroy(): void {
    if (this.flushTimer) {
      clearInterval(this.flushTimer);
      this.flushTimer = null;
    }
  }
}
