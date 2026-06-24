export interface TelemetryPayload {
  box_id: string;
  timestamp: number;
  gps: {
    lat: number;
    lng: number;
    speed: number;
    heading: number;
  };
  sensors: {
    temp_cold: number;
    temp_hot: number;
    cpu_temp: number;
    air_quality: number;
    humidity: number;
  };
  battery: {
    voltage: number;
    percentage: number;
    charging: boolean;
  };
  fans: {
    speed_cold: number;
    speed_hot: number;
  };
  lora?: {
    rssi: number;
    snr: number;
    peers: string[];
  };
  helmet?: {
    battery_pct: number;
    signal_strength: number;
    paired: boolean;
  };
}

interface ValidationResult {
  valid: boolean;
  errors: string[];
}

function isNumber(val: unknown): val is number {
  return typeof val === "number" && !isNaN(val);
}

function isObject(val: unknown): val is Record<string, unknown> {
  return typeof val === "object" && val !== null && !Array.isArray(val);
}

function isBoolean(val: unknown): val is boolean {
  return typeof val === "boolean";
}

function isString(val: unknown): val is string {
  return typeof val === "string";
}

function isStringArray(val: unknown): val is string[] {
  return Array.isArray(val) && val.every((item) => typeof item === "string");
}

function sanitizeString(input: unknown): string {
  if (!isString(input)) return "";
  return input.replace(/[<>'"]/g, "").trim().slice(0, 255);
}

export function validatePayload(data: unknown): ValidationResult {
  const errors: string[] = [];

  if (!isObject(data)) {
    return { valid: false, errors: ["Payload must be a JSON object"] };
  }

  // Required: box_id
  if (!isString(data.box_id) || data.box_id.length === 0) {
    errors.push("box_id is required and must be a string");
  }

  // Required: timestamp
  if (!isNumber(data.timestamp)) {
    errors.push("timestamp is required and must be a number");
  } else {
    const now = Date.now();
    const oneHourAgo = now - 3_600_000;
    if (data.timestamp > now + 60_000) {
      errors.push("timestamp is in the future");
    }
    if (data.timestamp < oneHourAgo) {
      errors.push("timestamp is older than 1 hour");
    }
  }

  // Required: gps
  if (!isObject(data.gps)) {
    errors.push("gps object is required");
  } else {
    const gps = data.gps;
    if (!isNumber(gps.lat) || gps.lat < -90 || gps.lat > 90) {
      errors.push("gps.lat must be between -90 and 90");
    }
    if (!isNumber(gps.lng) || gps.lng < -180 || gps.lng > 180) {
      errors.push("gps.lng must be between -180 and 180");
    }
    if (!isNumber(gps.speed) || gps.speed < 0 || gps.speed > 300) {
      errors.push("gps.speed must be between 0 and 300");
    }
    if (!isNumber(gps.heading) || gps.heading < 0 || gps.heading > 360) {
      errors.push("gps.heading must be between 0 and 360");
    }
  }

  // Required: sensors
  if (!isObject(data.sensors)) {
    errors.push("sensors object is required");
  } else {
    const s = data.sensors;
    const tempFields = ["temp_cold", "temp_hot", "cpu_temp"] as const;
    for (const field of tempFields) {
      if (!isNumber(s[field]) || s[field] < -40 || s[field] > 85) {
        errors.push(`sensors.${field} must be between -40 and 85`);
      }
    }
    if (!isNumber(s.air_quality) || s.air_quality < 0 || s.air_quality > 500) {
      errors.push("sensors.air_quality must be between 0 and 500");
    }
    if (!isNumber(s.humidity) || s.humidity < 0 || s.humidity > 100) {
      errors.push("sensors.humidity must be between 0 and 100");
    }
  }

  // Required: battery
  if (!isObject(data.battery)) {
    errors.push("battery object is required");
  } else {
    const b = data.battery;
    if (!isNumber(b.voltage) || b.voltage < 0 || b.voltage > 60) {
      errors.push("battery.voltage must be between 0 and 60");
    }
    if (!isNumber(b.percentage) || b.percentage < 0 || b.percentage > 100) {
      errors.push("battery.percentage must be between 0 and 100");
    }
    if (!isBoolean(b.charging)) {
      errors.push("battery.charging must be a boolean");
    }
  }

  // Required: fans
  if (!isObject(data.fans)) {
    errors.push("fans object is required");
  } else {
    const f = data.fans;
    if (!isNumber(f.speed_cold) || f.speed_cold < 0 || f.speed_cold > 100) {
      errors.push("fans.speed_cold must be between 0 and 100");
    }
    if (!isNumber(f.speed_hot) || f.speed_hot < 0 || f.speed_hot > 100) {
      errors.push("fans.speed_hot must be between 0 and 100");
    }
  }

  // Optional: lora
  if (data.lora !== undefined) {
    if (!isObject(data.lora)) {
      errors.push("lora must be an object");
    } else {
      const l = data.lora;
      if (!isNumber(l.rssi)) {
        errors.push("lora.rssi must be a number");
      }
      if (!isNumber(l.snr)) {
        errors.push("lora.snr must be a number");
      }
      if (l.peers !== undefined && !isStringArray(l.peers)) {
        errors.push("lora.peers must be an array of strings");
      }
    }
  }

  // Optional: helmet
  if (data.helmet !== undefined) {
    if (!isObject(data.helmet)) {
      errors.push("helmet must be an object");
    } else {
      const h = data.helmet;
      if (
        !isNumber(h.battery_pct) ||
        h.battery_pct < 0 ||
        h.battery_pct > 100
      ) {
        errors.push("helmet.battery_pct must be between 0 and 100");
      }
      if (!isNumber(h.signal_strength)) {
        errors.push("helmet.signal_strength must be a number");
      }
      if (!isBoolean(h.paired)) {
        errors.push("helmet.paired must be a boolean");
      }
    }
  }

  return { valid: errors.length === 0, errors };
}
