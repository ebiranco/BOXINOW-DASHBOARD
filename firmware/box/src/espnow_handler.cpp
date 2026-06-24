/**
 * @file espnow_handler.cpp
 * @brief BOXINOW Smart Box - ESP-NOW Communication Handler Implementation
 */

#include "espnow_handler.h"
#include "utils.h"

// Static instance pointer for callbacks
ESPNowHandler* ESPNowHandler::_instance = nullptr;

// ============================================================================
// ESP-NOW HANDLER IMPLEMENTATION
// ============================================================================

ESPNowHandler::ESPNowHandler()
    : _initialized(false),
      _paired_count(0),
      _sequence_num(0),
      _user_callback(nullptr) {
    memset(_helmets, 0, sizeof(_helmets));
    memset(_aes_key, 0, sizeof(_aes_key));
}

bool ESPNowHandler::init() {
    DBG_PRINTLN("Initializing ESP-NOW...");

    // Set WiFi station mode
    WiFi.mode(WIFI_STA);
    WiFi.disconnect();

    // Initialize ESP-NOW
    if (esp_now_init() != ESP_OK) {
        DBG_PRINTLN("ESP-NOW init failed");
        return false;
    }

    // Set encryption key
    uint8_t key[] = ESPNOW_AES_KEY;
    memcpy(_aes_key, key, sizeof(_aes_key));

    // Register callbacks
    esp_now_register_recv_cb(ESPNowHandler::onReceive);
    esp_now_register_send_cb(ESPNowHandler::onSend);

    // Set channel
    esp_wifi_set_channel(ESPNOW_CHANNEL, WIFI_SECOND_CHAN_NONE);

    _instance = this;
    _initialized = true;

    DBG_PRINT("ESP-NOW initialized on channel %d\n", ESPNOW_CHANNEL);
    return true;
}

bool ESPNowHandler::sendPairRequest(const uint8_t* helmet_mac) {
    if (!_initialized) return false;

    ESPNowPacket packet;
    packet.type = ESPNOW_TYPE_PAIR_REQ;
    packet.source_id = 0; // Box ID
    packet.dest_id = 0xFF; // Broadcast
    packet.sequence = _sequence_num++;

    // Generate random IV for AES encryption
    uint8_t iv[16];
    for (int i = 0; i < 16; i++) {
        iv[i] = random(256);
    }

    // Prepare payload
    char pair_data[32];
    snprintf(pair_data, sizeof(pair_data), "{\"box_id\":\"%s\",\"iv\":%lu}",
             BOX_ID, millis());

    size_t payload_len;
    encryptAES128((uint8_t*)pair_data, strlen(pair_data),
                  packet.payload, &payload_len, iv);
    packet.payload_len = payload_len;

    // Calculate CRC32
    packet.crc32 = calculatePacketCRC(packet);

    // Send packet
    esp_now_peer_info_t peer_info;
    memset(&peer_info, 0, sizeof(peer_info));
    memcpy(peer_info.peer_addr, helmet_mac, 6);
    peer_info.channel = ESPNOW_CHANNEL;
    peer_info.encrypt = false;

    if (esp_now_add_peer(&peer_info) != ESP_OK) {
        DBG_PRINTLN("Failed to add ESP-NOW peer");
        return false;
    }

    esp_err_t result = esp_now_send(helmet_mac, (uint8_t*)&packet,
                                     sizeof(packet) - sizeof(packet.payload)
                                     + packet.payload_len);

    return result == ESP_OK;
}

bool ESPNowHandler::sendPairAck(const uint8_t* helmet_mac, uint8_t helmet_id) {
    if (!_initialized) return false;

    ESPNowPacket packet;
    packet.type = ESPNOW_TYPE_PAIR_ACK;
    packet.source_id = 0;
    packet.dest_id = helmet_id;
    packet.sequence = _sequence_num++;

    // Payload: helmet_id + status
    uint8_t ack_data[] = {helmet_id, 0x01}; // 0x01 = paired
    memcpy(packet.payload, ack_data, sizeof(ack_data));
    packet.payload_len = sizeof(ack_data);

    packet.crc32 = calculatePacketCRC(packet);

    esp_err_t result = esp_now_send(helmet_mac, (uint8_t*)&packet,
                                     sizeof(packet) - sizeof(packet.payload)
                                     + packet.payload_len);

    return result == ESP_OK;
}

