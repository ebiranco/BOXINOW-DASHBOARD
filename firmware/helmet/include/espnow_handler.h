#ifndef ESPNOW_HANDLER_H
#define ESPNOW_HANDLER_H

#include <cstdint>
#include <functional>
#include <esp_now.h>
#include <WiFi.h>
#include "config.h"
#include "types.h"

class ESPNowHandler {
public:
    // Callback types
    using CommandCallback = std::function<void(const BoxCommand&)>;
    using PairAcceptCallback = std::function<void(const PairAccept&)>;
    using ConnectionLostCallback = std::function<void()>;

    ESPNowHandler() = default;
    ~ESPNowHandler() = default;

    /**
     * Initialize ESP-NOW and register callbacks
     */
    bool begin(uint8_t channel);

    /**
     * Send helmet payload to paired box
     */
    bool sendPayload(const HelmetPayload &payload);

    /**
     * Send pairing request (broadcast)
     */
    bool sendPairRequest(const PairRequest &request);

    /**
     * Set the target peer MAC address (after pairing)
     */
    void setPeerMAC(const uint8_t mac[6]);

    /**
     * Remove peer (on connection loss)
     */
    void removePeer();

    /**
     * Check if peer is connected
     */
    bool isPeerConnected() const { return _peerSet; }

    /**
     * Get last RSSI value
     */
    int8_t getLastRSSI() const { return _lastRSSI; }

    /**
     * Set callbacks
     */
    void onCommand(CommandCallback cb) { _onCommand = cb; }
    void onPairAccept(PairAcceptCallback cb) { _onPairAccept = cb; }
    void onConnectionLost(ConnectionLostCallback cb) { _onConnectionLost = cb; }

    /**
     * Process incoming data (call from main loop)
     */
    void loop();

private:
    esp_now_peer_info_t _peerInfo = {};
    bool _peerSet = false;
    bool _initialized = false;
    int8_t _lastRSSI = -100;

    // Callbacks
    CommandCallback _onCommand = nullptr;
    PairAcceptCallback _onPairAccept = nullptr;
    ConnectionLostCallback _onConnectionLost = nullptr;

    // Receive buffer
    uint8_t _rxBuffer[MAX_PAYLOAD_SIZE];
    volatile bool _rxPending = false;

    // Static callbacks for ESP-NOW
    static void onDataSent(const uint8_t *mac_addr, esp_now_send_status_t status);
    static void onDataRecv(const uint8_t *mac, const uint8_t *data, int len);

    // Singleton pointer for static callbacks
    static ESPNowHandler *_instance;

    // Internal handlers
    void handleReceivedData(const uint8_t *data, int len);
};

#endif // ESPNOW_HANDLER_H
