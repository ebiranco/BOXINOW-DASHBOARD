/**
 * @file ota_handler.cpp
 * @brief BOXINOW Smart Box - OTA Update Handler Implementation
 */

#include "ota_handler.h"
#include <Update.h>
#include <SHA256.h>

// ============================================================================
// OTA HANDLER IMPLEMENTATION
// ============================================================================

OTAHandler::OTAHandler()
    : _initialized(false),
      _state(OTA_IDLE),
      _progress(0),
      _progress_callback(nullptr) {}

bool OTAHandler::init() {
    DBG_PRINTLN("Initializing OTA handler...");

    // Check current firmware partition
    const esp_partition_t* running = esp_ota_get_running_partition();
    if (running) {
        DBG_PRINT("Running partition: %s\n", running->label);
    }

    _initialized = true;
    DBG_PRINT("Current firmware version: %s\n", getCurrentVersion());

    return true;
}

bool OTAHandler::checkForUpdate(VersionInfo& version_info) {
    if (!_initialized) return false;

    _state = OTA_CHECKING;
    updateProgress(0, "Checking for updates...");

    if (!fetchVersionManifest(version_info)) {
        _state = OTA_IDLE;
        return false;
    }

    // Compare versions
    const char* current = getCurrentVersion();
    if (compareVersions(version_info.version, current) > 0) {
        DBG_PRINT("Update available: %s -> %s\n", current, version_info.version);
        _latest_version = version_info;
        _state = OTA_IDLE;
        return true;
    }

    DBG_PRINTLN("No update available");
    _state = OTA_IDLE;
    return false;
}

bool OTAHandler::downloadAndInstall(const char* url) {
    if (!_initialized || !url) return false;

    _state = OTA_DOWNLOADING;
    _progress = 0;
    updateProgress(0, "Starting download...");

    if (!downloadFirmware(url, _latest_version.size)) {
        _state = OTA_FAILED;
        return false;
    }

    _state = OTA_INSTALLING;
    updateProgress(90, "Installing firmware...");

    // Verify checksum
    if (!verifyChecksum(_latest_version.checksum)) {
        DBG_PRINTLN("Checksum verification failed");
        _state = OTA_FAILED;
        return false;
    }

    // End update (commits to flash)
    if (!Update.end(true)) {
        DBG_PRINT("Update end failed: %s\n", Update.errorString());
        _state = OTA_FAILED;
        return false;
    }

    _state = OTA_COMPLETE;
    updateProgress(100, "Update complete, restarting...");

    DBG_PRINTLN("OTA update successful, restarting in 3 seconds...");
    delay(3000);
    ESP.restart();

    return true;
}

bool OTAHandler::performUpdate() {
    VersionInfo version_info;
    if (!checkForUpdate(version_info)) {
        return false;
    }

    return downloadAndInstall(version_info.url);
}

void OTAHandler::setProgressCallback(OTAProgressCallback callback) {
    _progress_callback = callback;
}

bool OTAHandler::isInProgress() const {
    return _state == OTA_CHECKING || _state == OTA_DOWNLOADING ||
           _state == OTA_INSTALLING;
}

void OTAHandler::rollback() {
    DBG_PRINTLN("Initiating OTA rollback...");

    const esp_partition_t* last_invalid = esp_ota_get_last_invalid_partition();
    if (last_invalid) {
        esp_ota_set_boot_partition(last_invalid);
        DBG_PRINT("Boot partition set to: %s\n", last_invalid->label);
    }

    _state = OTA_ROLLBACK;
    delay(1000);
    ESP.restart();
}

const char* OTAHandler::getCurrentVersion() {
    return FIRMWARE_VERSION;
}

int OTAHandler::compareVersions(const char* v1, const char* v2) {
    int v1_major, v1_minor, v1_patch;
    int v2_major, v2_minor, v2_patch;

    sscanf(v1, "%d.%d.%d", &v1_major, &v1_minor, &v1_patch);
    sscanf(v2, "%d.%d.%d", &v2_major, &v2_minor, &v2_patch);

    if (v1_major != v2_major) return v1_major - v2_major;
    if (v1_minor != v2_minor) return v1_minor - v2_minor;
    return v1_patch - v2_patch;
}

// ============================================================================
// PRIVATE METHODS
// ============================================================================

