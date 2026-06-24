/**
 * @file types.h
 * @brief BOXINOW Smart Box - Type Definitions
 *
 * All data structures used across the firmware for telemetry,
 * routing, sensor data, and communication.
 */

#ifndef TYPES_H
#define TYPES_H

#include <Arduino.h>

// ============================================================================
// GPS DATA
// ============================================================================

/**
 * @brief GPS position and navigation data
 */
struct GPSData {
    double latitude;        ///< Latitude in decimal degrees
    double longitude;       ///< Longitude in decimal degrees
    float speed;            ///< Ground speed in km/h
    float heading;          ///< Course over ground in degrees
    uint8_t satellites;     ///< Number of satellites in view
    uint8_t fix_quality;    ///< 0=invalid, 1=GPS, 2=DGPS
    uint16_t altitude;      ///< Altitude in meters
    uint32_t timestamp;     ///< UTC timestamp (HHMMSS)
    bool valid;             ///< True if GPS fix is valid

    GPSData() : latitude(0), longitude(0), speed(0), heading(0),
                satellites(0), fix_quality(0), altitude(0),
                timestamp(0), valid(false) {}
};

// ============================================================================
// SENSOR READINGS
// ============================================================================

/**
 * @brief All sensor readings from the box
 */
struct SensorReadings {
    float temp_cold;        ///< Cold zone temperature (°C)
    float temp_hot;         ///< Hot zone temperature (°C)
    float cpu_temp;         ///< ESP32 internal temperature (°C)
    float air_quality;      ///< Air quality index (AQI)
    float humidity;         ///< Ambient humidity (%)
    float bmp_pressure;     ///< BMP280 pressure (hPa)
    float bmp_temperature;  ///< BMP280 temperature (°C)

    /** @brief MPU9250 accelerometer */
    struct {
        float x, y, z;
    } accel;

    /** @brief MPU9250 gyroscope */
    struct {
        float x, y, z;
    } gyro;

    /** @brief MPU9250 magnetometer */
    struct {
        float x, y, z;
    } mag;

    uint32_t timestamp;     ///< Reading timestamp (millis)

    SensorReadings() : temp_cold(0), temp_hot(0), cpu_temp(0),
                       air_quality(0), humidity(0), bmp_pressure(0),
                       bmp_temperature(0), timestamp(0) {
        accel = {0, 0, 0};
        gyro = {0, 0, 0};
        mag = {0, 0, 0};
    }
};

// ============================================================================
// BATTERY INFORMATION
// ============================================================================

/**
 * @brief Battery status data
 */
struct BatteryInfo {
    float voltage;          ///< Battery voltage (V)
    uint8_t percentage;     ///< Battery percentage (0-100)
    bool charging;          ///< True if charging
    float current;          ///< Current draw (A)
    uint8_t cells;          ///< Number of cells

    BatteryInfo() : voltage(0), percentage(0), charging(false),
                    current(0), cells(3) {}
};

// ============================================================================
// FAN STATUS
// ============================================================================

/**
 * @brief Fan controller status
 */
struct FanStatus {
    uint8_t cold_duty;      ///< Cold zone fan duty cycle (0-255)
    uint8_t hot_duty;       ///< Hot zone fan duty cycle (0-255)
    float cold_rpm;         ///< Cold zone fan RPM (if tachometer)
    float hot_rpm;          ///< Hot zone fan RPM
    bool cold_active;       ///< Cold fan running
    bool hot_active;        ///< Hot fan running
    float cold_error;       ///< PID error for cold zone
    float hot_error;        ///< PID error for hot zone

    FanStatus() : cold_duty(0), hot_duty(0), cold_rpm(0), hot_rpm(0),
                  cold_active(false), hot_active(false),
                  cold_error(0), hot_error(0) {}
};

// ============================================================================
// HELMET DATA (from ESP-NOW)
// ============================================================================

/**
 * @brief Data received from paired helmet
 */
struct HelmetPayload {
    uint8_t helmet_id;      ///< Helmet identifier
    uint8_t battery;        ///< Helmet battery percentage
    int8_t signal;          ///< Signal strength (RSSI)
    bool paired;            ///< Pairing status
    uint32_t heartbeat;     ///< Heartbeat counter
    bool panic;             ///< Panic signal active
    float voice_level;      ///< Voice activity level

