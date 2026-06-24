/**
 * @file main.cpp
 * @brief BOXINOW Smart Box - Main Firmware Entry Point
 *
 * ESP32-S3 Smart Box firmware with FreeRTOS concurrent tasks
 * for sensor reading, GPS, MQTT, ESP-NOW, fan control,
 * display forwarding, and OTA updates.
 */

#include <Arduino.h>
#include <Wire.h>
#include "config.h"
#include "types.h"
#include "utils.h"
#include "sensors.h"
#include "gps.h"
#include "mqtt_handler.h"
#include "sim7600.h"
#include "espnow_handler.h"
#include "fan_control.h"
#include "ota_handler.h"
#include "display_forwarder.h"
#include "lora_mesh.h"

// ============================================================================
// GLOBAL INSTANCES
// ============================================================================

SensorsManager sensors;
GPSManager gps;
MQTTHandler mqtt;
SIM7600Manager sim7600;
ESPNowHandler espnow;
FanController fanCtrl;
OTAHandler ota;
DisplayForwarder display;
LoRaMesh loraMesh;

// ============================================================================
// SHARED DATA STRUCTURES (Protected by mutexes)
// ============================================================================

/** @brief Mutex for sensor data access */
SemaphoreHandle_t xSensorMutex = NULL;

/** @brief Mutex for GPS data access */
SemaphoreHandle_t xGPSMutex = NULL;

/** @brief Mutex for telemetry data access */
SemaphoreHandle_t xTelemetryMutex = NULL;

/** @brief Mutex for route data access */
SemaphoreHandle_t xRouteMutex = NULL;

/** @brief Shared telemetry data */
TelemetryData globalTelemetry;

/** @brief Shared route data */
RouteData globalRoute;

/** @brief Current system state */
volatile SystemState currentState = STATE_BOOTING;

/** @brief Global panic flag */
volatile bool panicActive = false;

/** @brief Box uptime start time */
uint32_t bootTime = 0;

// ============================================================================
// TASK HANDLES
// ============================================================================

TaskHandle_t xTaskSensorHandle = NULL;
TaskHandle_t xTaskGPSHandle = NULL;
TaskHandle_t xTaskMQTTPublishHandle = NULL;
TaskHandle_t xTaskESPNowHandle = NULL;
TaskHandle_t xTaskFanControlHandle = NULL;
TaskHandle_t xTaskDisplayHandle = NULL;
TaskHandle_t xTaskOTAHandle = NULL;

// ============================================================================
// WATCHDOG TIMER
// ============================================================================

hw_timer_t* watchdogTimer = NULL;

/**
 * @brief Watchdog timer interrupt handler
 */
void IRAM_ATTR watchdogISR() {
    // Reset the system on watchdog timeout
    esp_restart();
}

// ============================================================================
// MQTT CALLBACK HANDLER
// ============================================================================

/**
 * @brief Handle incoming MQTT messages (route data, commands)
 * @param topic Received topic
 * @param payload Received payload
 * @param length Payload length
 */
void mqttMessageCallback(const char* topic, const uint8_t* payload,
                          size_t length) {
    // Create null-terminated string
    char message[length + 1];
    memcpy(message, payload, length);
    message[length] = '\0';

    DBG_PRINT("MQTT message on %s\n", topic);

    // Check if this is a route update
    if (strstr(topic, "/route")) {
        RouteData newRoute;
        if (jsonToRoute(message, newRoute)) {
            if (xSemaphoreTake(xRouteMutex, pdMS_TO_TICKS(100))) {
                globalRoute = newRoute;
                xSemaphoreGive(xRouteMutex);

                DBG_PRINT("Route updated: %s (%d waypoints)\n",
                          newRoute.order_id, newRoute.waypoint_count);

                // Forward to display
                display.sendRouteUpdate(newRoute);
            }
        }
    }
    // Check if this is a command
    else if (strstr(topic, "/command")) {
        StaticJsonDocument<256> doc;
        if (!deserializeJson(doc, message)) {
            const char* cmd = doc["cmd"] | "";

            if (strcmp(cmd, "panic_stop") == 0) {
                panicActive = false;
                fanCtrl.clearEmergencyStop();
            }
            else if (strcmp(cmd, "reboot") == 0) {
                ESP.restart();
            }
            else if (strcmp(cmd, "ota_check") == 0) {
                // Trigger OTA check from task
                xTaskNotify(xTaskOTAHandle, 0x01, eSetBits);
            }
        }
    }
}

