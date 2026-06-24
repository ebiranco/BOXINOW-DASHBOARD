#ifndef CONFIG_H
#define CONFIG_H

#include <cstdint>

// ============================================================
// ESP-NOW Configuration
// ============================================================
#define ESP_NOW_CHANNEL        1
#define ESPNOW_WIFI_MODE       WIFI_STA
#define ENCRYPT_KEY_LEN        16   // AES-128

// Shared AES-128 key (must match box firmware)
static const uint8_t AES_KEY[ENCRYPT_KEY_LEN] = {
    0x2B, 0x7E, 0x15, 0x16, 0x28, 0xAE, 0xD2, 0xA6,
    0xAB, 0xF7, 0x15, 0x88, 0x09, 0xCF, 0x4F, 0x3C
};

// ============================================================
// Pin Definitions
// ============================================================
#define PIN_BATTERY_ADC       34    // ADC1_CH6 - voltage divider input
#define PIN_LED_STATUS        2     // Onboard LED (GPIO2)
#define PIN_LED_GREEN         12    // External green LED
#define PIN_LED_BLUE          13    // External blue LED
#define PIN_LED_RED           14    // External red LED
#define PIN_BUZZER            15    // Active buzzer
#define PIN_PANIC_BUTTON      16    // Panic button (active LOW with pull-up)
#define PIN_SPEAKER_DATA      25    // DAC/Speaker for future audio

// ============================================================
// Battery Configuration
// ============================================================
#define BATTERY_ADC_RESOLUTION  4095
#define BATTERY_ADC_MAX_VOLTAGE 3.3f    // ADC reference voltage
#define BATTERY_VOLTAGE_DIVIDER 2.0f    // Divider ratio (e.g., 100k/100k)
#define BATTERY_LIPO_MAX_VOLTAGE 4.2f
#define BATTERY_LIPO_MIN_VOLTAGE 3.0f
#define BATTERY_LOW_THRESHOLD    20     // Percentage
#define BATTERY_CRITICAL_THRESHOLD 10   // Percentage

// ============================================================
// Timing Configuration (ms)
// ============================================================
#define HEARTBEAT_INTERVAL        2000  // 2 seconds
#define BATTERY_READ_INTERVAL     5000  // 5 seconds
#define REPAIR_INTERVAL           5000  // 5 seconds between repair attempts
#define PAIR_TIMEOUT              10000 // 10s to wait for pair accept
#define CONNECTION_LOST_TIMEOUT   10000 // 10s no response = lost
#define MAX_REPAIR_ATTEMPTS       10
#define LOW_BATTERY_BEEP_INTERVAL 30000 // Beep every 30s on low battery

// ============================================================
// LED Blink Intervals (ms)
// ============================================================
#define LED_BLINK_SEARCHING      250    // Fast blink when searching
#define LED_BLINK_LOW_BATTERY    500    // Medium blink for low battery
#define LED_BLINK_PAIRING        100    // Very fast during pairing

// ============================================================
// Buzzer Pattern Timings (ms)
// ============================================================
#define BUZZ_BEEP_SHORT          100
#define BUZZ_BEEP_MEDIUM         200
#define BUZZ_BEEP_LONG           500
#define BUZZ_PAUSE_SHORT         100
#define BUZZ_PAUSE_MEDIUM        200
#define BUZZ_PAUSE_LONG          500
#define BUZZ_PANIC_INTERVAL      200    // Rapid panic beep

// ============================================================
// FreeRTOS Task Configuration
// ============================================================
#define TASK_STACK_SIZE_SMALL     2048
#define TASK_STACK_SIZE_MEDIUM    4096
#define TASK_STACK_SIZE_LARGE     8192
#define TASK_PRIORITY_LOW         1
#define TASK_PRIORITY_MEDIUM      2
#define TASK_PRIORITY_HIGH        3

// ============================================================
// NVS Namespace
// ============================================================
#define NVS_NAMESPACE           "helmet"
#define NVS_KEY_BOX_MAC         "box_mac"
#define NVS_KEY_HELMET_ID       "helmet_id"

// ============================================================
// Packet Configuration
// ============================================================
#define MAX_PAYLOAD_SIZE        250   // ESP-NOW max payload
#define PACKET_NONCE_SIZE       16

#endif // CONFIG_H
