# =============================================================================
# Mosquitto MQTT Broker - BOXINOW IoT Platform
# =============================================================================
# Custom Mosquitto image with config, data directories, and TLS certs
# =============================================================================

FROM eclipse-mosquitto:2.0

LABEL maintainer="BOXINOW Team <devops@boxinow.com>"
LABEL description="Eclipse Mosquitto MQTT broker for BOXINOW IoT platform"

# Copy configuration files
COPY config/ /mosquitto/config/

# Create required directories
RUN mkdir -p /mosquitto/data /mosquitto/log /mosquitto/certs

# Set proper ownership for Mosquitto process
RUN chown -R mosquitto:mosquitto /mosquitto

# Expose MQTT, MQTTS, and WebSocket ports
EXPOSE 1883 8883 9883

# Healthcheck to verify broker is responding
HEALTHCHECK --interval=30s --timeout=10s --start-period=10s --retries=3 \
  CMD mosquitto_sub -h localhost -t '$$SYS/#' -C 1 -i healthcheck -W 3 || exit 1