// ============================================================================
// ESP-NOW CALLBACK HANDLER
// ============================================================================

/**
 * @brief Handle incoming ESP-NOW messages
 * @param source_id Source helmet ID
 * @param data Received data
 * @param len Data length
 */
void espnowMessageCallback(uint8_t source_id, uint8_t* data, size_t len) {
    DBG_PRINT("ESP-NOW from helmet %d: %d bytes\n", source_id, len);

    // Check for panic signal
    if (espnow.isPanicActive()) {
        panicActive = true;

        // Publish panic alert via MQTT
        mqtt.publishAlert(ALERT_PANIC, "Helmet panic signal activated");

        // Forward to display
        display.sendPanicAlert("HELP! Rider emergency detected");
    }
}

// ============================================================================
// FREERTOS TASKS
// ============================================================================

/**
 * @brief Task: Read all sensors periodically
 * @param pvParameters Task parameters (unused)
 *
 * Reads all sensors every 2 seconds including temperature,
 * air quality, humidity, MPU9250, and BMP280.
 * Stack size: 4096 bytes, Priority: 2
 */
void vTaskSensorRead(void* pvParameters) {
    TickType_t xLastWakeTime = xTaskGetTickCount();
    SensorReadings readings;

    DBG_PRINTLN("Sensor task started");

    for (;;) {
        // Feed watchdog
        timerWrite(watchdogTimer, 0);

        // Read all sensors
        readings = sensors.readAll();

        // Update global telemetry with mutex protection
        if (xSemaphoreTake(xTelemetryMutex, pdMS_TO_TICKS(100))) {
            globalTelemetry.sensors = readings;
            globalTelemetry.timestamp = millis();
            xSemaphoreGive(xTelemetryMutex);
        }

        // Debug output
        DBG_PRINT("Sensors: Cold=%.1f°C, Hot=%.1f°C, AQI=%.0f, Hum=%.1f%%\n",
                  readings.temp_cold, readings.temp_hot,
                  readings.air_quality, readings.humidity);

        // Wait for next cycle
        vTaskDelayUntil(&xLastWakeTime, pdMS_TO_TICKS(SENSOR_INTERVAL));
    }
}

/**
 * @brief Task: Read GPS data periodically
 * @param pvParameters Task parameters (unused)
 *
 * Reads and parses GPS NMEA sentences every 1 second.
 * Falls back to dead reckoning when GPS loses fix.
 * Stack size: 4096 bytes, Priority: 3
 */
void vTaskGPSRead(void* pvParameters) {
    TickType_t xLastWakeTime = xTaskGetTickCount();
    GPSData gpsData;

    DBG_PRINTLN("GPS task started");

    for (;;) {
        // Feed watchdog
        timerWrite(watchdogTimer, 0);

        // Read GPS
        if (gps.read()) {
            gpsData = gps.getData();

            // Update with dead reckoning if GPS lost
            if (!gpsData.valid && sensors.isReady()) {
                SensorReadings sensorData;
                if (xSemaphoreTake(xSensorMutex, pdMS_TO_TICKS(50))) {
                    sensorData = globalTelemetry.sensors;
                    xSemaphoreGive(xSensorMutex);
                }
                gps.updateDeadReckoning(
                    sensorData.accel.x, sensorData.accel.y,
                    sensorData.gyro.z
                );
                gpsData = gps.getEstimatedPosition();
            }

            // Update global telemetry
            if (xSemaphoreTake(xTelemetryMutex, pdMS_TO_TICKS(100))) {
                globalTelemetry.gps = gpsData;
                globalTelemetry.gps_fixed = gps.isFixed();
                xSemaphoreGive(xTelemetryMutex);
            }
        }

        // Wait for next cycle
        vTaskDelayUntil(&xLastWakeTime, pdMS_TO_TICKS(GPS_INTERVAL));
    }
}

/**
 * @brief Task: Publish telemetry via MQTT
 * @param pvParameters Task parameters (unused)
 *
 * Publishes complete telemetry data to MQTT broker every 5 seconds.
 * Stack size: 8192 bytes, Priority: 4
 */
