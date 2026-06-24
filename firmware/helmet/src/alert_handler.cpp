#include "alert_handler.h"
#include <Arduino.h>

// ============================================================
// Initialize GPIO
// ============================================================
void AlertHandler::begin() {
    // Buzzer
    pinMode(PIN_BUZZER, OUTPUT);
    digitalWrite(PIN_BUZZER, LOW);

    // LEDs
    pinMode(PIN_LED_STATUS, OUTPUT);
    pinMode(PIN_LED_GREEN, OUTPUT);
    pinMode(PIN_LED_BLUE, OUTPUT);
    pinMode(PIN_LED_RED, OUTPUT);

    // All LEDs off initially
    allLEDsOff();

    Serial.println("[ALERT] GPIO initialized");
}

// ============================================================
// Set LED states
// ============================================================
void AlertHandler::setLEDs(bool red, bool green, bool blue) {
    digitalWrite(PIN_LED_RED, red ? HIGH : LOW);
    digitalWrite(PIN_LED_GREEN, green ? HIGH : LOW);
    digitalWrite(PIN_LED_BLUE, blue ? HIGH : LOW);
    digitalWrite(PIN_LED_STATUS, (red || green || blue) ? HIGH : LOW);
}

void AlertHandler::allLEDsOff() {
    setLEDs(false, false, false);
}

// ============================================================
// Start alert pattern
// ============================================================
void AlertHandler::startAlert(AlertType type) {
    _currentAlert = type;
    _lastToggle = millis();
    _buzzerState = false;
}

// ============================================================
// Stop all alerts
// ============================================================
void AlertHandler::stopAll() {
    _currentAlert = ALERT_NONE;
    _panicActive = false;
    digitalWrite(PIN_BUZZER, LOW);
    _buzzerState = false;
}

// ============================================================
// Update LED based on state
// ============================================================
void AlertHandler::updateLED(PairingState state, uint8_t batteryPct) {
    if (_panicActive) {
        // Red solid in panic mode
        setLEDs(true, false, false);
        return;
    }

    if (batteryPct <= BATTERY_CRITICAL_THRESHOLD) {
        // Red blinking for critical battery
        setLEDs(_ledState, false, false);
        return;
    }

    if (batteryPct <= BATTERY_LOW_THRESHOLD) {
        // Red blinking for low battery
        setLEDs(_ledState, false, false);
        return;
    }

    switch (state) {
        case STATE_PAIRED:
            // Green solid when paired
            setLEDs(false, true, false);
            break;

        case STATE_REQUESTING:
        case STATE_WAITING:
            // Blue fast blinking when searching
            setLEDs(false, false, _ledState);
            break;

        case STATE_LOST:
            // Blue slow blinking when trying to reconnect
            setLEDs(_ledState, false, false);  // Red slow for lost
            break;

        case STATE_IDLE:
        default:
            allLEDsOff();
            break;
    }
}

// ============================================================
// Panic mode
// ============================================================
void AlertHandler::startPanic() {
    _panicActive = true;
    _currentAlert = ALERT_PANIC;
    _lastToggle = millis();
    _buzzerState = false;
}

void AlertHandler::stopPanic() {
    _panicActive = false;
    _currentAlert = ALERT_NONE;
    digitalWrite(PIN_BUZZER, LOW);
    _buzzerState = false;
}

// ============================================================
// Pair confirmation beep
// ============================================================
void AlertHandler::pairConfirmBeep() {
    // Two quick beeps
    digitalWrite(PIN_BUZZER, HIGH);
    delay(BUZZ_BEEP_SHORT);
    digitalWrite(PIN_BUZZER, LOW);
    delay(BUZZ_PAUSE_SHORT);
    digitalWrite(PIN_BUZZER, HIGH);
    delay(BUZZ_BEEP_SHORT);
    digitalWrite(PIN_BUZZER, LOW);
}

// ============================================================
// Main loop - handle alert patterns
// ============================================================
void AlertHandler::loop() {
    uint32_t now = millis();

    // LED toggle for blinking patterns
    if (now - _lastToggle >= LED_BLINK_SEARCHING) {
        _ledState = !_ledState;
        _lastToggle = now;

        // Update LED based on state
        // (This is simplified; real impl would track LED pattern separately)
    }

    // Buzzer pattern for active alerts
    switch (_currentAlert) {
        case ALERT_VOICE:
            // Short beep sequence: beep-beep-beep
            if (now - _lastToggle >= BUZZ_BEEP_SHORT + BUZZ_PAUSE_SHORT) {
                _buzzerState = !_buzzerState;
                digitalWrite(PIN_BUZZER, _buzzerState ? HIGH : LOW);
                _lastToggle = now;

                // Auto-stop after 1 second
                static uint32_t voiceStart = 0;
                if (voiceStart == 0) voiceStart = now;
                if (now - voiceStart >= 1000) {
                    stopAll();
                    voiceStart = 0;
                }
            }
            break;

        case ALERT_PANIC:
            // Continuous rapid beeping
            if (now - _lastToggle >= BUZZ_PANIC_INTERVAL) {
                _buzzerState = !_buzzerState;
                digitalWrite(PIN_BUZZER, _buzzerState ? HIGH : LOW);
                _lastToggle = now;
            }
            break;

        case ALERT_LOW_BATTERY:
            // Single beep every 30 seconds
            if (now - _lastLowBatteryBeep >= LOW_BATTERY_BEEP_INTERVAL) {
                digitalWrite(PIN_BUZZER, HIGH);
                delay(BUZZ_BEEP_MEDIUM);
                digitalWrite(PIN_BUZZER, LOW);
                _lastLowBatteryBeep = now;
            }
            break;

        case ALERT_CRITICAL_BATTERY:
            // Faster beep every 10 seconds
            if (now - _lastLowBatteryBeep >= 10000) {
                digitalWrite(PIN_BUZZER, HIGH);
                delay(BUZZ_BEEP_LONG);
                digitalWrite(PIN_BUZZER, LOW);
                _lastLowBatteryBeep = now;
            }
            break;

        case ALERT_PAIR_CONFIRM:
            pairConfirmBeep();
            stopAll();  // One-shot
            break;

        case ALERT_NONE:
        default:
            break;
    }
}