    HelmetPayload() : helmet_id(0), battery(0), signal(0),
                      paired(false), heartbeat(0), panic(false),
                      voice_level(0) {}
};

// ============================================================================
// LORA MESH PEER
// ============================================================================

/**
 * @brief LoRa mesh peer information
 */
struct LoRaPeer {
    char box_id[16];        ///< Peer box identifier
    int16_t rssi;           ///< Signal strength
    float snr;              ///< Signal-to-noise ratio
    uint32_t last_seen;     ///< Last heartbeat timestamp
    uint8_t hop_count;      ///< Number of hops to peer

    LoRaPeer() : rssi(0), snr(0), last_seen(0), hop_count(0) {
        memset(box_id, 0, sizeof(box_id));
    }
};

// ============================================================================
// ROUTE DATA
// ============================================================================

/**
 * @brief Navigation route data from dispatch
 */
struct RouteData {
    char order_id[32];      ///< Order identifier
    uint8_t waypoint_count; ///< Number of waypoints
    struct Waypoint {
        double lat;         ///< Waypoint latitude
        double lng;         ///< Waypoint longitude
        char label[32];     ///< Waypoint name/label
        uint8_t type;       ///< 0=start, 1=intermediate, 2=destination
    } waypoints[16];        ///< Maximum 16 waypoints

    /** @brief Encoded polyline for map display */
    char polyline[1024];

    /** @brief Navigation instructions */
    char instructions[512];

    /** @brief Estimated time of arrival (minutes) */
    uint16_t eta_minutes;

    /** @brief Total distance (meters) */
    uint32_t total_distance;

    /** @brief Active navigation flag */
    bool active;

    RouteData() : waypoint_count(0), eta_minutes(0),
                  total_distance(0), active(false) {
        memset(order_id, 0, sizeof(order_id));
        memset(polyline, 0, sizeof(polyline));
        memset(instructions, 0, sizeof(instructions));
        memset(waypoints, 0, sizeof(waypoints));
    }
};

// ============================================================================
// TELEMETRY DATA (Complete Box State)
// ============================================================================

/**
 * @brief Complete telemetry data packet for MQTT publishing
 */
struct TelemetryData {
    char box_id[16];        ///< Box identifier
    GPSData gps;            ///< GPS position
    SensorReadings sensors; ///< All sensor readings
    BatteryInfo battery;    ///< Battery status
    FanStatus fans;         ///< Fan controller status
    HelmetPayload helmet;   ///< Helmet data (if connected)
    LoRaPeer lora_peers[4]; ///< Nearby LoRa peers
    uint8_t lora_peer_count; ///< Number of active LoRa peers

    /** @brief Cellular signal strength */
    int8_t signal_strength;

    /** @brief Cellular network operator */
    char network[32];

    /** @brief Connection status flags */
    bool mqtt_connected;
    bool cellular_connected;
    bool gps_fixed;

    /** @brief System uptime (seconds) */
    uint32_t uptime;

    /** @brief Free heap memory */
    uint32_t free_heap;

    TelemetryData() : signal_strength(0), lora_peer_count(0),
                      mqtt_connected(false), cellular_connected(false),
                      gps_fixed(false), uptime(0), free_heap(0) {
        memset(box_id, 0, sizeof(box_id));
        memset(network, 0, sizeof(network));
    }
};

// ============================================================================
// SYSTEM STATE
// ============================================================================

/**
 * @brief Overall system state enumeration
 */
enum SystemState {
    STATE_BOOTING,
    STATE_CONNECTING,
    STATE_RUNNING,
    STATE_OTA_UPDATE,
    STATE_ERROR,
    STATE_SLEEPING
};

/**
 * @brief Alert severity levels
 */
enum AlertLevel {
    ALERT_INFO,
    ALERT_WARNING,
    ALERT_CRITICAL,
    ALERT_PANIC
};

/**
 * @brief Alert data structure
 */
struct Alert {
    AlertLevel level;
    char message[128];
    uint32_t timestamp;
    bool acknowledged;

    Alert() : level(ALERT_INFO), timestamp(0), acknowledged(false) {
        memset(message, 0, sizeof(message));
    }
};

#endif // TYPES_H