void vTaskMQTTPublish(void* pvParameters) {
    TickType_t xLastWakeTime = xTaskGetTickCount();
    TelemetryData localTelemetry;

    DBG_PRINTLN("MQTT publish task started");

    // Wait for initial sensor data
    vTaskDelay(pdMS_TO_TICKS(3000));

    for (;;) {
        // Feed watchdog
        timerWrite(watchdogTimer, 0);

        // Check MQTT connection
        if (!mqtt.loop()) {
            DBG_PRINTLN("MQTT not connected, attempting reconnect");
            mqtt.reconnect();
        }

        // Copy telemetry data with mutex
        if (xSemaphoreTake(xTelemetryMutex, pdMS_TO_TICKS(100))) {
            localTelemetry = globalTelemetry;
            xSemaphoreGive(xTelemetryMutex);
        }

        // Update system info
        localTelemetry.uptime = (millis() - bootTime) / 1000;
        localTelemetry.free_heap = ESP.getFreeHeap();
        localTelemetry.mqtt_connected = mqtt.isConnected();
        localTelemetry.cellular_connected = sim7600.checkConnection();
        localTelemetry.signal_strength = sim7600.getSignalPercentage();

        // Get network info
        char operator_name[32] = {0};
        char rat[32] = {0};
        sim7600.getNetworkInfo(operator_name, rat);
        snprintf(localTelemetry.network, sizeof(localTelemetry.network),
                 "%s/%s", operator_name, rat);

        // Get helmet data
        for (uint8_t i = 0; i < MAX_HELMETS; i++) {
            const HelmetPayload* helmet = espnow.getHelmetData(i + 1);
            if (helmet) {
                localTelemetry.helmet = *helmet;
                break; // Use first active helmet
            }
        }

        // Get fan status
        localTelemetry.fans = fanCtrl.getStatus();

        // Get LoRa peers
        LoRaPeer peers[4];
        localTelemetry.lora_peer_count = loraMesh.getActivePeers(peers, 4);
        for (uint8_t i = 0; i < localTelemetry.lora_peer_count; i++) {
            localTelemetry.lora_peers[i] = peers[i];
        }

        // Publish telemetry
        if (mqtt.isConnected()) {
            mqtt.publishTelemetry(localTelemetry);
            DBG_PRINTLN("Telemetry published");
        }

        // Check for panic from helmet
        if (espnow.isPanicActive() && !panicActive) {
            panicActive = true;
            mqtt.publishAlert(ALERT_PANIC, "Helmet panic detected");
            display.sendPanicAlert("RIDER EMERGENCY");
        }

        // Wait for next cycle
        vTaskDelayUntil(&xLastWakeTime, pdMS_TO_TICKS(TELEMETRY_INTERVAL));
    }
}

/**
 * @brief Task: Handle ESP-NOW communication
 * @param pvParameters Task parameters (unused)
 *
 * Processes incoming ESP-NOW packets and sends heartbeats.
 * Stack size: 4096 bytes, Priority: 2
 */
void vTaskESPNow(void* pvParameters) {
    TickType_t xLastWakeTime = xTaskGetTickCount();
    uint32_t heartbeatCounter = 0;

    DBG_PRINTLN("ESP-NOW task started");

    for (;;) {
        // Feed watchdog
        timerWrite(watchdogTimer, 0);

        // Process incoming packets
        espnow.processIncoming();

        // Send heartbeat periodically
        heartbeatCounter++;
        if (heartbeatCounter >= (HEARTBEAT_INTERVAL / 100)) {
            espnow.sendHeartbeat();
            heartbeatCounter = 0;
        }

        // Wait for next cycle (100ms for responsive processing)
        vTaskDelayUntil(&xLastWakeTime, pdMS_TO_TICKS(100));
    }
}

/**
 * @brief Task: Fan control PID loop
 * @param pvParameters Task parameters (unused)
 *
 * Runs PID control for cold and hot zone fans.
 * Stack size: 4096 bytes, Priority: 1
 */
void vTaskFanControl(void* pvParameters) {
    TickType_t xLastWakeTime = xTaskGetTickCount();

    DBG_PRINTLN("Fan control task started");

    // Wait for sensor initialization
    vTaskDelay(pdMS_TO_TICKS(2000));

    for (;;) {
        // Feed watchdog
        timerWrite(watchdogTimer, 0);

        // Get current temperatures
        float temp_cold = 0, temp_hot = 0;

        if (xSemaphoreTake(xTelemetryMutex, pdMS_TO_TICKS(50))) {
            temp_cold = globalTelemetry.sensors.temp_cold;
            temp_hot = globalTelemetry.sensors.temp_hot;
            xSemaphoreGive(xTelemetryMutex);
        }

        // Update fan control
        fanCtrl.update(temp_cold, temp_hot);

        // Wait for next cycle (100ms for responsive PID)
        vTaskDelayUntil(&xLastWakeTime, pdMS_TO_TICKS(100));
    }
}

