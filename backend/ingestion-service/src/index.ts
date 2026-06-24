import { createClient } from "@supabase/supabase-js";
import { config } from "./config.js";
import { logger } from "./logger.js";
import { MqttClientWrapper } from "./mqtt-client.js";
import { TelemetryProcessor } from "./telemetry-processor.js";
import { HealthServer } from "./health.js";

// Initialize Supabase client
const supabase = createClient(config.supabase.url, config.supabase.serviceKey, {
  auth: { persistSession: false },
});

// Initialize components
const mqttClient = new MqttClientWrapper();
const processor = new TelemetryProcessor(supabase);
const healthServer = new HealthServer();

// Telemetry metrics broadcast interval
let metricsInterval: ReturnType<typeof setInterval> | null = null;

function setupMessageHandler(): void {
  mqttClient.onMessage((_topic, boxId, payload) => {
    processor.processTelemetry(boxId, payload);
  });
}

function startMetricsBroadcast(): void {
  metricsInterval = setInterval(() => {
    const stats = processor.getStats();
    healthServer.updateMetrics(
      stats.processed,
      stats.failed,
      stats.lastProcessTime
    );
  }, 5000);
}

// Wire up MQTT connection state to health server
const originalConnect = mqttClient.connect.bind(mqttClient);

async function start(): Promise<void> {
  logger.info("Starting BOXINOW Ingestion Service", {
    broker: config.mqtt.brokerUrl,
    supabase: config.supabase.url,
    batchSize: config.ingestion.batchSize,
    flushInterval: config.ingestion.flushIntervalMs,
  });

  setupMessageHandler();
  healthServer.start();
  startMetricsBroadcast();

  // Watch MQTT connection state
  const checkMqttState = setInterval(() => {
    healthServer.updateMqttState(mqttClient.isConnected);
  }, 2000);

  // Connect to MQTT broker
  mqttClient.connect();

  // Graceful shutdown
  const shutdown = async (signal: string) => {
    logger.info(`Received ${signal}, shutting down gracefully`);

    if (metricsInterval) clearInterval(metricsInterval);
    clearInterval(checkMqttState);

    // Flush remaining telemetry
    await processor.flush();

    // Disconnect MQTT
    await mqttClient.disconnect();

    // Stop health server
    await healthServer.stop();

    // Cleanup
    processor.destroy();

    logger.info("Shutdown complete");
    process.exit(0);
  };

  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));

  // Handle uncaught errors
  process.on("uncaughtException", (err) => {
    logger.error("Uncaught exception", { error: err.message, stack: err.stack });
    shutdown("uncaughtException");
  });

  process.on("unhandledRejection", (reason) => {
    logger.error("Unhandled rejection", {
      reason: reason instanceof Error ? reason.message : String(reason),
    });
  });

  logger.info("Ingestion service started successfully");
}

start().catch((err) => {
  logger.error("Failed to start ingestion service", {
    error: err.message,
    stack: err.stack,
  });
  process.exit(1);
});
