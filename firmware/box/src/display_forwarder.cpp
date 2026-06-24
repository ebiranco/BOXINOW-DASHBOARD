/**
 * @file display_forwarder.cpp
 * @brief BOXINOW Smart Box - Display Forwarder Implementation
 */

#include "display_forwarder.h"
#include "utils.h"

// ============================================================================
// DISPLAY FORWARDER IMPLEMENTATION
// ============================================================================

DisplayForwarder::DisplayForwarder()
    : _initialized(false),
      _connected(false),
      _display_serial(&Serial1),
      _rx_index(0),
      _last_rx_time(0) {
    memset(_rx_buffer, 0, sizeof(_rx_buffer));
    memset(_tx_buffer, 0, sizeof(_tx_buffer));
}

bool DisplayForwarder::init() {
    DBG_PRINTLN("Initializing display forwarder...");

    _display_serial->begin(DISPLAY_BAUD, SERIAL_8N1, DISPLAY_RX, DISPLAY_TX);

    _initialized = true;
    _connected = true; // Assume connected until proven otherwise

    DBG_PRINT("Display UART initialized on RX=%d TX=%d\n",
              DISPLAY_RX, DISPLAY_TX);

    return true;
}

bool DisplayForwarder::sendNavigationStart(const RouteData& route) {
    char payload[1024];
    size_t len = routeToJson(route, payload, sizeof(payload));
    return sendPacket(CMD_NAV_START, (uint8_t*)payload, len);
}

bool DisplayForwarder::sendNavigationStop() {
    return sendPacket(CMD_NAV_STOP, nullptr, 0);
}

bool DisplayForwarder::sendPanicAlert(const char* message) {
    return sendPacket(CMD_PANIC, (const uint8_t*)message, strlen(message));
}

bool DisplayForwarder::sendTelemetryUpdate(const TelemetryData& data) {
    char payload[2048];
    size_t len = telemetryToJson(data, payload, sizeof(payload));
    return sendPacket(CMD_TELEMETRY, (uint8_t*)payload, len);
}

bool DisplayForwarder::sendRouteUpdate(const RouteData& route) {
    char payload[1024];
    size_t len = routeToJson(route, payload, sizeof(payload));
    return sendPacket(CMD_ROUTE, (uint8_t*)payload, len);
}

bool DisplayForwarder::sendStatusUpdate(const char* status) {
    return sendPacket(CMD_STATUS, (const uint8_t*)status, strlen(status));
}

bool DisplayForwarder::setBrightness(uint8_t level) {
    uint8_t payload[] = {level};
    return sendPacket(CMD_BRIGHTNESS, payload, sizeof(payload));
}

bool DisplayForwarder::clearDisplay() {
    return sendPacket(CMD_CLEAR, nullptr, 0);
}

bool DisplayForwarder::receiveCommand(uint8_t* command, uint8_t* data,
                                       size_t* len) {
    // Check for complete packet in buffer
    if (_rx_index < 6) return false; // Minimum packet size

    // Find start marker
    size_t start_idx = 0;
    while (start_idx < _rx_index && _rx_buffer[start_idx] != 0xAA) {
        start_idx++;
    }

    if (start_idx > 0) {
        // Remove bytes before start marker
        memmove(_rx_buffer, _rx_buffer + start_idx, _rx_index - start_idx);
        _rx_index -= start_idx;
    }

    if (_rx_index < 6) return false;

    // Parse packet header
    DisplayPacket* packet = (DisplayPacket*)_rx_buffer;

    // Validate end marker
    if (packet->end_byte != 0x55) {
        _rx_index = 0;
        return false;
    }

    // Check if full packet received
    size_t packet_size = 4 + packet->length + 2; // header + payload + checksum + end
    if (_rx_index < packet_size) return false;

    // Validate checksum
    uint8_t calc_checksum = calculateChecksum(
        (uint8_t*)packet, 2 + packet->length);
    if (calc_checksum != packet->checksum) {
        _rx_index = 0;
        return false;
    }

    // Extract command and data
    *command = packet->command;
    if (packet->length > 0 && data) {
        memcpy(data, packet->payload, packet->length);
    }
    *len = packet->length;

    // Remove processed packet
    memmove(_rx_buffer, _rx_buffer + packet_size, _rx_index - packet_size);
    _rx_index -= packet_size;

    return true;
}

void DisplayForwarder::process() {
    if (!_initialized) return;

    // Read incoming data
    while (_display_serial->available() && _rx_index < sizeof(_rx_buffer)) {
        _rx_buffer[_rx_index++] = _display_serial->read();
        _last_rx_time = millis();
    }

    // Check for connection timeout
    if (millis() - _last_rx_time > 5000) {
        _connected = false;
    }

    // Process any complete commands
    uint8_t command;
    uint8_t data[256];
    size_t len;

    while (receiveCommand(&command, data, &len)) {
        DBG_PRINT("Display command: 0x%02X, len=%d\n", command, len);

        // Handle display commands
        switch (command) {
            case CMD_STATUS:
                _connected = true;
                break;

            default:
                break;
        }
    }
}

// ============================================================================
// PRIVATE METHODS
// ============================================================================

bool DisplayForwarder::sendPacket(DisplayCommand command,
                                  const uint8_t* payload, size_t len) {
    if (!_initialized) return false;

    // Build packet
    DisplayPacket* packet = (DisplayPacket*)_tx_buffer;
    packet->start_byte = 0xAA;
    packet->command = command;
    packet->length = (uint16_t)len;

    if (len > 0 && payload) {
        memcpy(packet->payload, payload, len);
    }

    // Calculate checksum
    packet->checksum = calculateChecksum(
        (uint8_t*)packet, 2 + len);
    packet->end_byte = 0x55;

    // Send packet
    size_t total_size = 4 + len + 2; // header + payload + checksum + end
    _display_serial->write(_tx_buffer, total_size);

    return true;
}

uint8_t DisplayForwarder::calculateChecksum(const uint8_t* data, size_t len) {
    uint8_t checksum = 0;
    for (size_t i = 0; i < len; i++) {
        checksum ^= data[i];
    }
    return checksum;
}

bool DisplayForwarder::validatePacket(const DisplayPacket& packet) {
    if (packet.start_byte != 0xAA) return false;
    if (packet.end_byte != 0x55) return false;
    if (packet.length > 256) return false;

    uint8_t calc_checksum = calculateChecksum(
        (uint8_t*)&packet, 2 + packet.length);
    return calc_checksum == packet.checksum;
}

void DisplayForwarder::processPacket(const DisplayPacket& packet) {
    // Process display commands
    switch (packet.command) {
        case CMD_STATUS:
            _connected = true;
            break;

        default:
            break;
    }
}
