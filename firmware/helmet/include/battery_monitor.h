#ifndef BATTERY_MONITOR_H
#define BATTERY_MONITOR_H

#include <cstdint>
#include "config.h"
#include "types.h"

class BatteryMonitor {
public:
    BatteryMonitor() = default;
    ~BatteryMonitor() = default;

    /**
     * Initialize ADC and calibration
     */
    void begin();

    /**
     * Read current battery percentage (blocking)
     */
    uint8_t readPercentage();

    /**
     * Read raw ADC value
     */
    uint16_t readRawADC();

    /**
     * Get last cached percentage (non-blocking)
     */
    uint8_t getLastPercentage() const { return _lastPercentage; }

    /**
     * Get last measured voltage
     */
    float getLastVoltage() const { return _lastVoltage; }

    /**
     * Check if battery is low (< 20%)
     */
    bool isLow() const { return _lastPercentage <= BATTERY_LOW_THRESHOLD; }

    /**
     * Check if battery is critical (< 10%)
     */
    bool isCritical() const { return _lastPercentage <= BATTERY_CRITICAL_THRESHOLD; }

    /**
     * Get alert type based on battery level
     */
    AlertType getAlertType() const;

    /**
     * Update reading (call periodically from FreeRTOS task)
     */
    void update();

private:
    uint8_t  _lastPercentage = 100;
    float    _lastVoltage = 4.2f;
    uint16_t _rawADC = 0;

    // Calibration
    float    _adcMultiplier = BATTERY_ADC_MAX_VOLTAGE / BATTERY_ADC_RESOLUTION;

    // Voltage-to-percentage lookup table (LiPo)
    struct VoltagePoint {
        float voltage;
        uint8_t percentage;
    };
    static const VoltagePoint _lut[];
    static const size_t _lutSize;

    /**
     * Convert ADC reading to voltage
     */
    float adcToVoltage(uint16_t adc);

    /**
     * Convert voltage to percentage using LUT
     */
    uint8_t voltageToPercentage(float voltage);
};

#endif // BATTERY_MONITOR_H
