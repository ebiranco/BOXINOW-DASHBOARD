/**
 * @file config.h
 * @brief BOXINOW Smart Box - Configuration Header
 *
 * Central configuration for all peripherals, credentials,
 * pin assignments, and system parameters.
 */

#ifndef CONFIG_H
#define CONFIG_H

#include <Arduino.h>

// ============================================================================
// BOX IDENTITY
// ============================================================================

/** @brief Unique box identifier - read from EEPROM at boot */
#define BOX_ID              "BOX_001"
#define BOX_ID_LEN          16

/** @brief Firmware version for OTA checks */
#define FIRMWARE_VERSION    "1.0.0"

// ============================================================================
// NETWORK CREDENTIALS
// ============================================================================

/** @brief WiFi credentials (fallback / initial config) */
#define WIFI_SSID           "BOXINOW_AP"
#define WIFI_PASSWORD       "boxinow2026"

/** @brief MQTT Broker Configuration */
#define MQTT_BROKER         "mqtt.boxinow.com"
#define MQTT_PORT           8883
#define MQTT_USER           "box_client"
#define MQTT_PASSWORD       "box_secret_2026"
#define MQTT_CLIENT_PREFIX  "box_"

/** @brief MQTT Topics */
#define BOX_TELEMETRY_TOPIC "box/%s/telemetry"
#define BOX_ROUTE_TOPIC     "box/%s/route"
#define BOX_STATUS_TOPIC    "box/%s/status"
#define BOX_ALERT_TOPIC     "box/%s/alert"
#define BOX_OTA_TOPIC       "box/%s/ota"
#define BOX_COMMAND_TOPIC   "box/%s/command"

/** @brief MQTT Keepalive and buffer sizes */
#define MQTT_KEEPALIVE      60
#define MQTT_TX_BUFFER      2048
#define MQTT_RX_BUFFER      1024

// ============================================================================
// SENSOR PIN DEFINITIONS
// ============================================================================

/** @brief I2C Bus pins for MPU9250, BMP280 */
#define I2C_SDA             21
#define I2C_SCL             22
#define I2C_FREQ            400000

/** @brief ADC Pins for analog sensors */
#define PIN_AIR_QUALITY     36  // MQ-135 analog output
#define PIN_TEMP_COLD       34  // NTC thermistor cold zone
#define PIN_TEMP_HOT        35  // NTC thermistor hot zone

/** @brief DHT22 for humidity */
#define PIN_DHT22           25
#define DHT_TYPE            DHT22

/** @brief DS18B20 for cold zone precision */
#define PIN_DS18B20         26

// ============================================================================
// UART / SERIAL PIN DEFINITIONS
// ============================================================================

/** @brief SIM7600 4G Modem UART */
#define SIM7600_TX          17
#define SIM7600_RX          16
#define SIM7600_BAUD        115200
#define SIM7600_PWR_KEY     4
#define SIM7600_STATUS      39

/** @brief Android Display UART (UART1) */
#define DISPLAY_TX          43
#define DISPLAY_RX          44
#define DISPLAY_BAUD        115200

/** @brief GPS NEO-6M UART (SoftwareSerial) */
#define GPS_RX              14
#define GPS_TX              15
#define GPS_BAUD            9600

// ============================================================================
// ESP-NOW CONFIGURATION
// ============================================================================

/** @brief ESP-NOW channel (must match helmet) */
#define ESPNOW_CHANNEL      6

/** @brief AES-128 encryption key for ESP-NOW (shared with helmet) */
#define ESPNOW_AES_KEY      {0x2B,0x7E,0x15,0x16,0x28,0xAE,0xD2,0xA6, \
                             0xAB,0xF7,0x15,0x88,0x09,0xCF,0x4F,0x3C}

/** @brief Maximum paired helmets */
#define MAX_HELMETS         4

/** @brief ESP-NOW packet types */
#define ESPNOW_TYPE_HEARTBEAT   0x01
#define ESPNOW_TYPE_VOICE       0x02
#define ESPNOW_TYPE_PANIC       0x03
#define ESPNOW_TYPE_PAIR_REQ    0x10
#define ESPNOW_TYPE_PAIR_ACK    0x11
#define ESPNOW_TYPE_DATA        0x20

