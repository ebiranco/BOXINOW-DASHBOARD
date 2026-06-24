/**
 * @file gps.cpp
 * @brief BOXINOW Smart Box - GPS Manager Implementation
 */

#include "gps.h"
#include <math.h>

#ifndef M_PI
#define M_PI 3.14159265358979323846
#endif

// ============================================================================
// GPS MANAGER IMPLEMENTATION
// ============================================================================

GPSManager::GPSManager()
    : _gps_serial(GPS_RX, GPS_TX),
      _initialized(false),
      _dead_reckoning_active(false),
      _sentence_index(0),
      _last_speed(0),
      _last_heading(0),
      _last_gps_time(0) {}

bool GPSManager::init() {
    DBG_PRINTLN("Initializing GPS...");

    _gps_serial.begin(GPS_BAUD);

    // Wait for GPS to be ready
    delay(100);

    _initialized = true;
    DBG_PRINT("GPS initialized on RX=%d TX=%d @ %d baud\n",
              GPS_RX, GPS_TX, GPS_BAUD);

    return true;
}

bool GPSManager::read() {
    bool new_data = false;

    while (_gps_serial.available()) {
        char c = _gps_serial.read();

        if (c == '$') {
            // Start of new sentence
            _sentence_index = 0;
            _sentence[_sentence_index] = c;
        } else if (c == '\n' || c == '\r') {
            // End of sentence
            if (_sentence_index > 0) {
                _sentence[_sentence_index] = '\0';
                parseNMEA(_sentence);
                new_data = true;
            }
            _sentence_index = 0;
        } else if (_sentence_index < sizeof(_sentence) - 1) {
            _sentence[_sentence_index++] = c;
        }
    }

    // Check for GPS timeout (dead reckoning)
    if (_gps_data.valid && (millis() - _last_gps_time > 5000)) {
        _gps_data.valid = false;
        _dead_reckoning_active = true;
        DBG_PRINTLN("GPS lost - enabling dead reckoning");
    }

    return new_data;
}

void GPSManager::parseNMEA(const char* sentence) {
    // Validate checksum
    if (!validateChecksum(sentence)) return;

    // Find the start of data (after checksum)
    const char* data_start = strchr(sentence, '*');
    if (!data_start) return;
    data_start++;

    // Get sentence type (e.g., GPGGA, GPRMC)
    char talker[4] = {0};
    char msg_type[4] = {0};
    if (sscanf(sentence, "$%3s%3s", talker, msg_type) != 2) return;

    char type[8];
    snprintf(type, sizeof(type), "%s%s", talker, msg_type);

    if (strcmp(type, "GPGGA") == 0 || strcmp(type, "GNGGA") == 0) {
        parseGPGGA(data_start);
    } else if (strcmp(type, "GPRMC") == 0 || strcmp(type, "GNRMC") == 0) {
        parseGPRMC(data_start);
    }
}

void GPSManager::parseGPGGA(const char* fields) {
    // GPGGA: time, lat, N/S, lon, E/W, quality, sats, hdop, alt, M, ...

    char time_buf[16] = {0};
    char lat_buf[16] = {0};
    char lat_dir = 'N';
    char lng_buf[16] = {0};
    char lng_dir = 'E';
    int quality = 0;
    int sats = 0;
    float hdop = 0;
    float alt = 0;

    int parsed = sscanf(fields, "%15[^,],%15[^,],%c,%15[^,],%c,%d,%d,%f,%f",
                        time_buf, lat_buf, &lat_dir,
                        lng_buf, &lng_dir, &quality, &sats, &hdop, &alt);

    if (parsed >= 7) {
        _gps_data.latitude = nmeaToDecimal(lat_buf, lat_dir);
        _gps_data.longitude = nmeaToDecimal(lng_buf, lng_dir);
        _gps_data.fix_quality = quality;
        _gps_data.satellites = sats;
        _gps_data.altitude = (uint16_t)alt;
        _gps_data.timestamp = parseNMEATime(time_buf);
        _gps_data.valid = (quality > 0);

        if (_gps_data.valid) {
            _last_gps_time = millis();
            _dead_reckoning_active = false;
        }
    }
}

