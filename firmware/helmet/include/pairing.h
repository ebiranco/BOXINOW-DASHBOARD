#ifndef PAIRING_H
#define PAIRING_H

#include <cstdint>
#include <Preferences.h>
#include "config.h"
#include "types.h"

class ESPNowHandler; // Forward declaration

class PairingManager {
public:
    PairingManager(ESPNowHandler *esphandler) : _esphandler(esphandler) {}
    ~PairingManager() = default;

    /**
     * Initialize pairing manager, load saved pairing from NVS
     */
    void begin();

    /**
     * Main loop - manages pairing state machine
     */
    void loop();

    /**
     * Get current pairing state
     */
    PairingState getState() const { return _state; }

    /**
     * Get paired box MAC
     */
    const uint8_t* getBoxMAC() const { return _boxMAC; }

    /**
     * Get this helmet's ID
     */
    uint8_t getHelmetID() const { return _helmetID; }

    /**
     * Handle pair accept response from box
     */
    void handlePairAccept(const PairAccept &accept);

    /**
     * Report connection lost (call when timeout occurs)
     */
    void lostConnection();

    /**
     * Check if currently paired
     */
    bool isPaired() const { return _state == STATE_PAIRED; }

    /**
     * Check if max retries exceeded
     */
    bool maxRetriesExceeded() const { return _retryCount >= MAX_REPAIR_ATTEMPTS; }

    /**
     * Get current retry count
     */
    uint8_t getRetryCount() const { return _retryCount; }

private:
    ESPNowHandler *_esphandler;
    PairingState  _state = STATE_IDLE;
    uint8_t       _boxMAC[6] = {};
    uint8_t       _helmetID = 0;
    uint8_t       _retryCount = 0;
    uint32_t      _lastPairAttempt = 0;
    uint32_t      _lastStateChange = 0;
    bool          _savedPairingLoaded = false;

    Preferences   _prefs;

    // State machine methods
    void enterIdle();
    void enterRequesting();
    void enterWaiting();
    void enterPaired();
    void enterLost();

    // NVS persistence
    void savePairingToNVS();
    bool loadPairingFromNVS();
    void clearPairingFromNVS();

    /**
     * Generate a random helmet ID if not set
     */
    uint8_t generateHelmetID();

    /**
     * Build pair request packet
     */
    PairRequest buildPairRequest();
};

#endif // PAIRING_H
