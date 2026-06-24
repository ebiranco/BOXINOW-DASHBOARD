/**
 * @file sim7600.cpp
 * @brief BOXINOW Smart Box - SIM7600 4G Modem Manager Implementation
 */

#include "sim7600.h"

// ============================================================================
// SIM7600 MANAGER IMPLEMENTATION
// ============================================================================

SIM7600Manager::SIM7600Manager()
    : _modem(nullptr),
      _gsm_client(nullptr),
      _initialized(false),
      _connected(false),
      _current_mode(MODE_NONE),
      _modem_serial(&Serial2),
      _last_check(0),
      _consecutive_failures(0),
      _current_csq(0),
      _apn("internet"),
      _apn_user(""),
      _apn_pass("") {}

bool SIM7600Manager::init() {
    DBG_PRINTLN("Initializing SIM7600 modem...");

    initHardware();

    // Initialize TinyGsm
    _modem = new TinyGsm(*_modem_serial);
    _gsm_client = new TinyGsmClient(*_modem);

    // Restart modem
    _modem->restart();
    delay(2000);

    // Check modem info
    char info[128];
    getModemInfo(info, sizeof(info));
    DBG_PRINT("Modem: %s\n", info);

    // Check SIM
    if (!isSIMReady()) {
        DBG_PRINTLN("ERROR: SIM card not ready");
        return false;
    }

    // Wait for network registration
    if (!waitForRegistration(30000)) {
        DBG_PRINTLN("ERROR: Network registration failed");
        return false;
    }

    // Try PPP connection first
    if (connectPPP()) {
        _current_mode = MODE_PPP;
        _connected = true;
        DBG_PRINTLN("Connected via PPP");
    } else if (connectATHTTP()) {
        _current_mode = MODE_AT_HTTP;
        _connected = true;
        DBG_PRINTLN("Connected via AT+HTTP (fallback)");
    } else {
        DBG_PRINTLN("ERROR: All connection methods failed");
        return false;
    }

    _initialized = true;
    return true;
}

void SIM7600Manager::initHardware() {
    // Configure power key pin
    pinMode(SIM7600_PWR_KEY, OUTPUT);
    pinMode(SIM7600_STATUS, INPUT);

    // Power cycle modem
    powerCycle();

    // Initialize UART
    _modem_serial->begin(SIM7600_BAUD, SERIAL_8N1, SIM7600_RX, SIM7600_TX);

    DBG_PRINT("SIM7600 UART initialized on RX=%d TX=%d\n",
              SIM7600_RX, SIM7600_TX);
}

void SIM7600Manager::powerCycle() {
    DBG_PRINTLN("Power cycling SIM7600...");

    digitalWrite(SIM7600_PWR_KEY, LOW);
    delay(100);
    digitalWrite(SIM7600_PWR_KEY, HIGH);
    delay(1100);
    digitalWrite(SIM7600_PWR_KEY, LOW);

    delay(3000); // Wait for modem to boot
}

bool SIM7600Manager::checkConnection() {
    if (!_initialized || !_modem) return false;

    uint32_t now = millis();
    if (now - _last_check < 10000) return _connected; // Check every 10s

    _last_check = now;

    // Check signal quality
    _current_csq = _modem->getSignalQuality();
    DBG_PRINT("Signal quality (CSQ): %d\n", _current_csq);

    // Verify connection based on mode
    bool alive = false;
    if (_current_mode == MODE_PPP) {
        alive = verifyPPP();
    } else if (_current_mode == MODE_AT_HTTP) {
        alive = _modem->isNetworkConnected();
    }

    if (alive) {
        _consecutive_failures = 0;
        _connected = true;
    } else {
        _consecutive_failures++;
        if (_consecutive_failures >= 3) {
            _connected = false;
            DBG_PRINTLN("Connection lost, attempting reconnect...");
            reconnect();
        }
    }

    return _connected;
}

uint8_t SIM7600Manager::getSignalQuality() {
    if (!_modem) return 99;
    return _modem->getSignalQuality();
}

