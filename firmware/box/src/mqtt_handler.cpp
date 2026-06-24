/**
 * @file mqtt_handler.cpp
 * @brief BOXINOW Smart Box - MQTT Handler Implementation
 */

#include "mqtt_handler.h"

// Static instance pointer for callback
MQTTHandler* MQTTHandler::_instance = nullptr;

// ============================================================================
// MQTT HANDLER IMPLEMENTATION
// ============================================================================

MQTTHandler::MQTTHandler()
    : _initialized(false),
      _connected(false),
      _last_error(0),
      _last_reconnect(0),
      _reconnect_attempts(0),
      _reconnect_delay(1000),
      _user_callback(nullptr) {
    memset(_box_id, 0, sizeof(_box_id));
    memset(_topic_telemetry, 0, sizeof(_topic_telemetry));
    memset(_topic_route, 0, sizeof(_topic_route));
    memset(_topic_status, 0, sizeof(_topic_status));
    memset(_topic_alert, 0, sizeof(_topic_alert));
    memset(_topic_command, 0, sizeof(_topic_command));
    memset(_topic_ota, 0, sizeof(_topic_ota));
}

bool MQTTHandler::init(const char* box_id) {
    DBG_PRINT("Initializing MQTT for box: %s\n", box_id);

    strlcpy(_box_id, box_id, sizeof(_box_id));
    buildTopics();

    // Configure TLS
    _wifi_client.setInsecure(); // TODO: Add proper certificate validation
    _wifi_client.setTimeout(10000);

    // Configure MQTT client
    _mqtt_client.setClient(_wifi_client);
    _mqtt_client.setServer(MQTT_BROKER, MQTT_PORT);
    _mqtt_client.setBufferSize(MQTT_TX_BUFFER);
    _mqtt_client.setKeepAlive(MQTT_KEEPALIVE);

    // Set static instance for callback
    _instance = this;

    _initialized = true;

    // Attempt initial connection
    bool connected = connect();
    if (connected) {
        subscribeRoute();
    }

    return connected;
}

void MQTTHandler::buildTopics() {
    snprintf(_topic_telemetry, sizeof(_topic_telemetry),
             BOX_TELEMETRY_TOPIC, _box_id);
    snprintf(_topic_route, sizeof(_topic_route),
             BOX_ROUTE_TOPIC, _box_id);
    snprintf(_topic_status, sizeof(_topic_status),
             BOX_STATUS_TOPIC, _box_id);
    snprintf(_topic_alert, sizeof(_topic_alert),
             BOX_ALERT_TOPIC, _box_id);
    snprintf(_topic_command, sizeof(_topic_command),
             BOX_COMMAND_TOPIC, _box_id);
    snprintf(_topic_ota, sizeof(_topic_ota),
             BOX_OTA_TOPIC, _box_id);
}

bool MQTTHandler::connect() {
    if (!_initialized) return false;

    DBG_PRINT("Connecting to MQTT broker at %s:%d\n", MQTT_BROKER, MQTT_PORT);

    char client_id[32];
    snprintf(client_id, sizeof(client_id), "%s%s", MQTT_CLIENT_PREFIX, _box_id);

    // Set LWT message
    char lwt_payload[128];
    snprintf(lwt_payload, sizeof(lwt_payload),
             "{\"status\":\"offline\",\"box_id\":\"%s\"}", _box_id);

    _connected = _mqtt_client.connect(
        client_id,
        MQTT_USER,
        MQTT_PASSWORD,
        _topic_status, 1, true, lwt_payload
    );

    if (_connected) {
        DBG_PRINT("MQTT connected as %s\n", client_id);

        // Publish online status
        publishStatus("online");

        // Subscribe to command topic
        _mqtt_client.subscribe(_topic_command);

        _reconnect_attempts = 0;
        _reconnect_delay = 1000;
    } else {
        _last_error = _mqtt_client.state();
        DBG_PRINT("MQTT connection failed, state: %d\n", _last_error);
    }

    return _connected;
}

