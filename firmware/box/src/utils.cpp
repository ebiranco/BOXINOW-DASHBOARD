/**
 * @file utils.cpp
 * @brief BOXINOW Smart Box - Utility Functions Implementation
 */

#include "utils.h"

// ============================================================================
// JSON SERIALIZATION
// ============================================================================

size_t telemetryToJson(const TelemetryData& data, char* buffer, size_t size) {
    StaticJsonDocument<2048> doc;

    doc["box_id"] = data.box_id;
    doc["uptime"] = data.uptime;
    doc["free_heap"] = data.free_heap;

    // GPS data
    JsonObject gps = doc.createNestedObject("gps");
    gps["lat"] = data.gps.latitude;
    gps["lng"] = data.gps.longitude;
    gps["speed"] = data.gps.speed;
    gps["heading"] = data.gps.heading;
    gps["satellites"] = data.gps.satellites;
    gps["fix"] = data.gps.fix_quality;
    gps["valid"] = data.gps.valid;

    // Sensor data
    JsonObject sensors = doc.createNestedObject("sensors");
    sensors["temp_cold"] = round(data.sensors.temp_cold * 10.0f) / 10.0f;
    sensors["temp_hot"] = round(data.sensors.temp_hot * 10.0f) / 10.0f;
    sensors["cpu_temp"] = round(data.sensors.cpu_temp * 10.0f) / 10.0f;
    sensors["air_quality"] = round(data.sensors.air_quality);
    sensors["humidity"] = round(data.sensors.humidity * 10.0f) / 10.0f;
    sensors["bmp_pressure"] = round(data.sensors.bmp_pressure * 10.0f) / 10.0f;

    JsonObject accel = sensors.createNestedObject("accel");
    accel["x"] = round(data.sensors.accel.x * 100.0f) / 100.0f;
    accel["y"] = round(data.sensors.accel.y * 100.0f) / 100.0f;
    accel["z"] = round(data.sensors.accel.z * 100.0f) / 100.0f;

    // Battery data
    JsonObject battery = doc.createNestedObject("battery");
    battery["voltage"] = round(data.battery.voltage * 100.0f) / 100.0f;
    battery["percentage"] = data.battery.percentage;
    battery["charging"] = data.battery.charging;
    battery["current"] = round(data.battery.current * 100.0f) / 100.0f;

    // Fan status
    JsonObject fans = doc.createNestedObject("fans");
    fans["cold_duty"] = data.fans.cold_duty;
    fans["hot_duty"] = data.fans.hot_duty;
    fans["cold_active"] = data.fans.cold_active;
    fans["hot_active"] = data.fans.hot_active;

    // Helmet data
    if (data.helmet.paired) {
        JsonObject helmet = doc.createNestedObject("helmet");
        helmet["id"] = data.helmet.helmet_id;
        helmet["battery"] = data.helmet.battery;
        helmet["signal"] = data.helmet.signal;
        helmet["panic"] = data.helmet.panic;
    }

    // Connectivity
    JsonObject conn = doc.createNestedObject("connectivity");
    conn["mqtt"] = data.mqtt_connected;
    conn["cellular"] = data.cellular_connected;
    conn["gps_fixed"] = data.gps_fixed;
    conn["signal"] = data.signal_strength;
    conn["network"] = data.network;

    // LoRa peers
    if (data.lora_peer_count > 0) {
        JsonArray peers = doc.createNestedArray("lora_peers");
        for (uint8_t i = 0; i < data.lora_peer_count && i < 4; i++) {
            JsonObject peer = peers.createNestedObject();
            peer["box_id"] = data.lora_peers[i].box_id;
            peer["rssi"] = data.lora_peers[i].rssi;
            peer["hop"] = data.lora_peers[i].hop_count;
        }
    }

    return serializeJson(doc, buffer, size);
}

size_t routeToJson(const RouteData& data, char* buffer, size_t size) {
    StaticJsonDocument<1536> doc;

    doc["order_id"] = data.order_id;
    doc["active"] = data.active;
    doc["eta_minutes"] = data.eta_minutes;
    doc["total_distance"] = data.total_distance;
    doc["polyline"] = data.polyline;
    doc["instructions"] = data.instructions;

    JsonArray waypoints = doc.createNestedArray("waypoints");
    for (uint8_t i = 0; i < data.waypoint_count && i < 16; i++) {
        JsonObject wp = waypoints.createNestedObject();
        wp["lat"] = data.waypoints[i].lat;
        wp["lng"] = data.waypoints[i].lng;
        wp["label"] = data.waypoints[i].label;
        wp["type"] = data.waypoints[i].type;
    }

    return serializeJson(doc, buffer, size);
}

void sensorsToJson(const SensorReadings& data, JsonDocument& doc) {
    doc["temp_cold"] = round(data.temp_cold * 10.0f) / 10.0f;
    doc["temp_hot"] = round(data.temp_hot * 10.0f) / 10.0f;
    doc["cpu_temp"] = round(data.cpu_temp * 10.0f) / 10.0f;
    doc["air_quality"] = round(data.air_quality);
    doc["humidity"] = round(data.humidity * 10.0f) / 10.0f;
    doc["bmp_pressure"] = round(data.bmp_pressure * 10.0f) / 10.0f;
    doc["bmp_temperature"] = round(data.bmp_temperature * 10.0f) / 10.0f;
}

void gpsToJson(const GPSData& data, JsonDocument& doc) {
    doc["lat"] = data.latitude;
    doc["lng"] = data.longitude;
    doc["speed"] = data.speed;
    doc["heading"] = data.heading;
    doc["satellites"] = data.satellites;
    doc["fix_quality"] = data.fix_quality;
    doc["altitude"] = data.altitude;
    doc["valid"] = data.valid;
}