uint8_t SIM7600Manager::getSignalPercentage() {
    return csqToPercentage(getSignalQuality());
}

void SIM7600Manager::getNetworkInfo(char* operator_name, char* rat) {
    if (!_modem) {
        strlcpy(operator_name, "Unknown", 32);
        strlcpy(rat, "Unknown", 32);
        return;
    }

    String op = _modem->getOperator();
    strlcpy(operator_name, op.c_str(), 32);

    // Get radio access technology
    int8_t type = _modem->getBattPercent(); // Placeholder
    strlcpy(rat, "LTE", 32); // Default to LTE for SIM7600
}

bool SIM7600Manager::connectPPP() {
    DBG_PRINT("Connecting PPP with APN: %s\n", _apn);

    if (!_modem->gprsConnect(_apn, _apn_user, _apn_pass)) {
        DBG_PRINTLN("PPP GPRS connect failed");
        return false;
    }

    // Wait for IP assignment
    uint32_t start = millis();
    while (millis() - start < 30000) {
        if (_modem->isGprsConnected()) {
            DBG_PRINTLN("PPP connected");
            return true;
        }
        delay(1000);
    }

    DBG_PRINTLN("PPP connection timeout");
    return false;
}

bool SIM7600Manager::connectATHTTP() {
    DBG_PRINT("Connecting AT+HTTP with APN: %s\n", _apn);

    // Enable GPS (optional)
    _modem->enableGPS();

    // Simple GPRS connection for HTTP
    return _modem->gprsConnect(_apn, _apn_user, _apn_pass);
}

bool SIM7600Manager::verifyPPP() {
    if (!_modem) return false;
    return _modem->isGprsConnected();
}

bool SIM7600Manager::sendATCommand(const char* command, const char* expected,
                                    uint32_t timeout) {
    _modem_serial->println(command);

    uint32_t start = millis();
    char response[256] = {0};
    uint16_t idx = 0;

    while (millis() - start < timeout) {
        while (_modem_serial->available()) {
            char c = _modem_serial->read();
            if (idx < sizeof(response) - 1) {
                response[idx++] = c;
                response[idx] = '\0';
            }
        }

        if (strstr(response, expected)) {
            return true;
        }
        delay(10);
    }

    return false;
}

bool SIM7600Manager::waitForRegistration(uint32_t timeout) {
    DBG_PRINT("Waiting for network registration (timeout: %lu ms)\n", timeout);

    uint32_t start = millis();
    while (millis() - start < timeout) {
        if (_modem->isNetworkConnected()) {
            DBG_PRINTLN("Network registered");
            return true;
        }
        delay(1000);
    }

    return false;
}

bool SIM7600Manager::reconnect() {
    DBG_PRINTLN("Attempting modem reconnect...");

    // Disconnect existing connection
    _modem->gprsDisconnect();
    delay(2000);

    // Try PPP first
    if (connectPPP()) {
        _current_mode = MODE_PPP;
        _connected = true;
        return true;
    }

    // Fallback to AT+HTTP
    if (connectATHTTP()) {
        _current_mode = MODE_AT_HTTP;
        _connected = true;
        return true;
    }

    return false;
}

void SIM7600Manager::getModemInfo(char* buffer, size_t size) {
    if (!_modem) {
        strlcpy(buffer, "No modem", size);
        return;
    }

    String info = _modem->getModemInfo();
    strlcpy(buffer, info.c_str(), size);
}

bool SIM7600Manager::isSIMReady() {
    if (!_modem) return false;
    return _modem->getSimStatus() == 1;
}

void SIM7600Manager::getIMSI(char* buffer) {
    if (!_modem) {
        strlcpy(buffer, "Unknown", 16);
        return;
    }

    String imsi = _modem->getIMSI();
    strlcpy(buffer, imsi.c_str(), 16);
}

void SIM7600Manager::setAirplaneMode(bool enable) {
    if (!_modem) return;

    if (enable) {
        sendATCommand("AT+CFUN=0", "OK", 5000);
    } else {
        sendATCommand("AT+CFUN=1", "OK", 5000);
    }
}
