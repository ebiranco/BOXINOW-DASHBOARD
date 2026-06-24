#ifndef TYPES_H
#define TYPES_H

#include <cstdint>

// ============================================================
// Command Types (Box -> Helmet)
// ============================================================
enum CommandType : uint8_t {
    CMD_VOICE_ALERT    = 0x01,
    CMD_PANIC_ACK      = 0x02,
    CMD_PAIR_REQUEST   = 0x03,
    CMD_PAIR_ACCEPT    = 0x04,
    CMD_HEARTBEAT      = 0x05,
    CMD_SHUTDOWN       = 0x06
};

// ============================================================
// Pairing States
// ============================================================
enum PairingState : uint8_t {
    STATE_IDLE         = 0x00,
    STATE_REQUESTING   = 0x01,
    STATE_WAITING      = 0x02,
    STATE_PAIRED       = 0x03,
    STATE_LOST         = 0x04
};

// ============================================================
// Alert Types
// ============================================================
enum AlertType : uint8_t {
    ALERT_NONE             = 0x00,
    ALERT_VOICE            = 0x01,
    ALERT_LOW_BATTERY      = 0x02,
    ALERT_CRITICAL_BATTERY = 0x03,
    ALERT_PANIC            = 0x04,
    ALERT_PAIR_CONFIRM     = 0x05
};

// ============================================================
// Helmet -> Box Payload
// ============================================================
struct __attribute__((packed)) HelmetPayload {
    uint8_t  battery_pct;       // Battery percentage 0-100
    int8_t   signal_strength;   // RSSI in dBm (signed)
    uint8_t  paired;            // 1 = paired, 0 = not paired
    uint8_t  panic_pressed;     // 1 = panic active
    uint8_t  voice_alert;       // 1 = voice alert triggered
    uint8_t  helmet_id;         // Unique helmet identifier
    uint8_t  reserved[2];       // Reserved for future use
};

// ============================================================
// Box -> Helmet Command
// ============================================================
struct __attribute__((packed)) BoxCommand {
    uint8_t  command_type;      // CommandType enum
    uint8_t  data[6];           // Command-specific data
    uint8_t  helmet_id;         // Target helmet ID
    uint8_t  reserved;          // Reserved for future use
};

// ============================================================
// Encrypted Packet Wrapper
// ============================================================
struct __attribute__((packed)) EncryptedPacket {
    uint8_t  nonce[16];         // Random nonce for AES
    uint8_t  length;            // Payload length
    uint8_t  payload[MAX_PAYLOAD_SIZE - 17]; // Encrypted data
};

// ============================================================
// Pairing Request Data
// ============================================================
struct __attribute__((packed)) PairRequest {
    uint8_t  helmet_id;         // This helmet's ID
    uint8_t  mac[6];            // This helmet's MAC address
    uint8_t  channel;           // Preferred communication channel
    uint8_t  reserved[8];       // Reserved
};

// ============================================================
// Pair Accept Data
// ============================================================
struct __attribute__((packed)) PairAccept {
    uint8_t  box_id;            // Box identifier
    uint8_t  box_mac[6];        // Box MAC address
    uint8_t  status;            // 0 = rejected, 1 = accepted
    uint8_t  reserved[8];       // Reserved
};

#endif // TYPES_H