// ============================================================================
// FAN CONTROL (PWM)
// ============================================================================

/** @brief Cold zone fan pins */
#define FAN_COLD_PIN        12
#define FAN_COLD_PWM_CH     0
#define FAN_COLD_PWM_FREQ   25000

/** @brief Hot zone fan pins */
#define FAN_HOT_PIN         13
#define FAN_HOT_PWM_CH      1
#define FAN_HOT_PWM_FREQ    25000

/** @brief Fan PWM configuration */
#define FAN_PWM_RES         8       // 8-bit resolution (0-255)
#define FAN_MIN_SPEED       50      // Minimum PWM to overcome stall
#define FAN_MAX_SPEED       255

/** @brief Temperature targets (Celsius) */
#define TARGET_TEMP_COLD    4.0f
#define TARGET_TEMP_HOT     65.0f
#define TEMP_SAFETY_MAX     80.0f

/** @brief PID Constants for cold zone */
#define PID_COLD_KP         2.0f
#define PID_COLD_KI         0.5f
#define PID_COLD_KD         0.1f

/** @brief PID Constants for hot zone */
#define PID_HOT_KP          2.0f
#define PID_HOT_KI          0.5f
#define PID_HOT_KD          0.1f

// ============================================================================
// TELEMETRY & TIMING
// ============================================================================

/** @brief Telemetry publish interval (ms) */
#define TELEMETRY_INTERVAL  5000

/** @brief Sensor read interval (ms) */
#define SENSOR_INTERVAL     2000

/** @brief GPS read interval (ms) */
#define GPS_INTERVAL        1000

/** @brief Heartbeat interval for ESP-NOW (ms) */
#define HEARTBEAT_INTERVAL  2000

/** @brief OTA check interval (ms) - 1 hour */
#define OTA_CHECK_INTERVAL  3600000

/** @brief OTA server URL */
#define OTA_SERVER_URL      "https://ota.boxinow.com/firmware"
#define OTA_VERSION_URL     "https://ota.boxinow.com/version.json"

// ============================================================================
// FREERTOS TASK CONFIGURATION
// ============================================================================

/** @brief Task stack sizes (bytes) */
#define STACK_SIZE_SENSOR       4096
#define STACK_SIZE_GPS          4096
#define STACK_SIZE_MQTT         8192
#define STACK_SIZE_ESPNOW       4096
#define STACK_SIZE_FAN          4096
#define STACK_SIZE_DISPLAY      4096
#define STACK_SIZE_OTA          8192

/** @brief Task priorities (higher = more important) */
#define PRIORITY_OTA            1
#define PRIORITY_FAN            1
#define PRIORITY_SENSOR         2
#define PRIORITY_ESPNOW         2
#define PRIORITY_DISPLAY        2
#define PRIORITY_GPS            3
#define PRIORITY_MQTT           4

/** @brief Watchdog timeout (seconds) */
#define WDT_TIMEOUT             30

// ============================================================================
// LORA MESH (Placeholder)
// ============================================================================

#define LORA_SS_PIN         5
#define LORA_RST_PIN        14
#define LORA_DIO0_PIN       26
#define LORA_FREQUENCY      433E6
#define LORA_MESH_CHANNEL   0

// ============================================================================
// UART DISPLAY COMMANDS
// ============================================================================

#define CMD_NAVIGATION_START    "NAV_START"
#define CMD_NAVIGATION_STOP     "NAV_STOP"
#define CMD_PANIC_ALERT         "PANIC"
#define CMD_TELEMETRY_UPDATE    "TEL_UPDATE"
#define CMD_ROUTE_UPDATE        "ROUTE_UPDATE"

// ============================================================================
// DEBUG MACROS
// ============================================================================

#ifdef BOX_DEBUG
    #define DBG_PRINT(fmt, ...) Serial.printf("[BOX][%lu] " fmt "\n", millis(), ##__VA_ARGS__)
    #define DBG_PRINTLN(msg)   Serial.println("[BOX] " msg)
#else
    #define DBG_PRINT(fmt, ...)
    #define DBG_PRINTLN(msg)
#endif

#endif // CONFIG_H
