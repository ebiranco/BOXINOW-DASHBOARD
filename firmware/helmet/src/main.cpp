/**
 * BOXINOW Helmet Firmware
 * 
 * ESP32-based smart helmet for food delivery box management.
 * Communicates with box via ESP-NOW with AES-128 encryption.
 * 
 * Features:
 * - Battery monitoring with low/critical alerts
 * - ESP-NOW encrypted communication
 * - Automatic pairing and re-pairing
 * - Panic button
 * - Voice alert capability
 * - Status LED indicators
 * 
 * FreeRTOS Tasks:
 * - vTaskBatteryMonitor: Reads battery every 5s
 * - vTaskESPNow: Manages ESP-NOW communication
 * - vTaskAlerts: Handles buzzer/LED patterns
 * - vTaskPairing: Manages pairing state machine
 */

#include <Arduino.h>
#include <esp_now.h>
#include <esp_wifi.h>
#include <Wire.h>
#include <Preferences.h>

#include "config.h"
#include "types.h"
#include "espnow_handler.h"
#include "battery_monitor.h"
#include "alert_handler.h"
#include "pairing.h"

// ============================================================
// Global Objects
// ============================================================
ESPNowHandler   espNowHandler;
BatteryMonitor  batteryMonitor;
AlertHandler    alertHandler;
PairingManager  pairingManager(&espNowHandler);

// ============================================================
// Task Handles
// ============================================================
TaskHandle_t xTaskBatteryHandle = NULL;
TaskHandle_t xTaskESPNowHandle = NULL;
TaskHandle_t xTaskAlertsHandle = NULL;
TaskHandle_t xTaskPairingHandle = NULL;

// ============================================================
// Shared State
// ============================================================
volatile bool     panicPressed = false;
volatile bool     voiceAlertTriggered = false;
volatile uint32_t lastHeartbeat = 0;
volatile uint32_t lastResponse = 0;
volatile bool     connectionLost = false;

// ============================================================
// Panic Button ISR
// ============================================================
void IRAM_ATTR panicButtonISR() {
    static uint32_t lastPress = 0;
    uint32_t now = millis();

    // Debounce 300ms
    if (now - lastPress > 300) {
        panicPressed = true;
        lastPress = now;
    }
}

// ============================================================
// ESP-NOW Callbacks
// ============================================================
void onBoxCommand(const BoxCommand &cmd) {
    lastResponse = millis();

    switch (cmd.command_type) {
        case CMD_VOICE_ALERT:
            voiceAlertTriggered = true;
            Serial.println("[MAIN] Voice alert received from box");
            break;

        case CMD_PANIC_ACK:
            Serial.println("[MAIN] Panic acknowledged by box");
            break;

        case CMD_HEARTBEAT:
            // Response to our heartbeat
            lastResponse = millis();
            break;

        case CMD_SHUTDOWN:
            Serial.println("[MAIN] Shutdown command received");
            // Enter deep sleep
            esp_deep_sleep_start();
            break;

        default:
            Serial.printf("[MAIN] Unknown command: 0x%02X\n", cmd.command_type);
            break;
    }
}

void onPairAccept(const PairAccept &accept) {
    pairingManager.handlePairAccept(accept);
    alertHandler.pairConfirmBeep();
}

void onConnectionLost() {
    connectionLost = true;
    Serial.println("[MAIN] Connection lost with box");
}

// ============================================================
// FreeRTOS Task: Battery Monitor
// ============================================================
void vTaskBatteryMonitor(void *pvParameters) {
    TickType_t xLastWakeTime = xTaskGetTickCount();

    Serial.println("[TASK] Battery monitor task started");

    for (;;) {
        batteryMonitor.update();

        // Check battery alerts
        AlertType batteryAlert = batteryMonitor.getAlertType();
        if (batteryAlert != ALERT_NONE && !alertHandler.isAlertActive()) {
            alertHandler.startAlert(batteryAlert);
        }

        vTaskDelayUntil(&xLastWakeTime, pdMS_TO_TICKS(BATTERY_READ_INTERVAL));
    }
}