bool jsonToRoute(const char* json, RouteData& data) {
    StaticJsonDocument<1536> doc;
    DeserializationError error = deserializeJson(doc, json);

    if (error) return false;

    strlcpy(data.order_id, doc["order_id"] | "", sizeof(data.order_id));
    data.active = doc["active"] | false;
    data.eta_minutes = doc["eta_minutes"] | 0;
    data.total_distance = doc["total_distance"] | 0;
    strlcpy(data.polyline, doc["polyline"] | "", sizeof(data.polyline));
    strlcpy(data.instructions, doc["instructions"] | "", sizeof(data.instructions));

    JsonArray waypoints = doc["waypoints"];
    data.waypoint_count = 0;
    for (JsonObject wp : waypoints) {
        if (data.waypoint_count >= 16) break;
        data.waypoints[data.waypoint_count].lat = wp["lat"] | 0.0;
        data.waypoints[data.waypoint_count].lng = wp["lng"] | 0.0;
        strlcpy(data.waypoints[data.waypoint_count].label,
                wp["label"] | "",
                sizeof(data.waypoints[0].label));
        data.waypoints[data.waypoint_count].type = wp["type"] | 0;
        data.waypoint_count++;
    }

    return true;
}

// ============================================================================
// STRING FORMATTING
// ============================================================================

void formatCoordinates(double lat, double lng, char* buffer) {
    char lat_dir = lat >= 0 ? 'N' : 'S';
    char lng_dir = lng >= 0 ? 'E' : 'W';
    lat = fabs(lat);
    lng = fabs(lng);

    int lat_deg = (int)lat;
    double lat_min = (lat - lat_deg) * 60.0;
    int lng_deg = (int)lng;
    double lng_min = (lng - lng_deg) * 60.0;

    sprintf(buffer, "%d°%06.3f'%c %d°%06.3f'%c",
            lat_deg, lat_min, lat_dir,
            lng_deg, lng_min, lng_dir);
}

void formatTimestamp(uint32_t epoch, char* buffer) {
    // Simple epoch to ISO 8601 (UTC)
    uint32_t days = epoch / 86400;
    uint32_t secs = epoch % 86400;
    uint32_t hours = secs / 3600;
    uint32_t mins = (secs % 3600) / 60;
    uint32_t secs_rem = secs % 60;

    // Rough date calculation (days since 1970-01-01)
    int year = 1970;
    int month = 1;
    int day = days + 1;

    while (day > 365) {
        if ((year % 4 == 0 && year % 100 != 0) || year % 400 == 0) {
            if (day > 366) { day -= 366; year++; }
            else break;
        } else {
            day -= 365;
            year++;
        }
    }

    // Simplified month calculation
    int days_per_month[] = {31,28,31,30,31,30,31,31,30,31,30,31};
    if ((year % 4 == 0 && year % 100 != 0) || year % 400 == 0) {
        days_per_month[1] = 29;
    }
    for (month = 1; month <= 12; month++) {
        if (day <= days_per_month[month - 1]) break;
        day -= days_per_month[month - 1];
    }

    sprintf(buffer, "%04d-%02d-%02dT%02d:%02d:%02dZ",
            year, month, day, hours, mins, secs_rem);
}

void formatUptime(uint32_t seconds, char* buffer) {
    uint32_t days = seconds / 86400;
    uint32_t hours = (seconds % 86400) / 3600;
    uint32_t mins = (seconds % 3600) / 60;
    uint32_t secs = seconds % 60;

    if (days > 0) {
        sprintf(buffer, "%dd %02d:%02d:%02d", days, hours, mins, secs);
    } else {
        sprintf(buffer, "%02d:%02d:%02d", hours, mins, secs);
    }
}

uint8_t csqToPercentage(uint8_t csq) {
    if (csq == 99) return 0;
    if (csq > 31) csq = 31;
    // Linear mapping: 0->0%, 31->100%
    return (uint8_t)((float)csq / 31.0f * 100.0f);
}

// ============================================================================
// CRC32 CALCULATION
// ============================================================================

static uint32_t crc32_table[256];
static bool crc32_table_initialized = false;

static void initCRC32Table() {
    for (uint32_t i = 0; i < 256; i++) {
        uint32_t crc = i;
        for (int j = 0; j < 8; j++) {
            if (crc & 1) {
                crc = (crc >> 1) ^ 0xEDB88320;
            } else {
                crc >>= 1;
            }
        }
        crc32_table[i] = crc;
    }
    crc32_table_initialized = true;
}

uint32_t calculateCRC32(const uint8_t* data, size_t length) {
    if (!crc32_table_initialized) initCRC32Table();

    uint32_t crc = 0xFFFFFFFF;
    for (size_t i = 0; i < length; i++) {
        crc = crc32_table[(crc ^ data[i]) & 0xFF] ^ (crc >> 8);
    }
    return crc ^ 0xFFFFFFFF;
}

bool verifyCRC32(const uint8_t* data, size_t length, uint32_t expected) {
    return calculateCRC32(data, length) == expected;
}

// ============================================================================
// MATH UTILITIES
// ============================================================================

float clamp(float value, float min_val, float max_val) {
    if (value < min_val) return min_val;
    if (value > max_val) return max_val;
    return value;
}

float lerp(float a, float b, float t) {
    return a + (b - a) * t;
}

float movingAverage(float new_sample, float* buffer, size_t buffer_size, size_t* index) {
    buffer[*index] = new_sample;
    *index = (*index + 1) % buffer_size;

    float sum = 0;
    for (size_t i = 0; i < buffer_size; i++) {
        sum += buffer[i];
    }
    return sum / (float)buffer_size;
}
