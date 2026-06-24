#include "espnow_handler.h"
#include "encryption.h"
#include <cstring>

// Static instance pointer for ESP-NOW callbacks
ESPNowHandler *ESPNowHandler::_instance = nullptr;

// ============================================================
// Static ESP-NOW callbacks
// ============================================================
void ESPNowHandler::onDataSent(const uint8_t *mac_addr, esp_now_send_status_t status) {
    if (_instance) {
        if (status == ESP_NOW_SEND_SUCCESS) {
            Serial.println("[ESPN] Packet sent OK");
        } else {
            Serial.println("[ESPN] Packet send FAILED");
        }
    }
}

void ESPNowHandler::onDataRecv(const uint8_t *mac, const uint8_t *data, int len) {
    if (_instance && len > 0 && len <= MAX_PAYLOAD_SIZE) {
        _instance->handleReceivedData(data, len);
    }
}

// ============================================================
// Initialize ESP-NOW
// ============================================================
bool ESPNowHandler::begin(uint8_t channel) {
    _instance = this;

    // Initialize WiFi in station mode
    WiFi.mode(ESPNOW_WIFI_MODE);
    WiFi.disconnect();

    // Initialize ESP-NOW
    if (esp_now_init() != ESP_OK) {
        Serial.println("[ESPN] ESP-NOW init failed");
        return false;
    }

    // Register callbacks
    esp_now_register_send_cb(onDataSent);
    esp_now_register_recv_cb(onDataRecv);

    // Set channel
    esp_wifi_set_channel(channel, WIFI_SECOND_CHAN_NONE);

    _initialized = true;
    Serial.printf("[ESPN] Initialized on channel %d\n", channel);
    return true;
}

// ============================================================
// Set peer MAC
// ============================================================
void ESPNowHandler::setPeerMAC(const uint8_t mac[6]) {
    // Remove existing peer if any
    if (_peerSet) {
        removePeer();
    }

    memset(&_peerInfo, 0, sizeof(_peerInfo));
    memcpy(_peerInfo.peer_addr, mac, 6);
    _peerInfo.channel = ESP_NOW_CHANNEL;
    _peerInfo.encrypt = false;

    if (esp_now_add_peer(&_peerInfo) != ESP_OK) {
        Serial.println("[ESPN] Failed to add peer");
        return;
    }

    _peerSet = true;
    Serial.printf("[ESPN] Peer added: %02X:%02X:%02X:%02X:%02X:%02X\n",
                  mac[0], mac[1], mac[2], mac[3], mac[4], mac[5]);
}

// ============================================================
// Remove peer
// ============================================================
void ESPNowHandler::removePeer() {
    if (_peerSet) {
        esp_now_del_peer(_peerInfo.peer_addr);
        _peerSet = false;
        Serial.println("[ESPN] Peer removed");
    }
}

// ============================================================
// Send payload to box
// ============================================================
bool ESPNowHandler::sendPayload(const HelmetPayload &payload) {
    if (!_initialized || !_peerSet) return false;

    // Encrypt the payload
    uint8_t nonce[16];
    Encryption::generateNonce(nonce);

    // Build encrypted packet
    EncryptedPacket packet;
    memcpy(packet.nonce, nonce, 16);

    // Copy payload into packet
    uint8_t plaintext[sizeof(HelmetPayload)];
    memcpy(plaintext, &payload, sizeof(HelmetPayload));

    // Encrypt
    Encryption enc;
    enc.begin(AES_KEY);
    enc.encrypt(plaintext, sizeof(HelmetPayload), nonce);

    packet.length = sizeof(HelmetPayload);
    memcpy(packet.payload, plaintext, sizeof(HelmetPayload));

    // Send
    esp_err_t result = esp_now_send(
        _peerInfo.peer_addr,
        (uint8_t *)&packet,
        17 + sizeof(HelmetPayload)  // nonce + length + encrypted payload
    );

    return (result == ESP_OK);
}

// ============================================================
// Send pairing request (broadcast)
// ============================================================
bool ESPNowHandler::sendPairRequest(const PairRequest &request) {
    if (!_initialized) return false;

    // Broadcast to all peers
    uint8_t broadcastAddr[6] = {0xFF, 0xFF, 0xFF, 0xFF, 0xFF, 0xFF};

    // Add broadcast peer temporarily
    esp_now_peer_info_t broadcastPeer = {};
    memcpy(broadcastPeer.peer_addr, broadcastAddr, 6);
    broadcastPeer.channel = ESP_NOW_CHANNEL;
    broadcastPeer.encrypt = false;

    // Add peer (ignore if already exists)
    esp_now_add_peer(&broadcastPeer);

    // Encrypt the request
    uint8_t nonce[16];
    Encryption::generateNonce(nonce);

    uint8_t plaintext[sizeof(PairRequest)];
    memcpy(plaintext, &request, sizeof(PairRequest));

    Encryption enc;
    enc.begin(AES_KEY);
    enc.encrypt(plaintext, sizeof(PairRequest), nonce);

    EncryptedPacket packet;
    memcpy(packet.nonce, nonce, 16);
    packet.length = sizeof(PairRequest);
    memcpy(packet.payload, plaintext, sizeof(PairRequest));

    esp_err_t result = esp_now_send(
        broadcastAddr,
        (uint8_t *)&packet,
        17 + sizeof(PairRequest)
    );

    // Remove broadcast peer
    esp_now_del_peer(broadcastAddr);

    if (result == ESP_OK) {
        Serial.println("[ESPN] Pair request sent");
    }

    return (result == ESP_OK);
}

// ============================================================
// Handle received data
// ============================================================
void ESPNowHandler::handleReceivedData(const uint8_t *data, int len) {
    if (len < 17) {  // Minimum: nonce(16) + length(1) + at least 1 byte
        Serial.println("[ESPN] Packet too short");
        return;
    }

    const EncryptedPacket *packet = (const EncryptedPacket *)data;

    // Decrypt
    uint8_t plaintext[MAX_PAYLOAD_SIZE];
    memcpy(plaintext, packet->payload, packet->length);

    Encryption enc;
    enc.begin(AES_KEY);
    enc.decrypt(plaintext, packet->length, packet->nonce);

    // Process based on content
    if (packet->length == sizeof(BoxCommand)) {
        BoxCommand cmd;
        memcpy(&cmd, plaintext, sizeof(BoxCommand));

        Serial.printf("[ESPN] Received command: 0x%02X\n", cmd.command_type);

        if (cmd.command_type == CMD_PAIR_ACCEPT && _onPairAccept) {
            PairAccept accept;
            memcpy(&accept, plaintext, sizeof(PairAccept));
            _onPairAccept(accept);
        } else if (_onCommand) {
            _onCommand(cmd);
        }
    } else if (packet->length == sizeof(PairAccept)) {
        PairAccept accept;
        memcpy(&accept, plaintext, sizeof(PairAccept));

        if (_onPairAccept) {
            _onPairAccept(accept);
        }
    }
}

// ============================================================
// Process pending data (main loop)
// ============================================================
void ESPNowHandler::loop() {
    // Handled via callbacks in ISR context
    // This method can be used for deferred processing if needed
}
