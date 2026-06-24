/**
 * @file ota_handler.h
 * @brief BOXINOW Smart Box - OTA Update Handler
 *
 * HTTP-based OTA updates with version checking, checksum
 * verification, progress reporting, and rollback support.
 */

#ifndef OTA_HANDLER_H
#define OTA_HANDLER_H

#include <Arduino.h>
#include <HTTPClient.h>
#include <Update.h>
#include "config.h"
#include "types.h"

/**
 * @brief OTA progress callback type
 */
typedef void (*OTAProgressCallback)(uint8_t progress, const char* status);

/**
 * @brief OTA state enumeration
 */
enum OTAState {
    OTA_IDLE,
    OTA_CHECKING,
    OTA_DOWNLOADING,
    OTA_INSTALLING,
    OTA_COMPLETE,
    OTA_FAILED,
    OTA_ROLLBACK
};

/**
 * @brief Version info structure
 */
struct VersionInfo {
    char version[16];           ///< Semantic version string
    char url[256];              ///< Firmware download URL
    char checksum[64];          ///< SHA256 checksum
    uint32_t size;              ///< Firmware size in bytes
    char release_notes[512];    ///< Release notes

    VersionInfo() : size(0) {
        memset(version, 0, sizeof(version));
        memset(url, 0, sizeof(url));
        memset(checksum, 0, sizeof(checksum));
        memset(release_notes, 0, sizeof(release_notes));
    }
};

/**
 * @brief OTA Handler class
 */
class OTAHandler {
public:
    OTAHandler();

    /**
     * @brief Initialize OTA handler
     * @return true on success
     */
    bool init();

    /**
     * @brief Check for available update
     * @param version_info Output: version information
     * @return true if update available
     */
    bool checkForUpdate(VersionInfo& version_info);

    /**
     * @brief Download and install firmware update
     * @param url Firmware download URL
     * @return true on success
     */
    bool downloadAndInstall(const char* url);

    /**
     * @brief Execute full OTA update flow
     * @return true on success
     */
    bool performUpdate();

    /**
     * @brief Set progress callback
     * @param callback Function to call on progress
     */
    void setProgressCallback(OTAProgressCallback callback);

    /**
     * @brief Get current OTA state
     * @return OTAState enum
     */
    OTAState getState() const { return _state; }

    /**
     * @brief Get download progress
     * @return Progress percentage (0-100)
     */
    uint8_t getProgress() const { return _progress; }

    /**
     * @brief Check if OTA is in progress
     * @return true if downloading or installing
     */
    bool isInProgress() const;

    /**
     * @brief Trigger rollback to previous firmware
     */
    void rollback();

    /**
     * @brief Get current firmware version
     * @return Version string
     */
    static const char* getCurrentVersion();

    /**
     * @brief Compare semantic version strings
     * @param v1 First version
     * @param v2 Second version
     * @return -1 if v1<v2, 0 if equal, 1 if v1>v2
     */
    static int compareVersions(const char* v1, const char* v2);

private:
    bool _initialized;              ///< Initialization status
    OTAState _state;                ///< Current OTA state
    uint8_t _progress;              ///< Download progress

    /** @brief Version info */
    VersionInfo _current_version;   ///< Current firmware version
    VersionInfo _latest_version;    ///< Latest available version

    /** @brief HTTP client for downloads */
    HTTPClient _http;

    /** @brief Progress callback */
    OTAProgressCallback _progress_callback;

    /** @brief SHA256 context for checksum */
    // Note: ESP32 has hardware SHA256 support

    /**
     * @brief Fetch version manifest from server
     * @param version_info Output: parsed version info
     * @return true on success
     */
    bool fetchVersionManifest(VersionInfo& version_info);

    /**
     * @brief Download firmware binary
     * @param url Download URL
     * @param size Expected size
     * @return true on success
     */
    bool downloadFirmware(const char* url, uint32_t size);

    /**
     * @brief Verify firmware checksum (SHA256)
     * @param expected Expected checksum
     * @return true if checksum matches
     */
    bool verifyChecksum(const char* expected);

    /**
     * @brief Update progress state
     * @param progress New progress value
     * @param status Status message
     */
    void updateProgress(uint8_t progress, const char* status);
};

#endif // OTA_HANDLER_H
