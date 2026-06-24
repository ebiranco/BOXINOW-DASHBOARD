/**
 * @file utils.h
 * @brief BOXINOW Smart Box - Utility Functions
 *
 * JSON serialization helpers, string formatting, timestamp
 * utilities, and CRC32 calculation.
 */

#ifndef UTILS_H
#define UTILS_H

#include <Arduino.h>
#include <ArduinoJson.h>
#include "types.h"

// ============================================================================
// JSON SERIALIZATION
// ============================================================================

/**
 * @brief Serialize TelemetryData to JSON
 * @param data Telemetry data to serialize
 * @param buffer Output buffer
 * @param size Buffer size
 * @return Number of bytes written
 */
size_t telemetryToJson(const TelemetryData& data, char* buffer, size_t size);

/**
 * @brief Serialize RouteData to JSON
 * @param data Route data to serialize
 * @param buffer Output buffer
 * @param size Buffer size
 * @return Number of bytes written
 */
size_t routeToJson(const RouteData& data, char* buffer, size_t size);

/**
 * @brief Serialize SensorReadings to JSON
 * @param data Sensor data to serialize
 * @param JsonDocument to populate
 */
void sensorsToJson(const SensorReadings& data, JsonDocument& doc);

/**
 * @brief Serialize GPSData to JSON
 * @param data GPS data to serialize
 * @param JsonDocument to populate
 */
void gpsToJson(const GPSData& data, JsonDocument& doc);

/**
 * @brief Parse RouteData from JSON
 * @param json JSON string to parse
 * @param data Output RouteData structure
 * @return true on success
 */
bool jsonToRoute(const char* json, RouteData& data);

// ============================================================================
// STRING FORMATTING
// ============================================================================

/**
 * @brief Format GPS coordinates as string
 * @param lat Latitude
 * @param lng Longitude
 * @param buffer Output buffer (min 32 bytes)
 */
void formatCoordinates(double lat, double lng, char* buffer);

/**
 * @brief Format timestamp as ISO 8601 string
 * @param epoch Unix timestamp
 * @param buffer Output buffer (min 24 bytes)
 */
void formatTimestamp(uint32_t epoch, char* buffer);

/**
 * @brief Format uptime as HH:MM:SS string
 * @param seconds Uptime in seconds
 * @param buffer Output buffer (min 10 bytes)
 */
void formatUptime(uint32_t seconds, char* buffer);

/**
 * @brief Calculate signal strength percentage from CSQ
 * @param csq AT+CSQ value (0-31)
 * @return Signal percentage (0-100)
 */
uint8_t csqToPercentage(uint8_t csq);

// ============================================================================
// CRC32 CALCULATION
// ============================================================================

/**
 * @brief Calculate CRC32 checksum
 * @param data Data buffer
 * @param length Data length
 * @return CRC32 checksum
 */
uint32_t calculateCRC32(const uint8_t* data, size_t length);

/**
 * @brief Verify CRC32 checksum
 * @param data Data buffer
 * @param length Data length
 * @param expected Expected CRC32 value
 * @return true if CRC matches
 */
bool verifyCRC32(const uint8_t* data, size_t length, uint32_t expected);

// ============================================================================
// MATH UTILITIES
// ============================================================================

/**
 * @brief Constrain value to range
 * @param value Input value
 * @param min_val Minimum bound
 * @param max_val Maximum bound
 * @return Constrained value
 */
float clamp(float value, float min_val, float max_val);

/**
 * @brief Linear interpolation
 * @param a Start value
 * @param b End value
 * @param t Interpolation factor (0.0 - 1.0)
 * @return Interpolated value
 */
float lerp(float a, float b, float t);

/**
 * @brief Moving average filter
 * @param new_sample New sample value
 * @param buffer Sample buffer
 * @param buffer_size Buffer size
 * @param index Current index (updated)
 * @return Filtered value
 */
float movingAverage(float new_sample, float* buffer, size_t buffer_size, size_t* index);

#endif // UTILS_H