/**
 * @brief Task: Forward data to Android display
 * @param pvParameters Task parameters (unused)
 *
 * Sends telemetry and route updates to Android display via UART.
 * Stack size: 4096 bytes, Priority: 2
 */
void vTaskDisplay(void* pvParameters) {
    TickType_t xLastWakeTime = xTaskGetTickCount();
    uint32_t displayCounter = 0;

    DBG_PRINTLN("Display forwarder task started");

    // Wait for initialization
    vTaskDelay(pdMS_TO_TICKS(1000));

    for (;;) {
        // Feed watchdog
        timerWrite(watchdogTimer, 0);

        // Process incoming from display
        display.process();

        // Send telemetry updates periodically (every 2 seconds)
        displayCounter++;
        if (displayCounter >= 20) {
            TelemetryData localTelemetry;
            if (xSemaphoreTake(xTelemetryMutex, pdMS_TO_TICKS(50))) {
                localTelemetry = globalTelemetry;
                xSemaphoreGive(xTelemetryMutex);
            }

            display.sendTelemetryUpdate(localTelemetry);
            displayCounter = 0;
        }

        // Wait for next cycle (100ms)
        vTaskDelayUntil(&xLastWakeTime, pdMS_TO_TICKS(100));
    }
}

/**
 * @brief Task: OTA update checker
 * @param pvParameters Task parameters (unused)
 *
 * Checks for OTA updates periodically or on notification.
 * Stack size: 8192 bytes, Priority: 1
 */
void vTaskOTA(void* pvParameters) {
    TickType_t xLastWakeTime = xTaskGetTickCount();
    uint32_t otaCounter = 0;
    uint32_t notificationValue;

    DBG_PRINTLN("OTA task started");

    for (;;) {
        // Feed watchdog
        timerWrite(watchdogTimer, 0);

        // Check for notification (triggered by command)
        if (xTaskNotifyWait(0, 0xFFFFFFFF, &notificationValue, 0)) {
            if (notificationValue & 0x01) {
                DBG_PRINTLN("OTA check triggered by command");
                ota.performUpdate();
            }
        }

        // Periodic OTA check
        otaCounter++;
        if (otaCounter >= (OTA_CHECK_INTERVAL / 1000)) {
            DBG_PRINTLN("Checking for OTA updates...");
            ota.performUpdate();
            otaCounter = 0;
        }

        // Wait for 1 second
        vTaskDelayUntil(&xLastWakeTime, pdMS_TO_TICKS(1000));
    }
}

// ============================================================================
// INITIALIZATION
// ============================================================================

/**
 * @brief Initialize all system components
 */
void initSystem() {
    Serial.begin(115200);
    delay(1000);

    DBG_PRINTLN("========================================");
    DBG_PRINTLN("  BOXINOW Smart Box Firmware v" FIRMWARE_VERSION);
    DBG_PRINTLN("========================================");

    // Initialize box ID from compile-time or EEPROM
    strlcpy(globalTelemetry.box_id, BOX_ID, sizeof(globalTelemetry.box_id));

    // Create mutexes
    xSensorMutex = xSemaphoreCreateMutex();
    xGPSMutex = xSemaphoreCreateMutex();
    xTelemetryMutex = xSemaphoreCreateMutex();
    xRouteMutex = xSemaphoreCreateMutex();

    if (!xSensorMutex || !xGPSMutex || !xTelemetryMutex || !xRouteMutex) {
        DBG_PRINTLN("ERROR: Failed to create mutexes");
        ESP.restart();
    }

    // Initialize I2C
    Wire.begin(I2C_SDA, I2C_SCL, I2C_FREQ);

    // Initialize sensors
    DBG_PRINTLN("Initializing sensors...");
    if (!sensors.init()) {
        DBG_PRINTLN("WARNING: Sensor initialization failed");
    }

    // Initialize GPS
    DBG_PRINTLN("Initializing GPS...");
    if (!gps.init()) {
        DBG_PRINTLN("WARNING: GPS initialization failed");
    }

    // Initialize cellular modem
    DBG_PRINTLN("Initializing SIM7600 modem...");
    if (!sim7600.init()) {
        DBG_PRINTLN("WARNING: Modem initialization failed");
    }

    // Initialize MQTT (after modem)
    DBG_PRINTLN("Initializing MQTT...");
    if (mqtt.init(globalTelemetry.box_id)) {
        mqtt.setCallback(mqttMessageCallback);
    } else {
        DBG_PRINTLN("WARNING: MQTT initialization failed");
    }

    // Initialize ESP-NOW
    DBG_PRINTLN("Initializing ESP-NOW...");
    if (!espnow.init()) {
        DBG_PRINTLN("WARNING: ESP-NOW initialization failed");
    } else {
        espnow.setCallback(espnowMessageCallback);
    }

    // Initialize fan control
    DBG_PRINTLN("Initializing fan control...");
    if (!fanCtrl.init()) {
        DBG_PRINTLN("WARNING: Fan control initialization failed");
    }

    // Initialize display forwarder
    DBG_PRINTLN("Initializing display forwarder...");
    if (!display.init()) {
        DBG_PRINTLN("WARNING: Display forwarder initialization failed");
    }

    // Initialize LoRa mesh (placeholder)
    DBG_PRINTLN("Initializing LoRa mesh...");
    loraMesh.init();

    // Initialize OTA handler
    DBG_PRINTLN("Initializing OTA handler...");
    ota.init();

    DBG_PRINTLN("System initialization complete");
}

