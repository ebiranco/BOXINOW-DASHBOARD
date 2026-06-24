import dotenv from "dotenv";
dotenv.config();

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function optionalEnv(name: string, defaultValue: string): string {
  return process.env[name] || defaultValue;
}

export const config = {
  mqtt: {
    brokerUrl: optionalEnv("MQTT_BROKER_URL", "mqtt://localhost:1883"),
    tls: optionalEnv("MQTT_BROKER_TLS", "false") === "true",
    username: process.env.MQTT_USERNAME,
    password: process.env.MQTT_PASSWORD,
    clientId: optionalEnv(
      "MQTT_CLIENT_ID",
      `boxinow-ingestion-${Date.now()}`
    ),
  },
  supabase: {
    url: requireEnv("SUPABASE_URL"),
    serviceKey: requireEnv("SUPABASE_SERVICE_KEY"),
  },
  ingestion: {
    batchSize: parseInt(optionalEnv("BATCH_SIZE", "100"), 10),
    flushIntervalMs: parseInt(optionalEnv("FLUSH_INTERVAL_MS", "5000"), 10),
  },
  healthCheck: {
    port: parseInt(optionalEnv("HEALTH_CHECK_PORT", "3001"), 10),
  },
  logging: {
    level: optionalEnv("LOG_LEVEL", "info"),
    dir: optionalEnv("LOG_DIR", "./logs"),
  },
} as const;
