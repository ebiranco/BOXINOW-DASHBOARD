/**
 * @file sensors.cpp
 * @brief BOXINOW Smart Box - Sensors Manager Implementation
 */

#include "sensors.h"

// ============================================================================
// KALMAN FILTER IMPLEMENTATION
// ============================================================================

KalmanFilter::KalmanFilter(float process_noise, float measurement_noise,
                           float initial_estimate)
    : _q(process_noise), _r(measurement_noise),
      _x(initial_estimate), _p(1.0f), _k(0.0f) {}

float KalmanFilter::update(float measurement) {
    // Prediction update
    _p += _q;

    // Measurement update
    _k = _p / (_p + _r);
    _x += _k * (measurement - _x);
    _p *= (1.0f - _k);

    return _x;
}

void KalmanFilter::reset() {
    _x = 0.0f;
    _p = 1.0f;
    _k = 0.0f;
}

// ============================================================================
// SENSORS MANAGER IMPLEMENTATION
// ============================================================================

SensorsManager::SensorsManager()
    : _initialized(false),
      _kalman_cold(0.01f, 0.1f),
      _kalman_hot(0.01f, 0.1f),
      _kalman_air(0.02f, 0.15f),
      _kalman_humidity(0.01f, 0.1f),
      _adc_resolution(4095.0f),
      _adc_ref_voltage(3.3f) {}

bool SensorsManager::init() {
    DBG_PRINTLN("Initializing sensors...");

    initI2C();

    bool mpu_ok = initMPU9250();
    bool bmp_ok = initBMP280();

    // Initialize ADC
    analogReadResolution(12);
    analogSetAttenuation(ADC_11db);
    pinMode(PIN_AIR_QUALITY, INPUT);
    pinMode(PIN_TEMP_COLD, INPUT);
    pinMode(PIN_TEMP_HOT, INPUT);

    _initialized = mpu_ok || bmp_ok; // At minimum need one IMU

    if (_initialized) {
        DBG_PRINTLN("Sensors initialized successfully");
    } else {
        DBG_PRINTLN("WARNING: Some sensors failed to initialize");
        _initialized = true; // Continue with available sensors
    }

    return _initialized;
}

void SensorsManager::initI2C() {
    Wire.begin(I2C_SDA, I2C_SCL, I2C_FREQ);
    DBG_PRINT("I2C initialized on SDA=%d SCL=%d\n", I2C_SDA, I2C_SCL);
}

bool SensorsManager::initMPU9250() {
    DBG_PRINTLN("Initializing MPU9250...");

    if (!_mpu.begin(MPU9250_I2CADDR_DEFAULT, &Wire)) {
        DBG_PRINTLN("Failed to find MPU9250");
        return false;
    }

    _mpu.setAccelRange(MPU9250_ACCEL_RANGE_4_G);
    _mpu.setGyroRange(MPU9250_GYRO_RANGE_250_DPS);
    _mpu.setDlpfBandwidth(MPU9250_DLPF_BANDWIDTH_20_HZ);
    _mpu.setSrate(MPU9250_SAMPLE_RATE_DIV_20);

    DBG_PRINTLN("MPU9250 initialized");
    return true;
}

bool SensorsManager::initBMP280() {
    DBG_PRINTLN("Initializing BMP280...");

    if (!_bmp.begin(BMP280_ADDRESS_ALT)) {
        DBG_PRINTLN("Failed to find BMP280");
        return false;
    }

    _bmp.setSampling(Adafruit_BMP280::MODE_NORMAL,
                     Adafruit_BMP280::SAMPLING_X2,
                     Adafruit_BMP280::SAMPLING_X16,
                     Adafruit_BMP280::FILTER_X16,
                     Adafruit_BMP280::STANDBY_MS_500);

    DBG_PRINTLN("BMP280 initialized");
    return true;
}

