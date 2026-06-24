#include "pairing.h"
#include "espnow_handler.h"
#include <esp_wifi.h>
#include <cstring>

// ============================================================
// Initialize pairing manager
// ============================================================
void PairingManager::begin() {
    _prefs.begin(NVS_NAMESPACE, false);

    // Generate helmet ID if not set
    _helmetID = generateHelmetID();
    Serial.printf("[PAIR] Helmet ID: %d\n", _helmetID);

    // Try to load saved pairing
    if (loadPairingFromNVS()) {
        Serial.println("[PAIR] Loaded saved pairing from NVS");
        _savedPairingLoaded = true;
        enterPaired();
    } else {
        Serial.println("[PAIR] No saved pairing, starting fresh");
        enterIdle();
    }
}

// ============================================================
// Generate helmet ID
// ============================================================
uint8_t PairingManager::generateHelmetID() {
    uint8_t storedID = _prefs.getUChar(NVS_KEY_HELMET_ID, 0);

    if (storedID == 0) {
        // Generate random ID
        storedID = (uint8_t)(esp_random() & 0xFF);
        if (storedID == 0) storedID = 1;  // Avoid 0
        _prefs.putUChar(NVS_KEY_HELMET_ID, storedID);
        Serial.printf("[PAIR] Generated new Helmet ID: %d\n", storedID);
    }

    return storedID;
}

// ============================================================
// Build pair request
// ============================================================
PairRequest PairingManager::buildPairRequest() {
    PairRequest req;
    req.helmet_id = _helmetID;
    req.channel = ESP_NOW_CHANNEL;

    // Get this device's MAC
    uint8_t mac[6];
    esp_wifi_get_mac(WIFI_STA, mac);
    memcpy(req.mac, mac, 6);

    memset(req.reserved, 0, sizeof(req.reserved));
    return req;
}

// ============================================================
// State machine transitions
// ============================================================
void PairingManager::enterIdle() {
    _state = STATE_IDLE;
    _retryCount = 0;
    _lastStateChange = millis();
    Serial.println("[PAIR] State: IDLE");
}

void PairingManager::enterRequesting() {
    _state = STATE_REQUESTING;
    _lastPairAttempt = millis();
    _lastStateChange = millis();
    Serial.println("[PAIR] State: REQUESTING");

    // Send pair request
    PairRequest req = buildPairRequest();
    _esphandler->sendPairRequest(req);
    Serial.printf("[PAIR] Sent pair request (attempt %d/%d)\n",
                  _retryCount + 1, MAX_REPAIR_ATTEMPTS);
}

void PairingManager::enterWaiting() {
    _state = STATE_WAITING;
    _lastStateChange = millis();
    Serial.println("[PAIR] State: WAITING");
}

void PairingManager::enterPaired() {
    _state = STATE_PAIRED;
    _retryCount = 0;
    _lastStateChange = millis();
    Serial.println("[PAIR] State: PAIRED");
}

void PairingManager::enterLost() {
    _state = STATE_LOST;
    _retryCount = 0;
    _lastStateChange = millis();
    Serial.println("[PAIR] State: LOST - attempting re-pairing");
}

// ============================================================
// Handle pair accept from box
// ============================================================
void PairingManager::handlePairAccept(const PairAccept &accept) {
    if (accept.helmet_id != _helmetID && accept.helmet_id != 0) {
        Serial.printf("[PAIR] Accept for helmet %d, not us (%d)\n",
                      accept.helmet_id, _helmetID);
        return;
    }

    if (accept.status == 0) {
        Serial.println("[PAIR] Pairing rejected by box");
        return;
    }

    // Store box MAC
    memcpy(_boxMAC, accept.box_mac, 6);

    // Set peer in ESP-NOW handler
    _esphandler->setPeerMAC(_boxMAC);

    // Save to NVS
    savePairingToNVS();

    enterPaired();
    Serial.println("[PAIR] Successfully paired with box!");
}

// ============================================================
// Lost connection - trigger re-pairing
// ============================================================
void PairingManager::lostConnection() {
    Serial.println("[PAIR] Connection lost!");
    _esphandler->removePeer();
    enterLost();
}

// ============================================================
// NVS persistence
// ============================================================
void PairingManager::savePairingToNVS() {
    _prefs.putBytes(NVS_KEY_BOX_MAC, _boxMAC, 6);
    Serial.printf("[PAIR] Saved box MAC to NVS: %02X:%02X:%02X:%02X:%02X:%02X\n",
                  _boxMAC[0], _boxMAC[1], _boxMAC[2],
                  _boxMAC[3], _boxMAC[4], _boxMAC[5]);
}

bool PairingManager::loadPairingFromNVS() {
    size_t len = _prefs.getBytesLength(NVS_KEY_BOX_MAC);

    if (len != 6) {
        Serial.println("[PAIR] No valid MAC in NVS");
        return false;
    }

    _prefs.getBytes(NVS_KEY_BOX_MAC, _boxMAC, 6);

    // Verify MAC is not all zeros or broadcast
    bool allZero = true;
    bool allFF = true;
    for (int i = 0; i < 6; i++) {
        if (_boxMAC[i] != 0) allZero = false;
        if (_boxMAC[i] != 0xFF) allFF = false;
    }

    if (allZero || allFF) {
        Serial.println("[PAIR] Invalid MAC in NVS");
        return false;
    }

    // Set peer
    _esphandler->setPeerMAC(_boxMAC);

    return true;
}

void PairingManager::clearPairingFromNVS() {
    _prefs.remove(NVS_KEY_BOX_MAC);
    Serial.println("[PAIR] Cleared pairing from NVS");
}

// ============================================================
// Main pairing loop
// ============================================================
void PairingManager::loop() {
    uint32_t now = millis();

    switch (_state) {
        case STATE_IDLE:
            // Wait before starting pair attempts
            if (now - _lastStateChange >= REPAIR_INTERVAL) {
                enterRequesting();
            }
            break;

        case STATE_REQUESTING:
            // Transition to waiting after sending request
            if (now - _lastPairAttempt >= 100) {
                enterWaiting();
            }
            break;

        case STATE_WAITING:
            // Check for timeout
            if (now - _lastStateChange >= PAIR_TIMEOUT) {
                _retryCount++;

                if (_retryCount >= MAX_REPAIR_ATTEMPTS) {
                    Serial.println("[PAIR] Max retries exceeded!");
                    // Will be handled by main loop for deep sleep
                    enterIdle();
                } else {
                    // Exponential backoff with max 30s
                    uint32_t backoff = REPAIR_INTERVAL * (1 << min(_retryCount, (uint8_t)3));
                    if (backoff > 30000) backoff = 30000;

                    Serial.printf("[PAIR] Retry %d in %dms\n", _retryCount, backoff);
                    _lastStateChange = now - PAIR_TIMEOUT + backoff;
                    enterIdle();
                }
            }
            break;

        case STATE_PAIRED:
            // Normal operation - check connection via heartbeat
            break;

        case STATE_LOST:
            // Start re-pairing sequence
            enterRequesting();
            break;

        default:
            break;
    }
}