// ============================================================
// FreeRTOS Task: ESP-NOW Communication
// ============================================================
void vTaskESPNow(void *pvParameters) {
    TickType_t xLastWakeTime = xTaskGetTickCount();

    Serial.println("[TASK] ESP-NOW task started");

    for (;;) {
        if (pairingManager.isPaired()) {
            // Build and send heartbeat payload
            HelmetPayload payload;
            payload.battery_pct = batteryMonitor.getLastPercentage();
            payload.signal_strength = espNowHandler.getLastRSSI();
            payload.paired = 1;
            payload.panic_pressed = panicPressed ? 1 : 0;
            payload.voice_alert = voiceAlertTriggered ? 1 : 0;
            payload.helmet_id = pairingManager.getHelmetID();
            memset(payload.reserved, 0, sizeof(payload.reserved));

            // Send payload
            if (espNowHandler.sendPayload(payload)) {
                lastHeartbeat = millis();
            }

            // Clear voice alert flag after sending
            voiceAlertTriggered = false;

            // Check for connection loss
            if (millis() - lastResponse > CONNECTION_LOST_TIMEOUT) {
                pairingManager.lostConnection();
                connectionLost = true;
            }
        }

        // Process incoming data
        espNowHandler.loop();

        vTaskDelayUntil(&xLastWakeTime, pdMS_TO_TICKS(HEARTBEAT_INTERVAL));
    }
}

// ============================================================
// FreeRTOS Task: Alert Handler
// ============================================================
void vTaskAlerts(void *pvParameters) {
    TickType_t xLastWakeTime = xTaskGetTickCount();

    Serial.println("[TASK] Alert handler task started");

    for (;;) {
        // Handle panic button
        if (panicPressed) {
            alertHandler.startPanic();
            panicPressed = false;
            Serial.println("[ALERT] Panic mode activated!");
        }

        // Update LED state
        alertHandler.updateLED(pairingManager.getState(), batteryMonitor.getLastPercentage());

        // Process alert patterns
        alertHandler.loop();

        vTaskDelayUntil(&xLastWakeTime, pdMS_TO_TICKS(50));
    }
}

// ============================================================
// FreeRTOS Task: Pairing Manager
// ============================================================
void vTaskPairing(void *pvParameters) {
    TickType_t xLastWakeTime = xTaskGetTickCount();

    Serial.println("[TASK] Pairing manager task started");

    for (;;) {
        pairingManager.loop();

        // Check if max retries exceeded
        if (pairingManager.maxRetriesExceeded() &&
            pairingManager.getState() == STATE_IDLE) {
            Serial.println("[PAIR] Max retries exceeded, entering deep sleep");
            delay(1000);
            esp_deep_sleep_start();
        }

        vTaskDelayUntil(&xLastWakeTime, pdMS_TO_TICKS(100));
    }
}

// ============================================================
// Setup
// ============================================================
void setup() {
    Serial.begin(115200);
    delay(1000);

    Serial.println("========================================");
    Serial.println("  BOXINOW Helmet Firmware v1.0");
    Serial.println("========================================");

    // Initialize panic button with interrupt
    pinMode(PIN_PANIC_BUTTON, INPUT_PULLUP);
    attachInterrupt(digitalPinToInterrupt(PIN_PANIC_BUTTON), panicButtonISR, FALLING);

    // Initialize peripherals
    batteryMonitor.begin();
    alertHandler.begin();

    // Initialize ESP-NOW
    if (!espNowHandler.begin(ESP_NOW_CHANNEL)) {
        Serial.println("[INIT] ESP-NOW init failed! Restarting...");
        delay(2000);
        ESP.restart();
    }

    // Register callbacks
    espNowHandler.onCommand(onBoxCommand);
    espNowHandler.onPairAccept(onPairAccept);
    espNowHandler.onConnectionLost(onConnectionLost);

    // Initialize pairing
    pairingManager.begin();

    Serial.println("[INIT] Creating FreeRTOS tasks...");

    // Create FreeRTOS tasks
    xTaskCreatePinnedToCore(
        vTaskBatteryMonitor,
        "BatteryMon",
        TASK_STACK_SIZE_MEDIUM,
        NULL,
        TASK_PRIORITY_LOW,
        &xTaskBatteryHandle,
        0  // Core 0
    );

    xTaskCreatePinnedToCore(
        vTaskESPNow,
        "ESPNow",
        TASK_STACK_SIZE_LARGE,
        NULL,
        TASK_PRIORITY_HIGH,
        &xTaskESPNowHandle,
        1  // Core 1
    );

    xTaskCreatePinnedToCore(
        vTaskAlerts,
        "Alerts",
        TASK_STACK_SIZE_SMALL,
        NULL,
        TASK_PRIORITY_MEDIUM,
        &xTaskAlertsHandle,
        0  // Core 0
    );

    xTaskCreatePinnedToCore(
        vTaskPairing,
        "Pairing",
        TASK_STACK_SIZE_MEDIUM,
        NULL,
        TASK_PRIORITY_MEDIUM,
        &xTaskPairingHandle,
        0  // Core 0
    );

    Serial.println("[INIT] All tasks created successfully");
    Serial.println("========================================");
}

// ============================================================
// Main Loop (empty - FreeRTOS tasks handle everything)
// ============================================================
void loop() {
    // FreeRTOS tasks handle all processing
    vTaskDelay(pdMS_TO_TICKS(1000));
}
