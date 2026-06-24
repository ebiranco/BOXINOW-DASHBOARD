# =============================================================================
# COTURN TURN/STUN Server - BOXINOW IoT Platform
# =============================================================================
# TURN server for WebRTC NAT traversal
# Enables browser-to-device communication behind firewalls
# =============================================================================

FROM coturn/coturn:latest

LABEL maintainer="BOXINOW Team <devops@boxinow.com>"
LABEL description="COTURN TURN/STUN server for BOXINOW WebRTC communication"

# Copy custom configuration
COPY turnserver.conf /etc/coturn/turnserver.conf

# Expose TURN ports
# 3478 - TURN (TCP/UDP)
# 5349 - TURNS (TLS)
# 49152-65535 - Relay ports (UDP)
EXPOSE 3478 3478/udp 5349 5349/udp 49152-65535/udp

# Healthcheck using turnutils_uclient
HEALTHCHECK --interval=60s --timeout=10s --start-period=15s --retries=3 \
  CMD turnutils_uclient -T -u test -w test 127.0.0.1 || exit 1
