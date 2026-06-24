/**
 * @file sensors.h
 * @brief BOXINOW Smart Box - Sensors Manager
 *
 * Manages all sensor readings including MPU9250, BMP280,
 * temperature sensors, air quality, and CPU temperature.
 * Includes Kalman filtering for signal smoothing.
 */

#ifndef SENSORS_H
#define SENSORS_H

#include <Arduino.h>
#include <Wire.h>
#include <Adafruit_MPU9250.h>
#include <Adafruit_BMP280.h>
#include "config.h"
#include "types.h"

/**
 * @brief Kalman filter for sensor smoothing
 */
class KalmanFilter {
public:
    /**
     * @brief Construct Kalman filter
     * @param process_noise Process noise covariance (Q)
     * @param measurement_noise Measurement noise covariance (R)
     * @param initial_estimate Initial state estimate
     */
    KalmanFilter(float process_noise = 0.01f,
                 float measurement_noise = 0.1f,
                 float initial_estimate = 0.0f);

    /**
     * @brief Update filter with new measurement
     * @param measurement New sensor reading
     * @return Filtered value
     */
    float update(float measurement);

    /**
     * @brief Reset filter state
     */
    void reset();

private:
    float _q;               ///< Process noise
    float _r;               ///< Measurement noise
    float _x;               ///< State estimate
    float _p;               ///< Estimate covariance
    float _k;               ///< Kalman gain
};

/**
 * @brief Sensors Manager class
 */
class SensorsManager {
public:
    SensorsManager();

    /**
     * @brief Initialize all sensors
     * @return true on success
     */
    bool init();

    /**
     * @brief Read MPU9250 accelerometer, gyroscope, magnetometer
     * @param data Reference to SensorReadings (populates accel, gyro, mag)
     * @return true if read successful
     */
    bool readMPU9250(SensorReadings& data);

    /**
     * @brief Read cold zone temperature (DS18B20/NTC)
     * @return Temperature in Celsius
     */
    float readTemperatureCold();

    /**
     * @brief Read hot zone temperature (DHT22/NTC)
     * @return Temperature in Celsius
     */
    float readTemperatureHot();

    /**
     * @brief Read air quality index from MQ-135
     * @return AQI value (0-500)
     */
    float readAirQuality();

    /**
     * @brief Read ESP32 internal CPU temperature
     * @return Temperature in Celsius
     */
    float readCPUtemp();

    /**
     * @brief Read humidity from DHT22
     * @return Humidity percentage (0-100)
     */
    float readHumidity();

    /**
     * @brief Read BMP280 pressure and temperature
     * @param data Reference to SensorReadings
     * @return true if read successful
     */
    bool readBMP280(SensorReadings& data);

    /**
     * @brief Read all sensors and return complete readings
     * @return SensorReadings with all values populated
     */
    SensorReadings readAll();

    /**
     * @brief Check if sensors are initialized
     * @return true if all sensors initialized
     */
    bool isReady() const { return _initialized; }

private:
    bool _initialized;          ///< Initialization status
    Adafruit_MPU9250 _mpu;      ///< MPU9250 instance
    Adafruit_BMP280 _bmp;       ///< BMP280 instance

    /** @brief Kalman filters for smoothing */
    KalmanFilter _kalman_cold;
    KalmanFilter _kalman_hot;
    KalmanFilter _kalman_air;
    KalmanFilter _kalman_humidity;

    /** @brief ADC calibration values */
    float _adc_resolution;
    float _adc_ref_voltage;

    /**
     * @brief Initialize I2C bus
     */
    void initI2C();

    /**
     * @brief Initialize MPU9250 sensor
     * @return true on success
     */
    bool initMPU9250();

    /**
     * @brief Initialize BMP280 sensor
     * @return true on success
     */
    bool initBMP280();

    /**
     * @brief Convert ADC reading to voltage
     * @param adc_raw Raw ADC value
     * @return Voltage in volts
     */
    float adcToVoltage(uint16_t adc_raw);

    /**
     * @brief Convert NTC resistance to temperature
     * @param resistance Measured resistance
     * @return Temperature in Celsius
     */
    float ntcToTemperature(float resistance);
};

#endif // SENSORS_H
