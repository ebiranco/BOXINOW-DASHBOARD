import mqtt, { MqttClient } from "mqtt";
import { logger } from "./logger.js";
import { config } from "./config.js";

export type MessageHandler = (
  topic: string,
  boxId: string,
  payload: Buffer
) => void;

export class MqttClientWrapper {
  private client: MqttClient | null = null;
  private reconnectDelay = 1000;
  private maxReconnectDelay = 30000;
  private messageHandler: MessageHandler | null = null;
  private _isConnected = false;
  private lastMessageTime = 0;

  constructor() {}

  get isConnected(): boolean {
    return this._isConnected;
  }

  get lastMessageAt(): number {
    return this.lastMessageTime;
  }

  onMessage(handler: MessageHandler): void {
    this.messageHandler = handler;
  }

  connect(): void {
    const opts: mqtt.IClientOptions = {
      clientId: config.mqtt.clientId,
      clean: true,
      connectTimeout: 10000,
      reconnectPeriod: 0, // We handle reconnection manually
      keepalive: 60,
    };

    if (config.mqtt.username) {
      opts.username = config.mqtt.username;
    }
    if (config.mqtt.password) {
      opts.password = config.mqtt.password;
    }

    logger.info("Connecting to MQTT broker", { url: config.mqtt.brokerUrl });

    this.client = mqtt.connect(config.mqtt.brokerUrl, opts);

    this.client.on("connect", () => {
      this._isConnected = true;
      this.reconnectDelay = 1000;
      logger.info("Connected to MQTT broker");

      this.client!.subscribe("box/+/telemetry", { qos: 1 }, (err) => {
        if (err) {
          logger.error("Failed to subscribe to topic", { error: err.message });
        } else {
          logger.info("Subscribed to box/+/telemetry", { qos: 1 });
        }
      });
    });

    this.client.on("message", (topic, message) => {
      this.lastMessageTime = Date.now();

      // Extract box_id from topic: box/{box_id}/telemetry
      const parts = topic.split("/");
      if (parts.length !== 3 || parts[0] !== "box" || parts[2] !== "telemetry") {
        logger.warn("Invalid topic format", { topic });
        return;
      }

      const boxId = parts[1];
      if (!boxId) {
        logger.warn("Empty box_id in topic", { topic });
        return;
      }

      if (this.messageHandler) {
        this.messageHandler(topic, boxId, message);
      }
    });

    this.client.on("reconnect", () => {
      logger.info("Attempting MQTT reconnection");
    });

    this.client.on("close", () => {
      this._isConnected = false;
      logger.warn("MQTT connection closed");
      this.scheduleReconnect();
    });

    this.client.on("error", (err) => {
      logger.error("MQTT client error", { error: err.message });
      this._isConnected = false;
    });

    this.client.on("offline", () => {
      this._isConnected = false;
      logger.warn("MQTT client offline");
    });
  }

  private scheduleReconnect(): void {
    logger.info("Scheduling MQTT reconnect", {
      delayMs: this.reconnectDelay,
    });

    setTimeout(() => {
      if (!this._isConnected && this.client) {
        this.client.reconnect();
      }
    }, this.reconnectDelay);

    // Exponential backoff capped at max
    this.reconnectDelay = Math.min(
      this.reconnectDelay * 2,
      this.maxReconnectDelay
    );
  }

  async disconnect(): Promise<void> {
    return new Promise((resolve) => {
      if (!this.client) {
        resolve();
        return;
      }

      this.client.end(false, {}, () => {
        this._isConnected = false;
        logger.info("MQTT client disconnected");
        resolve();
      });
    });
  }
}