void GPSManager::parseGPRMC(const char* fields) {
    // GPRMC: time, status, lat, N/S, lon, E/W, speed, course, date, ...

    char time_buf[16] = {0};
    char status = 'V';
    char lat_buf[16] = {0};
    char lat_dir = 'N';
    char lng_buf[16] = {0};
    char lng_dir = 'E';
    float speed_knots = 0;
    float course = 0;

    int parsed = sscanf(fields, "%15[^,],%c,%15[^,],%c,%15[^,],%c,%f,%f",
                        time_buf, &status, lat_buf, &lat_dir,
                        lng_buf, &lng_dir, &speed_knots, &course);

    if (parsed >= 6 && status == 'A') {
        _gps_data.latitude = nmeaToDecimal(lat_buf, lat_dir);
        _gps_data.longitude = nmeaToDecimal(lng_buf, lng_dir);
        _gps_data.speed = speed_knots * 1.852f; // Convert knots to km/h
        _gps_data.heading = course;
        _gps_data.valid = true;
        _last_gps_time = millis();

        _last_speed = _gps_data.speed;
        _last_heading = _gps_data.heading;
    }
}

double GPSManager::nmeaToDecimal(const char* nmea_coord, char direction) {
    if (strlen(nmea_coord) == 0) return 0.0;

    double raw = atof(nmea_coord);
    int degrees = (int)(raw / 100);
    double minutes = raw - (degrees * 100);
    double decimal = degrees + (minutes / 60.0);

    if (direction == 'S' || direction == 'W') {
        decimal = -decimal;
    }

    return decimal;
}

uint32_t GPSManager::parseNMEATime(const char* nmea_time) {
    if (strlen(nmea_time) == 0) return 0;

    int hours, minutes, seconds;
    sscanf(nmea_time, "%2d%2d%2d", &hours, &minutes, &seconds);
    return hours * 10000 + minutes * 100 + seconds;
}

bool GPSManager::validateChecksum(const char* sentence) {
    const char* asterisk = strchr(sentence, '*');
    if (!asterisk) return false;

    uint8_t checksum = 0;
    const char* ptr = sentence + 1; // Skip '$'
    while (ptr < asterisk) {
        checksum ^= *ptr;
        ptr++;
    }

    uint8_t received = 0;
    sscanf(asterisk + 1, "%2hhX", &received);

    return checksum == received;
}

double GPSManager::haversineDistance(double lat1, double lng1,
                                     double lat2, double lng2) {
    const double R = 6371000.0; // Earth's radius in meters

    double lat1_rad = lat1 * M_PI / 180.0;
    double lat2_rad = lat2 * M_PI / 180.0;
    double dlat = (lat2 - lat1) * M_PI / 180.0;
    double dlng = (lng2 - lng1) * M_PI / 180.0;

    double a = sin(dlat / 2.0) * sin(dlat / 2.0) +
               cos(lat1_rad) * cos(lat2_rad) *
               sin(dlng / 2.0) * sin(dlng / 2.0);
    double c = 2.0 * atan2(sqrt(a), sqrt(1.0 - a));

    return R * c;
}

double GPSManager::calculateBearing(double lat1, double lng1,
                                     double lat2, double lng2) {
    double lat1_rad = lat1 * M_PI / 180.0;
    double lat2_rad = lat2 * M_PI / 180.0;
    double dlng = (lng2 - lng1) * M_PI / 180.0;

    double y = sin(dlng) * cos(lat2_rad);
    double x = cos(lat1_rad) * sin(lat2_rad) -
               sin(lat1_rad) * cos(lat2_rad) * cos(dlng);

    double bearing = atan2(y, x) * 180.0 / M_PI;
    return fmod((bearing + 360.0), 360.0);
}

void GPSManager::updateDeadReckoning(float accel_x, float accel_y,
                                      float gyro_z) {
    if (!_dead_reckoning_active) return;

    uint32_t elapsed = millis() - _last_gps_time;
    float dt = elapsed / 1000.0f;

    // Update heading from gyroscope
    _last_heading += gyro_z * dt;
    if (_last_heading >= 360.0f) _last_heading -= 360.0f;
    if (_last_heading < 0.0f) _last_heading += 360.0f;

    // Calculate velocity from accelerometer (simplified)
    float accel_total = sqrt(accel_x * accel_x + accel_y * accel_y);
    _last_speed += accel_total * dt * 3.6f; // Convert m/s to km/h
    _last_speed = constrain(_last_speed, 0.0f, 120.0f);

    // Calculate displacement
    double heading_rad = _last_heading * M_PI / 180.0;
    double displacement = (_last_speed / 3600.0) * dt; // km

    // Update estimated position
    _estimated = _gps_data;
    _estimated.latitude += displacement * cos(heading_rad) / 111320.0;
    _estimated.longitude += displacement * sin(heading_rad) /
                            (111320.0 * cos(_estimated.latitude * M_PI / 180.0));
    _estimated.speed = _last_speed;
    _estimated.heading = _last_heading;
    _estimated.valid = false; // Mark as estimated
}