bool MQTTHandler::publishTelemetry(const TelemetryData& data) {
    if (!_connected || !_mqtt_client.connected()) return false;

    char payload[2048];
    size_t len = telemetryToJson(data, payload, sizeof(payload));

    bool success = _mqtt_client.publish(_topic_telemetry, payload, len);

    if (!success) {
        DBG_PRINT("Failed to publish telemetry\n");
    }

    return success;
}

bool MQTTHandler::publishAlert(AlertLevel level, const char* message) {
    if (!_connected || !_mqtt_client.connected()) return false;

    StaticJsonDocument<256> doc;
    doc["box_id"] = _box_id;
    doc["level"] = (uint8_t)level;
    doc["message"] = message;
    doc["timestamp"] = millis();

    char payload[256];
    serializeJson(doc, payload, sizeof(payload));

    return _mqtt_client.publish(_topic_alert, payload, strlen(payload));
}

bool MQTTHandler::publishStatus(const char* status) {
    if (!_mqtt_client.connected()) return false;

    StaticJsonDocument<128> doc;
    doc["box_id"] = _box_id;
    doc["status"] = status;
    doc["timestamp"] = millis();
    doc["version"] = FIRMWARE_VERSION;

    char payload[128];
    serializeJson(doc, payload, sizeof(payload));

    return _mqtt_client.publish(_topic_status, payload, strlen(payload), true);
}

bool MQTTHandler::publishVoiceAlert(uint8_t helmet_id, float level) {
    if (!_connected || !_mqtt_client.connected()) return false;

    StaticJsonDocument<128> doc;
    doc["box_id"] = _box_id;
    doc["helmet_id"] = helmet_id;
    doc["voice_level"] = level;
    doc["timestamp"] = millis();

    char payload[128];
    serializeJson(doc, payload, sizeof(payload));

    return _mqtt_client.publish(_topic_alert, payload, strlen(payload));
}

bool MQTTHandler::subscribeRoute() {
    if (!_connected) return false;

    bool success = _mqtt_client.subscribe(_topic_route);
    if (success) {
        DBG_PRINT("Subscribed to route topic: %s\n", _topic_route);
    }
    return success;
}

void MQTTHandler::setCallback(MQTTCallback callback) {
    _user_callback = callback;
}

bool MQTTHandler::loop() {
    if (!_initialized) return false;

    if (!_mqtt_client.connected()) {
        _connected = false;

        // Exponential backoff reconnection
        uint32_t now = millis();
        if (now - _last_reconnect > _reconnect_delay) {
            _last_reconnect = now;
            reconnect();
        }
        return false;
    }

    _mqtt_client.loop();
    return true;
}

bool MQTTHandler::isConnected() {
    return _connected && _mqtt_client.connected();
}

void MQTTHandler::reconnect() {
    if (_reconnect_attempts < 10) {
        DBG_PRINT("MQTT reconnect attempt %d\n", _reconnect_attempts + 1);
        if (connect()) {
            subscribeRoute();
        }
        _reconnect_attempts++;
        _reconnect_delay = nextReconnectDelay();
    } else {
        DBG_PRINTLN("MQTT reconnect: max attempts reached");
    }
}

void MQTTHandler::mqttCallback(char* topic, uint8_t* payload,
                                unsigned int length) {
    if (!_instance) return;

    // Create null-terminated string
    char message[length + 1];
    memcpy(message, payload, length);
    message[length] = '\0';

    DBG_PRINT("MQTT received on %s: %s\n", topic, message);

    // Route to user callback
    if (_instance->_user_callback) {
        _instance->_user_callback(topic, payload, length);
    }
}

uint32_t MQTTHandler::nextReconnectDelay() {
    // Exponential backoff with jitter
    uint32_t delay = _reconnect_delay * 2;
    if (delay > 30000) delay = 30000; // Max 30 seconds

    // Add jitter (±25%)
    uint32_t jitter = delay / 4;
    delay += random(-jitter, jitter);

    return delay;
}
