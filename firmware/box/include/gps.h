/**
 * @file gps.h
 * @brief BOXINOW Smart Box - GPS Manager
 *
 * NEO-6M GPS module management with NMEA parsing,
 * dead reckoning via MPU9250 fusion, and distance calculations.
 */

#ifndef GPS_H
#define GPS_H

#include <Arduino.h>
#include <SoftwareSerial.h>
#include "config.h"
#include "types.h"

/**
 * @brief NMEA sentence types
 */
enum NMEASentenceType {
    NMEA_UNKNOWN,
    NMEA_GPGGA,     // Global Positioning System Fix Data
    NMEA_GPRMC,     // Recommended Minimum Navigation Information
    NMEA_GPGSA,     // GPS DOP and Active Satellites
    NMEA_GPGSV,     // GPS Satellites in View
    NMEA_GPVTG,     // Track Made Good and Ground Speed
};

/**
 * @brief GPS Manager class
 */
class GPSManager {
public:
    GPSManager();

    /**
     * @brief Initialize GPS module
     * @return true on success
     */
    bool init();

    /**
     * @brief Read and parse GPS data (call regularly)
     * @return true if new data available
     */
    bool read();

    /**
     * @brief Get current GPS data
     * @return GPSData structure
     */
    GPSData getData() const { return _gps_data; }

    /**
     * @brief Get latitude
     * @return Latitude in decimal degrees
     */
    double getLat() const { return _gps_data.latitude; }

    /**
     * @brief Get longitude
     * @return Longitude in decimal degrees
     */
    double getLng() const { return _gps_data.longitude; }

    /**
     * @brief Get ground speed
     * @return Speed in km/h
     */
    float getSpeed() const { return _gps_data.speed; }

    /**
     * @brief Get course heading
     * @return Heading in degrees (0-360)
     */
    float getHeading() const { return _gps_data.heading; }

    /**
     * @brief Get satellite count
     * @return Number of satellites in view
     */
    uint8_t getSatellites() const { return _gps_data.satellites; }

    /**
     * @brief Check if GPS has valid fix
     * @return true if fix quality > 0
     */
    bool isFixed() const { return _gps_data.valid; }

    /**
     * @brief Calculate haversine distance between two points
     * @param lat1 First point latitude
     * @param lng1 First point longitude
     * @param lat2 Second point latitude
     * @param lng2 Second point longitude
     * @return Distance in meters
     */
    static double haversineDistance(double lat1, double lng1,
                                    double lat2, double lng2);

    /**
     * @brief Calculate bearing between two points
     * @param lat1 First point latitude
     * @param lng1 First point longitude
     * @param lat2 Second point latitude
     * @param lng2 Second point longitude
     * @return Bearing in degrees (0-360)
     */
    static double calculateBearing(double lat1, double lng1,
                                    double lat2, double lng2);

    /**
     * @brief Update dead reckoning with IMU data
     * @param accel_x Acceleration X (m/s²)
     * @param accel_y Acceleration Y (m/s²)
     * @param gyro_z Gyroscope Z (deg/s)
     */
    void updateDeadReckoning(float accel_x, float accel_y, float gyro_z);

    /**
     * @brief Get estimated position during GPS outage
     * @return Estimated GPSData
     */
    GPSData getEstimatedPosition() const { return _estimated; }

    /**
     * @brief Check if dead reckoning is active
     * @return true if GPS lost and using IMU estimation
     */
    bool isDeadReckoning() const { return _dead_reckoning_active; }

private:
    SoftwareSerial _gps_serial;     ///< GPS UART connection
    GPSData _gps_data;              ///< Current GPS data
    GPSData _estimated;             ///< Dead reckoning estimated position

    bool _initialized;              ///< Initialization status
    bool _dead_reckoning_active;    ///< Dead reckoning mode flag

    /** @brief NMEA parsing buffer */
    char _sentence[128];
    uint8_t _sentence_index;

    /** @brief Dead reckoning state */
    float _last_speed;              ///< Last known speed
    float _last_heading;            ///< Last known heading
    uint32_t _last_gps_time;        ///< Timestamp of last valid GPS

    /**
     * @brief Parse NMEA sentence
     * @param sentence Raw NMEA string
     */
    void parseNMEA(const char* sentence);

    /**
     * @brief Parse GPGGA sentence
     * @param fields Comma-separated fields
     */
    void parseGPGGA(const char* fields);

    /**
     * @brief Parse GPRMC sentence
     * @param fields Comma-separated fields
     */
    void parseGPRMC(const char* fields);

    /**
     * @brief Convert NMEA coordinate to decimal degrees
     * @param nmea_coord NMEA coordinate string
     * @param direction N/S or E/W
     * @return Decimal degrees
     */
    double nmeaToDecimal(const char* nmea_coord, char direction);

    /**
     * @brief Convert NMEA time to HHMMSS
     * @param nmea_time NMEA time string (HHMMSS.SS)
     * @return Time as integer (HHMMSS)
     */
    uint32_t parseNMEATime(const char* nmea_time);

    /**
     * @brief Validate NMEA checksum
     * @param sentence Raw NMEA sentence
     * @return true if checksum valid
     */
    bool validateChecksum(const char* sentence);
};

#endif // GPS_H
