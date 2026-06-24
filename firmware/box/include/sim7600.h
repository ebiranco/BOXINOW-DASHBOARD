/**
 * @file sim7600.h
 * @brief BOXINOW Smart Box - SIM7600 4G Modem Manager
 *
 * Manages SIM7600 4G modem with PPP primary connection
 * and AT+HTTP fallback for cellular connectivity.
 */

#ifndef SIM7600_H
#define SIM7600_H

#include <Arduino.h>
#include <TinyGsmClient.h>
#include "config.h"
#include "types.h"

/**
 * @brief Connection mode enumeration
 */
enum ConnectionMode {
    MODE_PPP,           ///< PPP connection (primary)
    MODE_AT_HTTP,       ///< AT+HTTP fallback
    MODE_NONE           ///< No connection
};

/**
 * @brief SIM7600 Manager class
 */
class SIM7600Manager {
public:
    SIM7600Manager();

    /**
     * @brief Initialize modem and establish connection
     * @return true on successful connection
     */
    bool init();

    /**
     * @brief Check cellular connection status
     * @return true if connected
     */
    bool checkConnection();

    /**
     * @brief Get signal quality (CSQ)
     * @return CSQ value (0-31, 99=unknown)
     */
    uint8_t getSignalQuality();

    /**
     * @brief Get signal strength as percentage
     * @return Percentage (0-100)
     */
    uint8_t getSignalPercentage();

    /**
     * @brief Get network information
     * @param operator_name Output: operator name
     * @param rat Output: radio access technology
     */
    void getNetworkInfo(char* operator_name, char* rat);

    /**
     * @brief Get current connection mode
     * @return ConnectionMode enum
     */
    ConnectionMode getConnectionMode() const { return _current_mode; }

    /**
     * @brief Attempt reconnection
     * @return true on success
     */
    bool reconnect();

    /**
     * @brief Get TinyGsm client for MQTT
     * @return Pointer to TinyGsmClient
     */
    TinyGsmClient* getClient() { return _gsm_client; }

    /**
     * @brief Get TinyGsm instance
     * @return Reference to TinyGsm
     */
    TinyGsm& getModem() { return *_modem; }

    /**
     * @brief Power cycle the modem
     */
    void powerCycle();

    /**
     * @brief Get modem firmware version
     * @param buffer Output buffer
     * @param size Buffer size
     */
    void getModemInfo(char* buffer, size_t size);

    /**
     * @brief Check if SIM card is ready
     * @return true if SIM ready
     */
    bool isSIMReady();

    /**
     * @brief Get IMSI (SIM identifier)
     * @param buffer Output buffer (min 16 bytes)
     */
    void getIMSI(char* buffer);

    /**
     * @brief Enable/disable airplane mode
     * @param enable true to enable
     */
    void setAirplaneMode(bool enable);

private:
    TinyGsm* _modem;               ///< TinyGsm modem instance
    TinyGsmClient* _gsm_client;    ///< GSM client for TCP
    bool _initialized;              ///< Initialization status
    bool _connected;                ///< Connection status
    ConnectionMode _current_mode;   ///< Current connection mode

    /** @brief UART configuration */
    HardwareSerial* _modem_serial;

    /** @brief Connection state */
    uint32_t _last_check;           ///< Last connection check
    uint8_t _consecutive_failures;  ///< Failure counter
    uint8_t _current_csq;           ///< Current signal quality

    /** @brief APN configuration */
    const char* _apn;
    const char* _apn_user;
    const char* _apn_pass;

    /**
     * @brief Initialize modem hardware (power, baud)
     */
    void initHardware();

    /**
     * @brief Establish PPP connection
     * @return true on success
     */
    bool connectPPP();

    /**
     * @brief Establish AT+HTTP fallback connection
     * @return true on success
     */
    bool connectATHTTP();

    /**
     * @brief Verify PPP connection is alive
     * @return true if PPP active
     */
    bool verifyPPP();

    /**
     * @brief Send AT command and wait for response
     * @param command AT command string
     * @param expected Expected response
     * @param timeout Timeout in ms
     * @return true if expected response received
     */
    bool sendATCommand(const char* command, const char* expected, uint32_t timeout);

    /**
     * @brief Wait for network registration
     * @param timeout Timeout in ms
     * @return true if registered
     */
    bool waitForRegistration(uint32_t timeout);
};

#endif // SIM7600_H