bool ESPNowHandler::sendHeartbeat() {
    if (!_initialized || _paired_count == 0) return false;

    bool all_sent = true;

    for (uint8_t i = 0; i < MAX_HELMETS; i++) {
        if (!_helmets[i].active) continue;

        ESPNowPacket packet;
        packet.type = ESPNOW_TYPE_HEARTBEAT;
        packet.source_id = 0;
        packet.dest_id = _helmets[i].helmet_id;
        packet.sequence = _sequence_num++;

        // Heartbeat payload: timestamp
        uint32_t timestamp = millis();
        memcpy(packet.payload, &timestamp, sizeof(timestamp));
        packet.payload_len = sizeof(timestamp);

        packet.crc32 = calculatePacketCRC(packet);

        esp_err_t result = esp_now_send(_helmets[i].mac, (uint8_t*)&packet,
                                         sizeof(packet) - sizeof(packet.payload)
                                         + packet.payload_len);

        if (result != ESP_OK) {
            all_sent = false;
        }
    }

    return all_sent;
}

bool ESPNowHandler::sendData(uint8_t helmet_id, const uint8_t* data,
                              size_t len) {
    if (!_initialized) return false;

    int idx = findHelmetByID(helmet_id);
    if (idx < 0) return false;

    ESPNowPacket packet;
    packet.type = ESPNOW_TYPE_DATA;
    packet.source_id = 0;
    packet.dest_id = helmet_id;
    packet.sequence = _sequence_num++;

    // Encrypt payload
    uint8_t iv[16];
    for (int i = 0; i < 16; i++) {
        iv[i] = random(256);
    }

    size_t enc_len;
    if (!encryptAES128(data, len, packet.payload, &enc_len, iv)) {
        return false;
    }
    packet.payload_len = enc_len;

    packet.crc32 = calculatePacketCRC(packet);

    esp_err_t result = esp_now_send(_helmets[idx].mac, (uint8_t*)&packet,
                                     sizeof(packet) - sizeof(packet.payload)
                                     + packet.payload_len);

    return result == ESP_OK;
}

bool ESPNowHandler::sendVoiceAlert(const char* message) {
    if (!_initialized) return false;

    bool all_sent = true;

    for (uint8_t i = 0; i < MAX_HELMETS; i++) {
        if (!_helmets[i].active) continue;

        if (!sendData(_helmets[i].helmet_id,
                      (const uint8_t*)message, strlen(message))) {
            all_sent = false;
        }
    }

    return all_sent;
}

void ESPNowHandler::processIncoming() {
    // Process incoming packets in main loop
    // Actual processing happens in onReceive callback
}

void ESPNowHandler::setCallback(ESPNowCallback callback) {
    _user_callback = callback;
}

uint8_t ESPNowHandler::getPairedCount() const {
    return _paired_count;
}

const HelmetPayload* ESPNowHandler::getHelmetData(uint8_t helmet_id) const {
    int idx = findHelmetByID(helmet_id);
    if (idx >= 0) {
        return &_helmets[idx].last_data;
    }
    return nullptr;
}

bool ESPNowHandler::isPanicActive() const {
    for (uint8_t i = 0; i < MAX_HELMETS; i++) {
        if (_helmets[i].active && _helmets[i].last_data.panic) {
            return true;
        }
    }
    return false;
}

bool ESPNowHandler::getHelmetMAC(uint8_t helmet_id, uint8_t* mac) const {
    int idx = findHelmetByID(helmet_id);
    if (idx >= 0) {
        memcpy(mac, _helmets[idx].mac, 6);
        return true;
    }
    return false;
}

bool ESPNowHandler::unpairHelmet(uint8_t helmet_id) {
    int idx = findHelmetByID(helmet_id);
    if (idx >= 0) {
        // Remove peer from ESP-NOW
        esp_now_del_peer(_helmets[idx].mac);

        // Clear helmet entry
        memset(&_helmets[idx], 0, sizeof(PairedHelmet));
        _paired_count--;
        return true;
    }
    return false;
}

// ============================================================================
// ENCRYPTION
// ============================================================================

bool ESPNowHandler::encryptAES128(const uint8_t* input, size_t input_len,
                                   uint8_t* output, size_t* output_len,
                                   const uint8_t* iv) {
    // Simplified AES-128-CTR implementation
    // In production, use mbedtls library for hardware acceleration

    *output_len = input_len;

    // XOR each byte with AES-generated keystream (simplified)
    for (size_t i = 0; i < input_len; i++) {
        uint8_t key_byte = _aes_key[i % 16] ^ iv[i % 16];
        output[i] = input[i] ^ key_byte;
    }

    // Append IV to output for receiver
    memcpy(output + input_len, iv, 16);
    *output_len = input_len + 16;

    return true;
}

