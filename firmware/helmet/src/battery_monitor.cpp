#include "battery_monitor.h"
#include <Arduino.h>

// ============================================================
// LiPo Voltage-to-Percentage Lookup Table
// Based on typical LiPo discharge curve
// ============================================================
const BatteryMonitor::VoltagePoint BatteryMonitor::_lut[] = {
    {4.20, 100}, {4.15, 95}, {4.11, 90}, {4.08, 85},
    {4.02, 80},  {3.98, 75}, {3.95, 70}, {3.91, 65},
    {3.87, 60},  {3.85, 55}, {3.82, 50}, {3.80, 45},
    {3.79, 40},  {3.77, 35}, {3.75, 30}, {3.73, 25},
    {3.71, 20},  {3.69, 15}, {3.61, 10}, {3.29, 5},
    {3.00, 0}
};
const size_t BatteryMonitor::_lutSize = sizeof(BatteryMonitor::_lut) / sizeof(BatteryMonitor::_lut[0]);

// ============================================================
// Initialize ADC
// ============================================================
void BatteryMonitor::begin() {
    analogReadResolution(12);               // 12-bit ADC (0-4095)
    analogSetAttenuation(ADC_11db);         // Full range 0-3.3V
    analogSetPinAttenuation(PIN_BATTERY_ADC, ADC_11db);

    _adcMultiplier = BATTERY_ADC_MAX_VOLTAGE / BATTERY_ADC_RESOLUTION;

    // Initial reading
    update();

    Serial.printf("[BATT] Initialized. Voltage: %.2fV, Percentage: %d%%\n",
                  _lastVoltage, _lastPercentage);
}

// ============================================================
// Read raw ADC
// ============================================================
uint16_t BatteryMonitor::readRawADC() {
    // Take multiple readings and average for stability
    uint32_t sum = 0;
    const int samples = 16;

    for (int i = 0; i < samples; i++) {
        sum += analogRead(PIN_BATTERY_ADC);
        delayMicroseconds(100);
    }

    return sum / samples;
}

// ============================================================
// Convert ADC to voltage
// ============================================================
float BatteryMonitor::adcToVoltage(uint16_t adc) {
    float rawVoltage = adc * _adcMultiplier;
    return rawVoltage * BATTERY_VOLTAGE_DIVIDER;
}

// ============================================================
// Convert voltage to percentage using LUT
// ============================================================
uint8_t BatteryMonitor::voltageToPercentage(float voltage) {
    // Clamp to valid range
    if (voltage >= _lut[0].voltage) return _lut[0].percentage;
    if (voltage <= _lut[_lutSize - 1].voltage) return _lut[_lutSize - 1].percentage;

    // Linear interpolation between LUT entries
    for (size_t i = 0; i < _lutSize - 1; i++) {
        if (voltage >= _lut[i + 1].voltage && voltage <= _lut[i].voltage) {
            float range = _lut[i].voltage - _lut[i + 1].voltage;
            float pos = voltage - _lut[i + 1].voltage;
            float pct = _lut[i + 1].percentage +
                        (pos / range) * (_lut[i].percentage - _lut[i + 1].percentage);
            return (uint8_t)(pct + 0.5f);
        }
    }

    return 0;
}

// ============================================================
// Read percentage (blocking)
// ============================================================
uint8_t BatteryMonitor::readPercentage() {
    _rawADC = readRawADC();
    _lastVoltage = adcToVoltage(_rawADC);
    _lastPercentage = voltageToPercentage(_lastVoltage);
    return _lastPercentage;
}

// ============================================================
// Update (called from FreeRTOS task)
// ============================================================
void BatteryMonitor::update() {
    uint8_t oldPercentage = _lastPercentage;
    readPercentage();

    // Log significant changes
    if (abs((int)_lastPercentage - (int)oldPercentage) >= 5) {
        Serial.printf("[BATT] Voltage: %.2fV, Percentage: %d%%\n",
                      _lastVoltage, _lastPercentage);
    }

    // Critical battery warning
    if (_lastPercentage <= BATTERY_CRITICAL_THRESHOLD) {
        Serial.println("[BATT] CRITICAL: Battery below 10%!");
    } else if (_lastPercentage <= BATTERY_LOW_THRESHOLD) {
        Serial.println("[BATT] WARNING: Battery below 20%");
    }
}

// ============================================================
// Get alert type based on battery level
// ============================================================
AlertType BatteryMonitor::getAlertType() const {
    if (_lastPercentage <= BATTERY_CRITICAL_THRESHOLD) {
        return ALERT_CRITICAL_BATTERY;
    } else if (_lastPercentage <= BATTERY_LOW_THRESHOLD) {
        return ALERT_LOW_BATTERY;
    }
    return ALERT_NONE;
}