bool SensorsManager::readMPU9250(SensorReadings& data) {
    sensors_event_t accel_event, gyro_event, mag_event;
    _mpu.getEvent(&accel_event, &gyro_event, &mag_event);

    data.accel.x = accel_event.acceleration.x;
    data.accel.y = accel_event.acceleration.y;
    data.accel.z = accel_event.acceleration.z;

    data.gyro.x = gyro_event.gyro.x;
    data.gyro.y = gyro_event.gyro.y;
    data.gyro.z = gyro_event.gyro.z;

    data.mag.x = mag_event.magnetic.x;
    data.mag.y = mag_event.magnetic.y;
    data.mag.z = mag_event.magnetic.z;

    return true;
}

bool SensorsManager::readBMP280(SensorReadings& data) {
    data.bmp_temperature = _bmp.readTemperature();
    data.bmp_pressure = _bmp.readPressure() / 100.0f; // hPa
    return true;
}

float SensorsManager::readTemperatureCold() {
    uint16_t adc_raw = analogRead(PIN_TEMP_COLD);
    float voltage = adcToVoltage(adc_raw);

    // NTC thermistor calculation (10kΩ at 25°C, B=3950)
    float resistance = (voltage * 10000.0f) / (_adc_ref_voltage - voltage);
    float temp = ntcToTemperature(resistance);

    return _kalman_cold.update(temp);
}

float SensorsManager::readTemperatureHot() {
    uint16_t adc_raw = analogRead(PIN_TEMP_HOT);
    float voltage = adcToVoltage(adc_raw);

    // NTC thermistor calculation
    float resistance = (voltage * 10000.0f) / (_adc_ref_voltage - voltage);
    float temp = ntcToTemperature(resistance);

    return _kalman_hot.update(temp);
}

float SensorsManager::readAirQuality() {
    uint16_t adc_raw = analogRead(PIN_AIR_QUALITY);
    float voltage = adcToVoltage(adc_raw);

    // MQ-135 approximate AQI conversion
    // Based on typical MQ-135 response curve
    float ratio = voltage / _adc_ref_voltage;
    float aqi = ratio * 500.0f; // Simplified linear mapping

    return _kalman_air.update(aqi);
}

float SensorsManager::readCPUtemp() {
    // ESP32-S3 internal temperature sensor
#if CONFIG_IDF_TARGET_ESP32S3
    // Use built-in temperature sensor
    uint32_t temp_raw = TEMPERATURE_SENSOR_REG_READ;
    float temp = (temp_raw - 32) / 1.8f; // Convert to Celsius
    return temp;
#else
    // Fallback: read from BMP280 as proxy
    return _bmp.readTemperature();
#endif
}

float SensorsManager::readHumidity() {
    // DHT22 reading (if connected)
    // For now, use BMP280 as placeholder
    float humidity = 50.0f; // Default

    // TODO: Implement DHT22 reading
    // DHT dht(PIN_DHT22, DHT_TYPE);
    // humidity = dht.readHumidity();

    return _kalman_humidity.update(humidity);
}

SensorReadings SensorsManager::readAll() {
    SensorReadings readings;
    readings.timestamp = millis();

    if (_initialized) {
        readMPU9250(readings);
        readBMP280(readings);
    }

    readings.temp_cold = readTemperatureCold();
    readings.temp_hot = readTemperatureHot();
    readings.air_quality = readAirQuality();
    readings.cpu_temp = readCPUtemp();
    readings.humidity = readHumidity();

    return readings;
}

float SensorsManager::adcToVoltage(uint16_t adc_raw) {
    return ((float)adc_raw / _adc_resolution) * _adc_ref_voltage;
}

float SensorsManager::ntcToTemperature(float resistance) {
    // Steinhart-Hart equation for NTC thermistor
    // 1/T = 1/T0 + (1/B) * ln(R/R0)
    const float T0 = 298.15f;   // 25°C in Kelvin
    const float R0 = 10000.0f;  // 10kΩ at 25°C
    const float B = 3950.0f;    // Beta coefficient

    float temp_k = 1.0f / (1.0f/T0 + (1.0f/B) * log(resistance/R0));
    return temp_k - 273.15f; // Convert to Celsius
}
