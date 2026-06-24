/**
 * @file mqtt_handler.h
 * @brief BOXINOW Smart Box - MQTT Handler
 *
 * MQTT client for telemetry publishing and route subscription
 * with TLS support, exponential backoff, and LWT.
 */

#ifndef MQTT_HANDLER_H
#define MQTT_HANDLER_H

#include <Arduino.h>
#include <PubSubClient.h>
#include <WiFiClientSecure.h>
#include "config.h"
#include "types.h"

/**
 * @brief MQTT message callback type
 */
typedef void (*MQTTCallback)(const char* topic, const uint8_t* payload, size_t length);

/**
 * @brief MQTT Handler class
 */
class MQTTHandler {
public:
    MQTTHandler();

    /**
     * @brief Initialize MQTT client with TLS
     * @param box_id Box identifier for topic construction
     * @return true on successful connection
     */
    bool init(const char* box_id);

    /**
     * @brief Publish telemetry data
     * @param data Telemetry data to publish
     * @return true on success
     */
    bool publishTelemetry(const TelemetryData& data);

    /**
     * @brief Publish alert message
     * @param level Alert severity level
     * @param message Alert message
     * @return true on success
     */
    bool publishAlert(AlertLevel level, const char* message);

    /**
     * @brief Publish status message
     * @param status Status string
     * @return true on success
     */
    bool publishStatus(const char* status);

    /**
     * @brief Publish voice alert from helmet
     * @param helmet_id Source helmet ID
     * @param level Voice level
     * @return true on success
     */
    bool publishVoiceAlert(uint8_t helmet_id, float level);

    /**
     * @brief Subscribe to route topic
     * @return true on success
     */
    bool subscribeRoute();

    /**
     * @brief Set message callback for received messages
     * @param callback Function to call on message receipt
     */
    void setCallback(MQTTCallback callback);

    /**
     * @brief Main loop - call in FreeRTOS task
     * @return true if connected
     */
    bool loop();

    /**
     * @brief Check MQTT connection status
     * @return true if connected
     */
    bool isConnected();

    /**
     * @brief Force reconnection attempt
     */
    void reconnect();

    /**
     * @brief Get last connection error
     * @return Error code
     */
    int getLastError() const { return _last_error; }

private:
    WiFiClientSecure _wifi_client;  ///< TLS WiFi client
    PubSubClient _mqtt_client;      ///< PubSub client
    bool _initialized;              ///< Initialization status
    bool _connected;                ///< Connection status
    int _last_error;                ///< Last error code
    char _box_id[16];               ///< Box identifier

    /** @brief Topic strings */
    char _topic_telemetry[48];
    char _topic_route[48];
    char _topic_status[48];
    char _topic_alert[48];
    char _topic_command[48];
    char _topic_ota[48];

    /** @brief Reconnection state */
    uint32_t _last_reconnect;       ///< Last reconnect attempt
    uint8_t _reconnect_attempts;    ///< Consecutive attempts
    uint32_t _reconnect_delay;      ///< Current delay (exponential)

    /** @brief Message callback */
    MQTTCallback _user_callback;

    /**
     * @brief Build topic strings from box ID
     */
    void buildTopics();

    /**
     * @brief Attempt MQTT connection
     * @return true on success
     */
    bool connect();

    /**
     * @brief Internal MQTT callback handler
     * @param topic Received topic
     * @param payload Received payload
     * @param length Payload length
     */
    static void mqttCallback(char* topic, uint8_t* payload, unsigned int length);

    /**
     * @brief Calculate next reconnect delay (exponential backoff)
     * @return Delay in milliseconds
     */
    uint32_t nextReconnectDelay();

    /** @brief Static instance for callback */
    static MQTTHandler* _instance;
};

#endif // MQTT_HANDLER_H
