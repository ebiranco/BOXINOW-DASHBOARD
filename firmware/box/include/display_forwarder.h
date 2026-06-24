/**
 * @file display_forwarder.h
 * @brief BOXINOW Smart Box - Display Forwarder
 *
 * UART communication with Android display module
 * for navigation data, alerts, and telemetry display.
 */

#ifndef DISPLAY_FORWARDER_H
#define DISPLAY_FORWARDER_H

#include <Arduino.h>
#include "config.h"
#include "types.h"

/**
 * @brief Display command types
 */
enum DisplayCommand : uint8_t {
    CMD_NONE = 0x00,
    CMD_NAV_START = 0x01,       ///< Start navigation display
    CMD_NAV_STOP = 0x02,        ///< Stop navigation display
    CMD_PANIC = 0x03,           ///< Show panic alert
    CMD_TELEMETRY = 0x04,       ///< Update telemetry display
    CMD_ROUTE = 0x05,           ///< Update route display
    CMD_STATUS = 0x06,          ///< Update status display
    CMD_CLEAR = 0x07,           ///< Clear display
    CMD_BRIGHTNESS = 0x08,      ///< Set brightness
};

/**
 * @brief UART packet structure
 */
struct __attribute__((packed)) DisplayPacket {
    uint8_t start_byte;         ///< Start marker (0xAA)
    uint8_t command;            ///< DisplayCommand enum
    uint16_t length;            ///< Payload length
    uint8_t payload[256];       ///< JSON payload
    uint8_t checksum;           ///< XOR checksum
    uint8_t end_byte;           ///< End marker (0x55)
};

/**
 * @brief Display Forwarder class
 */
class DisplayForwarder {
public:
    DisplayForwarder();

    /**
     * @brief Initialize UART for display communication
     * @return true on success
     */
    bool init();

    /**
     * @brief Send navigation start command
     * @param route Route data to display
     * @return true on success
     */
    bool sendNavigationStart(const RouteData& route);

    /**
     * @brief Send navigation stop command
     * @return true on success
     */
    bool sendNavigationStop();

    /**
     * @brief Send panic alert to display
     * @param message Alert message
     * @return true on success
     */
    bool sendPanicAlert(const char* message);

    /**
     * @brief Send telemetry update to display
     * @param data Telemetry data
     * @return true on success
     */
    bool sendTelemetryUpdate(const TelemetryData& data);

    /**
     * @brief Send route update to display
     * @param route Updated route data
     * @return true on success
     */
    bool sendRouteUpdate(const RouteData& route);

    /**
     * @brief Send status update to display
     * @param status Status string
     * @return true on success
     */
    bool sendStatusUpdate(const char* status);

    /**
     * @brief Set display brightness
     * @param level Brightness level (0-100)
     * @return true on success
     */
    bool setBrightness(uint8_t level);

    /**
     * @brief Clear display
     * @return true on success
     */
    bool clearDisplay();

    /**
     * @brief Check for incoming commands from display
     * @param command Output: received command
     * @param data Output: received data
     * @param len Output: data length
     * @return true if command received
     */
    bool receiveCommand(uint8_t* command, uint8_t* data, size_t* len);

    /**
     * @brief Process display communication (call in task)
     */
    void process();

    /**
     * @brief Get connection status
     * @return true if display responding
     */
    bool isConnected() const { return _connected; }

private:
    bool _initialized;              ///< Initialization status
    bool _connected;                ///< Display connection status
    HardwareSerial* _display_serial; ///< Display UART

    /** @brief Receive buffer */
    uint8_t _rx_buffer[512];
    size_t _rx_index;
    uint32_t _last_rx_time;

    /** @brief Transmission buffer */
    uint8_t _tx_buffer[512];

    /**
     * @brief Send packet to display
     * @param command Command type
     * @param payload JSON payload
     * @param len Payload length
     * @return true on success
     */
    bool sendPacket(DisplayCommand command, const uint8_t* payload, size_t len);

    /**
     * @brief Calculate XOR checksum
     * @param data Data buffer
     * @param len Data length
     * @return XOR checksum
     */
    uint8_t calculateChecksum(const uint8_t* data, size_t len);

    /**
     * @brief Validate received packet
     * @param packet Received packet
     * @return true if valid
     */
    bool validatePacket(const DisplayPacket& packet);

    /**
     * @brief Process received packet
     * @param packet Validated packet
     */
    void processPacket(const DisplayPacket& packet);
};

#endif // DISPLAY_FORWARDER_H
