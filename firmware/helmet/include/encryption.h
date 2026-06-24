#ifndef ENCRYPTION_H
#define ENCRYPTION_H

#include <cstdint>
#include <cstddef>

class Encryption {
public:
    Encryption() = default;
    ~Encryption() = default;

    /**
     * Initialize encryption with shared AES key
     */
    void begin(const uint8_t key[16]);

    /**
     * Encrypt data in-place using AES-128-CTR
     * @param data  Buffer to encrypt (modified in-place)
     * @param len   Length of data to encrypt
     * @param nonce 16-byte nonce (random per packet)
     * @return true on success
     */
    bool encrypt(uint8_t *data, size_t len, const uint8_t nonce[16]);

    /**
     * Decrypt data in-place using AES-128-CTR
     * @param data  Buffer to decrypt (modified in-place)
     * @param len   Length of data to decrypt
     * @param nonce 16-byte nonce used during encryption
     * @return true on success
     */
    bool decrypt(uint8_t *data, size_t len, const uint8_t nonce[16]);

    /**
     * Generate a random 16-byte nonce
     */
    static void generateNonce(uint8_t nonce[16]);

private:
    uint8_t _key[16];
    bool _initialized = false;

    // AES-128-CTR core operations
    void aesEncryptBlock(const uint8_t in[16], uint8_t out[16]);
    void xorBlocks(uint8_t *dst, const uint8_t *a, const uint8_t *b, size_t len);
};

#endif // ENCRYPTION_H
