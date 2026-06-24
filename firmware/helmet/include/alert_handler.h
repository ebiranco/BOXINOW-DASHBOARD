#ifndef ALERT_HANDLER_H
#define ALERT_HANDLER_H

#include <cstdint>
#include "config.h"
#include "types.h"

class AlertHandler {
public:
    AlertHandler() = default;
    ~AlertHandler() = default;

    /**
     * Initialize GPIO pins for buzzer and LEDs
     */
    void begin();

    /**
     * Start a specific alert pattern
     */
    void startAlert(AlertType type);

    /**
     * Stop all alerts
     */
    void stopAll();

    /**
     * Update LED state based on pairing status
     */
    void updateLED(PairingState state, uint8_t batteryPct);

    /**
     * Process ongoing alert patterns (call from FreeRTOS task)
     */
    void loop();

    /**
     * Check if an alert is currently active
     */
    bool isAlertActive() const { return _currentAlert != ALERT_NONE; }

    /**
     * Get current alert type
     */
    AlertType getCurrentAlert() const { return _currentAlert; }

    /**
     * Trigger panic mode
     */
    void startPanic();

    /**
     * Stop panic mode
     */
    void stopPanic();

    /**
     * Confirmation beep for successful pairing
     */
    void pairConfirmBeep();

private:
    AlertType _currentAlert = ALERT_NONE;
    AlertType _ledPattern = ALERT_NONE;
    uint32_t  _lastToggle = 0;
    bool      _buzzerState = false;
    bool      _ledState = false;
    bool      _panicActive = false;
    uint32_t  _lastLowBatteryBeep = 0;

    // LED control
    void setLEDs(bool red, bool green, bool blue);
    void allLEDsOff();
};

#endif // ALERT_HANDLER_H
