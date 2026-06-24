/**
 * @file espnow_handler.h
 * @brief BOXINOW Smart Box - ESP-NOW Communication Handler
 *
 * ESP-NOW communication with helmet units featuring AES-128
 * encryption, pairing flow, heartbeat, and panic signals.
 */

#ifndef ESPNOW_HANDLER_H
#define ESPNOW_HANDLER_H

#include <Arduino.h>
#include <esp_now.h>
#include <WiFi.h>
#include "config.h"
#include "types.h"

/**
 * @brief ESP-NOW packet structure
 */
struct __attribute__((packed)) ESPNowPacket {
    uint8_t type;               ///< Packet type (ESPNOW_TYPE_*)
    uint8_t source_id;          ///< Source identifier
    uint8_t dest_id;            ///< Destination identifier
    uint32_t sequence;          ///< Sequence number
    uint8_t payload[240];       ///< Encrypted payload
    uint16_t payload_len;       ///< Payload length
    uint32_t crc32;             ///< CRC32 checksum
};

/**
 * @brief Paired helmet entry
 */
struct PairedHelmet {
    uint8_t mac[6];             ///< MAC address
    uint8_t helmet_id;          ///< Helmet identifier
    bool active;                ///< Active connection
    uint32_t last_heartbeat;    ///< Last heartbeat timestamp
    HelmetPayload last_data;    ///< Last received data
};

/**
 * @brief ESP-NOW message callback type
 */
typedef void (*ESPNowCallback)(uint8_t source_id, uint8_t* data, size_t len);

/**
 * @brief ESP-NOW Handler class
 */
class ESPNowHandler {
public:
    ESPNowHandler();

    /**
     * @brief Initialize ESP-NOW with encryption
     * @return true on success
     */
    bool init();

    /**
     * @brief Send pairing request to helmet
     * @param helmet_mac Target helmet MAC address
     * @return true on success
     */
    bool sendPairRequest(const uint8_t* helmet_mac);

    /**
     * @brief Send pairing acknowledgment
     * @param helmet_mac Target helmet MAC address
     * @param helmet_id Assigned helmet ID
     * @return true on success
     */
    bool sendPairAck(const uint8_t* helmet_mac, uint8_t helmet_id);

    /**
     * @brief Send heartbeat to paired helmets
     * @return true on success
     */
    bool sendHeartbeat();

    /**
     * @brief Send data to specific helmet
     * @param helmet_id Target helmet ID
     * @param data Data buffer
     * @param len Data length
     * @return true on success
     */
    bool sendData(uint8_t helmet_id, const uint8_t* data, size_t len);

    /**
     * @brief Send voice alert to all paired helmets
     * @param message Alert message
     * @return true on success
     */
    bool sendVoiceAlert(const char* message);

    /**
     * @brief Process received ESP-NOW packets (call in task)
     */
    void processIncoming();

    /**
     * @brief Set callback for received messages
     * @param callback Function to call on data receipt
     */
    void setCallback(ESPNowCallback callback);

    /**
     * @brief Get paired helmet count
     * @return Number of active paired helmets
     */
    uint8_t getPairedCount() const;

    /**
     * @brief Get helmet data by ID
     * @param helmet_id Helmet identifier
     * @return Pointer to HelmetPayload or nullptr
     */
    const HelmetPayload* getHelmetData(uint8_t helmet_id) const;

    /**
     * @brief Check if any helmet sent panic signal
     * @return true if panic active
     */
    bool isPanicActive() const;

    /**
     * @brief Get helmet MAC by ID
     * @param helmet_id Helmet identifier
     * @param mac Output buffer (6 bytes)
     * @return true if found
     */
    bool getHelmetMAC(uint8_t helmet_id, uint8_t* mac) const;

    /**
     * @brief Remove helmet from paired list
     * @param helmet_id Helmet identifier
     * @return true if removed
     */
    bool unpairHelmet(uint8_t helmet_id);

private:
    bool _initialized;                          ///< Initialization status
    PairedHelmet _helmets[MAX_HELMETS];         ///< Paired helmets list
    uint8_t _paired_count;                      ///< Active pair count
    uint32_t _sequence_num;                     ///< Outgoing sequence counter

    /** @brief AES encryption key */
    uint8_t _aes_key[16];

    /** @brief Message callback */
    ESPNowCallback _user_callback;

    /**
     * @brief AES-128-CTR encrypt data
     * @param input Input data
     * @param input_len Input length
     * @param output Output buffer
     * @param output_len Output length
     * @param iv Initialization vector (16 bytes)
     * @return true on success
     */
    bool encryptAES128(const uint8_t* input, size_t input_len,
                       uint8_t* output, size_t* output_len,
                       const uint8_t* iv);

    /**
     * @brief AES-128-CTR decrypt data
     * @param input Input data
     * @param input_len Input length
     * @param output Output buffer
     * @param output_len Output length
     * @param iv Initialization vector (16 bytes)
     * @return true on success
     */
    bool decryptAES128(const uint8_t* input, size_t input_len,
                       uint8_t* output, size_t* output_len,
                       const uint8_t* iv);

    /**
     * @brief Calculate CRC32 for packet
     * @param packet Packet to calculate CRC for
     * @return CRC32 value
     */
    uint32_t calculatePacketCRC(const ESPNowPacket& packet);

    /**
     * @brief Find helmet by MAC address
     * @param mac MAC address to find
     * @return Index in _helmets array or -1
     */
    int findHelmet(const uint8_t* mac) const;

    /**
     * @brief Find helmet by ID
     * @param helmet_id Helmet identifier
     * @return Index in _helmets array or -1
     */
    int findHelmetByID(uint8_t helmet_id) const;

    /**
     * @brief Add helmet to paired list
     * @param mac MAC address
     * @param helmet_id Assigned ID
     * @return true if added
     */
    bool addHelmet(const uint8_t* mac, uint8_t helmet_id);

    /**
     * @brief ESP-NOW receive callback (static)
     * @param mac Sender MAC address
     * @param data Received data
     * @param len Data length
     */
    static void onReceive(const uint8_t* mac, const uint8_t* data, int len);

    /**
     * @brief ESP-NOW send callback (static)
     * @param mac Receiver MAC address
     * @param status Send status
     */
    static void onSend(const uint8_t* mac, esp_now_send_status_t status);

    /** @brief Static instance for callbacks */
    static ESPNowHandler* _instance;
};

#endif // ESPNOW_HANDLER_H