/**
 * @brief Create FreeRTOS tasks
 */
void createTasks() {
    DBG_PRINTLN("Creating FreeRTOS tasks...");

    // Sensor reading task
    xTaskCreatePinnedToCore(
        vTaskSensorRead,
        "SensorTask",
        STACK_SIZE_SENSOR,
        NULL,
        PRIORITY_SENSOR,
        &xTaskSensorHandle,
        0  // Core 0
    );

    // GPS reading task
    xTaskCreatePinnedToCore(
        vTaskGPSRead,
        "GPSTask",
        STACK_SIZE_GPS,
        NULL,
        PRIORITY_GPS,
        &xTaskGPSHandle,
        0  // Core 0
    );

    // MQTT publish task
    xTaskCreatePinnedToCore(
        vTaskMQTTPublish,
        "MQTTTask",
        STACK_SIZE_MQTT,
        NULL,
        PRIORITY_MQTT,
        &xTaskMQTTPublishHandle,
        1  // Core 1
    );

    // ESP-NOW task
    xTaskCreatePinnedToCore(
        vTaskESPNow,
        "ESPNowTask",
        STACK_SIZE_ESPNOW,
        NULL,
        PRIORITY_ESPNOW,
        &xTaskESPNowHandle,
        0  // Core 0
    );

    // Fan control task
    xTaskCreatePinnedToCore(
        vTaskFanControl,
        "FanTask",
        STACK_SIZE_FAN,
        NULL,
        PRIORITY_FAN,
        &xTaskFanControlHandle,
        0  // Core 0
    );

    // Display forwarder task
    xTaskCreatePinnedToCore(
        vTaskDisplay,
        "DisplayTask",
        STACK_SIZE_DISPLAY,
        NULL,
        PRIORITY_DISPLAY,
        &xTaskDisplayHandle,
        1  // Core 1
    );

    // OTA update task
    xTaskCreatePinnedToCore(
        vTaskOTA,
        "OTATask",
        STACK_SIZE_OTA,
        NULL,
        PRIORITY_OTA,
        &xTaskOTAHandle,
        1  // Core 1
    );

    DBG_PRINTLN("All tasks created successfully");
}

/**
 * @brief Initialize watchdog timer
 */
void initWatchdog() {
    watchdogTimer = timerBegin(0, 80, true); // 80 prescaler = 1MHz
    timerAttachInterrupt(watchdogTimer, &watchdogISR, true);
    timerAlarmWrite(watchdogTimer, WDT_TIMEOUT * 1000000, false);
    timerAlarmEnable(watchdogTimer);

    DBG_PRINT("Watchdog initialized: %d second timeout\n", WDT_TIMEOUT);
}

// ============================================================================
// ARDUINO SETUP & LOOP
// ============================================================================

/**
 * @brief Arduino setup - Initialize system and start tasks
 */
void setup() {
    bootTime = millis();
    currentState = STATE_BOOTING;

    initSystem();
    initWatchdog();
    createTasks();

    currentState = STATE_RUNNING;
    DBG_PRINTLN("System running - entering idle loop");
}

/**
 * @brief Arduino loop - Idle task (FreeRTOS handles the rest)
 */
void loop() {
    // All work is done in FreeRTOS tasks
    // This loop runs as the idle task

    // Feed watchdog
    timerWrite(watchdogTimer, 0);

    // Sleep to reduce power consumption
    vTaskDelay(pdMS_TO_TICKS(1000));
}
