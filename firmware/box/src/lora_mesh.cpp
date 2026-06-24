/**
 * @file lora_mesh.cpp
 * @brief BOXINOW Smart Box - LoRa Mesh Placeholder Implementation
 */

#include "lora_mesh.h"

// ============================================================================
// LORA MESH IMPLEMENTATION (PLACEHOLDER)
// ============================================================================

LoRaMesh::LoRaMesh()
    : _initialized(false),
      _peer_count(0) {
    memset(_peers, 0, sizeof(_peers));
}

bool LoRaMesh::init() {
    DBG_PRINTLN("LoRa mesh placeholder - not yet implemented");

    // TODO: Initialize LoRa module
    // LoRa.setPins(LORA_SS_PIN, LORA_RST_PIN, LORA_DIO0_PIN);
    // if (!LoRa.begin(LORA_FREQUENCY)) {
    //     DBG_PRINTLN("LoRa init failed");
    //     return false;
    // }

    _initialized = true;
    return true;
}

bool LoRaMesh::broadcastHeartbeat() {
    if (!_initialized) return false;

    // TODO: Implement LoRa heartbeat broadcast
    DBG_PRINTLN("LoRa heartbeat broadcast (placeholder)");

    // Cleanup stale peers periodically
    cleanupStalePeers(60000); // 60 second timeout

    return true;
}

bool LoRaMesh::sendToPeer(const char* peer_id, const uint8_t* data,
                            size_t len) {
    if (!_initialized) return false;

    // TODO: Implement LoRa unicast
    DBG_PRINT("LoRa send to %s (placeholder)\n", peer_id);

    return false;
}

void LoRaMesh::processIncoming() {
    if (!_initialized) return;

    // TODO: Implement LoRa packet reception and parsing
    // if (LoRa.parsePacket()) {
    //     // Process packet
    // }
}

void LoRaMesh::recordPeerSignal(const char* peer_id, int16_t rssi, float snr) {
    int idx = findPeer(peer_id);

    if (idx >= 0) {
        // Update existing peer
        _peers[idx].rssi = rssi;
        _peers[idx].snr = snr;
        _peers[idx].last_seen = millis();
    } else {
        // Add new peer
        addPeer(peer_id);
        idx = findPeer(peer_id);
        if (idx >= 0) {
            _peers[idx].rssi = rssi;
            _peers[idx].snr = snr;
            _peers[idx].last_seen = millis();
        }
    }
}

uint8_t LoRaMesh::getActivePeers(LoRaPeer* peers, uint8_t max_peers) const {
    uint8_t count = 0;

    for (uint8_t i = 0; i < _peer_count && count < max_peers; i++) {
        if (_peers[i].last_seen > 0) {
            peers[count++] = _peers[i];
        }
    }

    return count;
}

bool LoRaMesh::isPeerActive(const char* peer_id) const {
    int idx = findPeer(peer_id);
    if (idx < 0) return false;

    // Check if seen within last 60 seconds
    return (millis() - _peers[idx].last_seen) < 60000;
}

int16_t LoRaMesh::getPeerRSSI(const char* peer_id) const {
    int idx = findPeer(peer_id);
    if (idx < 0) return 0;

    return _peers[idx].rssi;
}

// ============================================================================
// PRIVATE METHODS
// ============================================================================

int LoRaMesh::findPeer(const char* peer_id) const {
    for (uint8_t i = 0; i < _peer_count; i++) {
        if (strcmp(_peers[i].box_id, peer_id) == 0) {
            return i;
        }
    }
    return -1;
}

bool LoRaMesh::addPeer(const char* peer_id) {
    if (_peer_count >= MAX_MESH_PEERS) return false;

    strlcpy(_peers[_peer_count].box_id, peer_id,
            sizeof(_peers[0].box_id));
    _peers[_peer_count].last_seen = millis();
    _peer_count++;

    DBG_PRINT("LoRa peer added: %s\n", peer_id);
    return true;
}

void LoRaMesh::cleanupStalePeers(uint32_t timeout_ms) {
    uint32_t now = millis();

    for (uint8_t i = 0; i < _peer_count; i++) {
        if ((now - _peers[i].last_seen) > timeout_ms) {
            DBG_PRINT("LoRa peer stale: %s\n", _peers[i].box_id);

            // Move last peer to this position
            if (i < _peer_count - 1) {
                _peers[i] = _peers[_peer_count - 1];
            }
            _peer_count--;
            i--;
        }
    }
}
