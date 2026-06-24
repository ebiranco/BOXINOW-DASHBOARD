import express from "express";
import { logger } from "./logger.js";
import { config } from "./config.js";

export interface HealthState {
  mqttConnected: boolean;
  lastMessageTime: number;
  messagesProcessed: number;
  messagesFailed: number;
  uptime: number;
  startedAt: number;
}

export class HealthServer {
  private app: express.Express;
  private server: ReturnType<typeof express.Application.listen> | null = null;
  private state: HealthState;

  constructor() {
    this.app = express();
    this.state = {
      mqttConnected: false,
      lastMessageTime: 0,
      messagesProcessed: 0,
      messagesFailed: 0,
      uptime: 0,
      startedAt: Date.now(),
    };

    this.setupRoutes();
  }

  private setupRoutes(): void {
    this.app.get("/health", (_req, res) => {
      this.state.uptime = Math.floor((Date.now() - this.state.startedAt) / 1000);

      const status = this.state.mqttConnected ? "healthy" : "degraded";
      const httpStatus = this.state.mqttConnected ? 200 : 503;

      res.status(httpStatus).json({
        status,
        service: "boxinow-ingestion-service",
        timestamp: new Date().toISOString(),
        uptime_seconds: this.state.uptime,
        mqtt: {
          connected: this.state.mqttConnected,
          last_message_at: this.state.lastMessageTime
            ? new Date(this.state.lastMessageTime).toISOString()
            : null,
        },
        metrics: {
          messages_processed: this.state.messagesProcessed,
          messages_failed: this.state.messagesFailed,
        },
      });
    });
  }

  updateMqttState(connected: boolean): void {
    this.state.mqttConnected = connected;
  }

  updateMetrics(processed: number, failed: number, lastMessage: number): void {
    this.state.messagesProcessed = processed;
    this.state.messagesFailed = failed;
    this.state.lastMessageTime = lastMessage;
  }

  start(): void {
    this.server = this.app.listen(config.healthCheck.port, () => {
      logger.info("Health check server started", {
        port: config.healthCheck.port,
      });
    });
  }

  stop(): Promise<void> {
    return new Promise((resolve) => {
      if (this.server) {
        this.server.close(() => resolve());
      } else {
        resolve();
      }
    });
  }
}