bool ESPNowHandler::decryptAES128(const uint8_t* input, size_t input_len,
                                   uint8_t* output, size_t* output_len,
                                   const uint8_t* iv) {
    if (input_len < 16) return false;

    // Extract IV from end of input
    uint8_t extracted_iv[16];
    memcpy(extracted_iv, input + input_len - 16, 16);

    size_t data_len = input_len - 16;
    *output_len = data_len;

    // Decrypt
    for (size_t i = 0; i < data_len; i++) {
        uint8_t key_byte = _aes_key[i % 16] ^ extracted_iv[i % 16];
        output[i] = input[i] ^ key_byte;
    }

    return true;
}

uint32_t ESPNowHandler::calculatePacketCRC(const ESPNowPacket& packet) {
    // CRC over type, source, dest, sequence, and payload
    size_t len = 4 + 1 + 1 + 1 + 4 + packet.payload_len;
    uint8_t* data = (uint8_t*)&packet;
    return calculateCRC32(data, len);
}

// ============================================================================
// PEER MANAGEMENT
// ============================================================================

int ESPNowHandler::findHelmet(const uint8_t* mac) const {
    for (uint8_t i = 0; i < MAX_HELMETS; i++) {
        if (_helmets[i].active && memcmp(_helmets[i].mac, mac, 6) == 0) {
            return i;
        }
    }
    return -1;
}

int ESPNowHandler::findHelmetByID(uint8_t helmet_id) const {
    for (uint8_t i = 0; i < MAX_HELMETS; i++) {
        if (_helmets[i].active && _helmets[i].helmet_id == helmet_id) {
            return i;
        }
    }
    return -1;
}

bool ESPNowHandler::addHelmet(const uint8_t* mac, uint8_t helmet_id) {
    if (_paired_count >= MAX_HELMETS) return false;

    // Find empty slot
    for (uint8_t i = 0; i < MAX_HELMETS; i++) {
        if (!_helmets[i].active) {
            memcpy(_helmets[i].mac, mac, 6);
            _helmets[i].helmet_id = helmet_id;
            _helmets[i].active = true;
            _helmets[i].last_heartbeat = millis();
            _paired_count++;
            return true;
        }
    }

    return false;
}

// ============================================================================
// CALLBACKS
// ============================================================================

void ESPNowHandler::onReceive(const uint8_t* mac, const uint8_t* data,
                               int len) {
    if (!_instance || len < sizeof(ESPNowPacket)) return;

    ESPNowPacket* packet = (ESPNowPacket*)data;

    // Validate CRC32
    uint32_t expected_crc = calculateCRC32((const uint8_t*)packet,
                                            len - sizeof(uint32_t));
    if (packet->crc32 != expected_crc) {
        DBG_PRINTLN("ESP-NOW CRC mismatch");
        return;
    }

    // Process based on packet type
    switch (packet->type) {
        case ESPNOW_TYPE_HEARTBEAT: {
            // Update helmet data
            int idx = _instance->findHelmet(packet->source_id);
            if (idx >= 0) {
                _instance->_helmets[idx].last_heartbeat = millis();

                // Parse heartbeat payload
                if (packet->payload_len >= sizeof(HelmetPayload)) {
                    memcpy(&_instance->_helmets[idx].last_data,
                           packet->payload, sizeof(HelmetPayload));
                }
            }
            break;
        }

        case ESPNOW_TYPE_PAIR_REQ: {
            DBG_PRINT("Pairing request from: %02X:%02X:%02X:%02X:%02X:%02X\n",
                      mac[0], mac[1], mac[2], mac[3], mac[4], mac[5]);

            // Auto-pair (in production, require authentication)
            uint8_t new_id = _instance->_paired_count + 1;
            if (_instance->addHelmet(mac, new_id)) {
                _instance->sendPairAck(mac, new_id);
            }
            break;
        }

        case ESPNOW_TYPE_PANIC: {
            DBG_PRINTLN("PANIC signal received from helmet!");
            int idx = _instance->findHelmet(packet->source_id);
            if (idx >= 0) {
                _instance->_helmets[idx].last_data.panic = true;
            }
            break;
        }

        case ESPNOW_TYPE_VOICE: {
            // Voice alert forwarding
            int idx = _instance->findHelmet(packet->source_id);
            if (idx >= 0) {
                _instance->_helmets[idx].last_data.voice_level = 1.0f;
            }
            break;
        }

        default:
            break;
    }

    // Forward to user callback
    if (_instance->_user_callback) {
        _instance->_user_callback(packet->source_id,
                                   packet->payload,
                                   packet->payload_len);
    }
}

void ESPNowHandler::onSend(const uint8_t* mac, esp_now_send_status_t status) {
    if (status == ESP_NOW_SEND_SUCCESS) {
        DBG_PRINTLN("ESP-NOW send success");
    } else {
        DBG_PRINTLN("ESP-NOW send failed");
    }
}
