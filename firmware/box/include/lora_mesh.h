/**
 * @file lora_mesh.h
 * @brief BOXINOW Smart Box - LoRa Mesh (Placeholder)
 *
 * LoRa mesh networking placeholder for future integration.
 * Records RSSI/SNR from nearby boxes and maintains peer list.
 */

#ifndef LORA_MESH_H
#define LORA_MESH_H

#include <Arduino.h>
#include "config.h"
#include "types.h"

/**
 * @brief Maximum mesh peers
 */
#define MAX_MESH_PEERS      16

/**
 * @brief LoRa packet types
 */
enum LoRaPacketType : uint8_t {
    LORA_HEARTBEAT = 0x01,
    LORA_DATA = 0x02,
    LORA_ACK = 0x03,
    LORA_ROUTE_REQ = 0x04,
    LORA_ROUTE_RESP = 0x05,
};

/**
 * @brief LoRa Mesh class (placeholder)
 */
class LoRaMesh {
public:
    LoRaMesh();

    /**
     * @brief Initialize LoRa module
     * @return true on success
     */
    bool init();

    /**
     * @brief Broadcast heartbeat to mesh network
     * @return true on success
     */
    bool broadcastHeartbeat();

    /**
     * @brief Send data to specific peer
     * @param peer_id Target peer identifier
     * @param data Data buffer
     * @param len Data length
     * @return true on success
     */
    bool sendToPeer(const char* peer_id, const uint8_t* data, size_t len);

    /**
     * @brief Process incoming LoRa packets (call in task)
     */
    void processIncoming();

    /**
     * @brief Record peer signal quality
     * @param peer_id Peer identifier
     * @param rssi Signal strength
     * @param snr Signal-to-noise ratio
     */
    void recordPeerSignal(const char* peer_id, int16_t rssi, float snr);

    /**
     * @brief Get list of active peers
     * @param peers Output array
     * @param max_peers Maximum peers to return
     * @return Number of active peers
     */
    uint8_t getActivePeers(LoRaPeer* peers, uint8_t max_peers) const;

    /**
     * @brief Get peer count
     * @return Number of active peers
     */
    uint8_t getPeerCount() const { return _peer_count; }

    /**
     * @brief Check if peer is active
     * @param peer_id Peer identifier
     * @return true if peer seen within timeout
     */
    bool isPeerActive(const char* peer_id) const;

    /**
     * @brief Get peer signal strength
     * @param peer_id Peer identifier
     * @return RSSI value or 0
     */
    int16_t getPeerRSSI(const char* peer_id) const;

private:
    bool _initialized;              ///< Initialization status
    LoRaPeer _peers[MAX_MESH_PEERS]; ///< Peer list
    uint8_t _peer_count;            ///< Active peer count

    /**
     * @brief Find peer by ID
     * @param peer_id Peer identifier
     * @return Index in _peers or -1
     */
    int findPeer(const char* peer_id) const;

    /**
     * @brief Add new peer
     * @param peer_id Peer identifier
     * @return true if added
     */
    bool addPeer(const char* peer_id);

    /**
     * @brief Remove stale peers
     * @param timeout_ms Timeout in milliseconds
     */
    void cleanupStalePeers(uint32_t timeout_ms);
};

#endif // LORA_MESH_H