bool OTAHandler::fetchVersionManifest(VersionInfo& version_info) {
    HTTPClient http;
    http.begin(OTA_VERSION_URL);
    http.setTimeout(10000);

    int http_code = http.GET();
    if (http_code != 200) {
        DBG_PRINT("Version check failed: HTTP %d\n", http_code);
        http.end();
        return false;
    }

    String payload = http.getString();
    http.end();

    // Parse JSON
    StaticJsonDocument<512> doc;
    DeserializationError error = deserializeJson(doc, payload);

    if (error) {
        DBG_PRINT("JSON parse error: %s\n", error.c_str());
        return false;
    }

    strlcpy(version_info.version, doc["version"] | "0.0.0",
            sizeof(version_info.version));
    strlcpy(version_info.url, doc["url"] | "", sizeof(version_info.url));
    strlcpy(version_info.checksum, doc["checksum"] | "",
            sizeof(version_info.checksum));
    version_info.size = doc["size"] | 0;
    strlcpy(version_info.release_notes, doc["notes"] | "",
            sizeof(version_info.release_notes));

    DBG_PRINT("Version manifest: %s (%lu bytes)\n",
              version_info.version, version_info.size);

    return true;
}

bool OTAHandler::downloadFirmware(const char* url, uint32_t size) {
    HTTPClient http;
    http.begin(url);
    http.setTimeout(30000);

    int http_code = http.GET();
    if (http_code != 200) {
        DBG_PRINT("Download failed: HTTP %d\n", http_code);
        http.end();
        return false;
    }

    int content_length = http.getSize();
    if (content_length <= 0) {
        content_length = size;
    }

    DBG_PRINT("Downloading firmware: %d bytes\n", content_length);

    // Start OTA update
    if (!Update.begin(content_length)) {
        DBG_PRINT("Update begin failed: %s\n", Update.errorString());
        http.end();
        return false;
    }

    // Download and write to flash
    WiFiClient* stream = http.getStreamPtr();
    uint8_t buffer[1024];
    int written = 0;
    uint32_t progress_timer = millis();

    while (http.connected() && written < content_length) {
        size_t available = stream->available();
        if (available) {
            int bytes_read = stream->readBytes(buffer,
                                               min(available, sizeof(buffer)));
            size_t bytes_written = Update.write(buffer, bytes_read);

            if (bytes_written != bytes_read) {
                DBG_PRINT("Write mismatch: %d vs %d\n", bytes_read, bytes_written);
                Update.abort();
                http.end();
                return false;
            }

            written += bytes_written;

            // Update progress every 500ms
            if (millis() - progress_timer > 500) {
                uint8_t progress = (written * 100) / content_length;
                _progress = progress;
                updateProgress(progress, "Downloading...");
                progress_timer = millis();
            }
        }
        delay(1);
    }

    http.end();

    DBG_PRINT("Download complete: %d bytes\n", written);
    return (written == content_length);
}

bool OTAHandler::verifyChecksum(const char* expected) {
    if (strlen(expected) == 0) {
        DBG_PRINTLN("No checksum to verify");
        return true;
    }

    // Calculate SHA256 of running firmware
    SHA256 sha256;

    const esp_partition_t* partition = esp_ota_get_running_partition();
    if (!partition) return false;

    // Read partition and calculate hash
    uint8_t buffer[512];
    size_t offset = 0;

    while (offset < partition->size) {
        size_t read_size = min(sizeof(buffer),
                               (size_t)(partition->size - offset));

        if (esp_partition_read(partition, offset, buffer, read_size) != ESP_OK) {
            return false;
        }

        sha256.update(buffer, read_size);
        offset += read_size;
    }

    // Get hash
    uint8_t hash[32];
    sha256.finalize(hash, sizeof(hash));

    // Convert to hex string
    char calculated[65];
    for (int i = 0; i < 32; i++) {
        sprintf(calculated + i * 2, "%02x", hash[i]);
    }
    calculated[64] = '\0';

    DBG_PRINT("Expected: %s\n", expected);
    DBG_PRINT("Calculated: %s\n", calculated);

    return strcmp(calculated, expected) == 0;
}

void OTAHandler::updateProgress(uint8_t progress, const char* status) {
    _progress = progress;

    if (_progress_callback) {
        _progress_callback(progress, status);
    }

    DBG_PRINT("OTA Progress: %d%% - %s\n", progress, status);
}
