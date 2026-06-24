export interface MovingBox {
  id: string;
  name: string;
  lat: number;
  lng: number;
  heading: number;
  speed: number;
  color: string;
  district?: string;
  city?: string;
  country?: string;
  battery: number;
  signal: number;
  isActive: boolean;
  aqi?: number;
  temp?: number;
  routeIndex: number;
  route: [number, number][];
  segmentProgress: number;
}

function seededRandom(seed: number): number {
  const x = Math.sin(seed) * 10000;
  return x - Math.floor(x);
}

// Tehran major roads (approximate grid aligned to real streets)
const TEHRAN_ROADS: [number, number][] = [
  // Valiasr St (N-S)
  [51.3890, 35.6600], [51.3890, 35.6650], [51.3890, 35.6700], [51.3890, 35.6750],
  [51.3890, 35.6800], [51.3890, 35.6850], [51.3890, 35.6900], [51.3890, 35.6950],
  [51.3890, 35.7000], [51.3890, 35.7050], [51.3890, 35.7100],
  // Enghelab St (E-W)
  [51.3700, 35.6950], [51.3750, 35.6950], [51.3800, 35.6950], [51.3850, 35.6950],
  [51.3900, 35.6950], [51.3950, 35.6950], [51.4000, 35.6950], [51.4050, 35.6950],
  // Azadi St (E-W)
  [51.3700, 35.6850], [51.3750, 35.6850], [51.3800, 35.6850], [51.3850, 35.6850],
  [51.3900, 35.6850], [51.3950, 35.6850], [51.4000, 35.6850],
  // Modarres Expwy (NW-SE)
  [51.3750, 35.7100], [51.3780, 35.7050], [51.3810, 35.7000], [51.3840, 35.6950],
  [51.3870, 35.6900], [51.3900, 35.6850], [51.3930, 35.6800],
  // Chamran Expwy (N-S)
  [51.3920, 35.6650], [51.3920, 35.6700], [51.3920, 35.6750], [51.3920, 35.6800],
  [51.3920, 35.6850], [51.3920, 35.6900], [51.3920, 35.6950], [51.3920, 35.7000],
  // Niayesh Expwy (E-W)
  [51.3700, 35.6750], [51.3750, 35.6750], [51.3800, 35.6750], [51.3850, 35.6750],
  [51.3900, 35.6750], [51.3950, 35.6750], [51.4000, 35.6750],
  // Resalat Expwy (E-W)
  [51.3700, 35.6800], [51.3750, 35.6800], [51.3800, 35.6800], [51.3850, 35.6800],
  [51.3900, 35.6800], [51.3950, 35.6800], [51.4000, 35.6800],
  // Hakim St (E-W)
  [51.3700, 35.6900], [51.3750, 35.6900], [51.3800, 35.6900], [51.3850, 35.6900],
  [51.3900, 35.6900], [51.3950, 35.6900], [51.4000, 35.6900],
  // Squad Sq area
  [51.3830, 35.6920], [51.3830, 35.6960], [51.3830, 35.7000],
  [51.3960, 35.6920], [51.3960, 35.6960], [51.3960, 35.7000],
];

// Speed ranges: realistic city driving (km/h -> lat/lng per 100ms tick)
// 1 degree latitude ~ 111km, 1 degree longitude ~ 85km at Tehran latitude
// 30 km/h = 0.0083 km/tick = ~0.000075 lat/tick at 100ms
// We want speeds between 15-60 km/h for city driving
const SPEED_CONFIG = {
  minKmh: 15,
  maxKmh: 60,
  // At 100ms tick, degrees per tick
  // lat: kmh / 111000 * 100ms / 1000ms = kmh * 0.0000009
  latFactor: 1 / 111000,  // degrees per meter
  lngFactor: 1 / 85000,   // degrees per meter at 35 lat
};

function kmhToLatPerTick(kmh: number): number {
  // meters per tick = kmh * 1000 / 3600 * 0.1
  const metersPerTick = kmh * 1000 / 3600 * 0.1;
  return metersPerTick * SPEED_CONFIG.latFactor;
}

function kmhToLngPerTick(kmh: number): number {
  const metersPerTick = kmh * 1000 / 3600 * 0.1;
  return metersPerTick * SPEED_CONFIG.lngFactor;
}

// Find nearest road intersection point
function findNearestRoadPoint(lat: number, lng: number): [number, number] | null {
  let nearest: [number, number] | null = null;
  let minDist = Infinity;
  for (const road of TEHRAN_ROADS) {
    const d = Math.sqrt(Math.pow(lat - road[1], 2) + Math.pow(lng - road[0], 2));
    if (d < minDist) {
      minDist = d;
      nearest = road;
    }
  }
  return nearest;
}

// Generate a realistic route along roads
function generateRoadRoute(startLat: number, startLng: number, seed: number, numStops: number = 12): [number, number][] {
  const route: [number, number][] = [[startLng, startLat]];
  let lat = startLat;
  let lng = startLng;

  for (let i = 0; i < numStops; i++) {
    // Pick a road point that is reachable (not too far)
    const candidates = TEHRAN_ROADS.filter(r => {
      const d = Math.sqrt(Math.pow(lat - r[1], 2) + Math.pow(lng - r[0], 2));
      return d > 0.001 && d < 0.025; // between 100m and 2.5km away
    });

    if (candidates.length === 0) break;

    // Pick a random reachable point, biased toward closer ones for realistic block sizes
    const sorted = candidates.sort((a, b) => {
      const da = Math.sqrt(Math.pow(lat - a[1], 2) + Math.pow(lng - a[0], 2));
      const db = Math.sqrt(Math.pow(lat - b[1], 2) + Math.pow(lng - b[0], 2));
      return da - db;
    });

    // Weight toward closer intersections (realistic city blocks)
    const idx = Math.floor(Math.pow(seededRandom(seed + i * 31), 2) * Math.min(6, sorted.length));
    const target = sorted[idx];

    // Interpolate along road (not straight line - follow grid)
    const dLat = target[1] - lat;
    const dLng = target[0] - lng;

    if (Math.abs(dLat) > Math.abs(dLng)) {
      // Move along latitude first, then longitude (L-shaped)
      route.push([lng, lat + dLat * 0.5]);
      route.push([target[0], lat + dLat * 0.5]);
      route.push([target[0], target[1]]);
    } else {
      // Move along longitude first, then latitude
      route.push([lng + dLng * 0.5, lat]);
      route.push([lng + dLng * 0.5, target[1]]);
      route.push([target[0], target[1]]);
    }

    lat = target[1];
    lng = target[0];
  }

  // Return to start
  route.push([route[0][0], route[0][1]]);
  return route;
}

// Global city roads (simplified grids)
const GLOBAL_ROADS: Record<string, [number, number][]> = {
  default: [],
};

function generateGlobalRoadRoute(cityLat: number, cityLng: number, seed: number): [number, number][] {
  const route: [number, number][] = [];
  let lat = cityLat + (seededRandom(seed) - 0.5) * 0.02;
  let lng = cityLng + (seededRandom(seed + 1) - 0.5) * 0.02;
  route.push([lng, lat]);

  for (let i = 0; i < 10; i++) {
    // City block pattern: move 200-800m in one direction, then turn
    const blockLat = 0.002 + seededRandom(seed + i * 41) * 0.006; // 200m-800m
    const blockLng = 0.002 + seededRandom(seed + i * 43) * 0.006;
    const dir = Math.floor(seededRandom(seed + i * 47) * 4);

    switch (dir) {
      case 0: lat += blockLat; break;
      case 1: lat -= blockLat; break;
      case 2: lng += blockLng; break;
      case 3: lng -= blockLng; break;
    }

    route.push([lng, lat]);
  }

  route.push([route[0][0], route[0][1]]);
  return route;
}

export function createMovingBoxes(
  count: number,
  config: { bounds: { north: number; south: number; east: number; west: number } },
  color: string,
  idPrefix: string,
  namePrefix: string,
  district?: string
): MovingBox[] {
  const boxes: MovingBox[] = [];
  const rangeLat = config.bounds.north - config.bounds.south;
  const rangeLng = config.bounds.east - config.bounds.west;

  for (let i = 0; i < count; i++) {
    const seed = i * 137 + 42;
    const startLat = config.bounds.south + seededRandom(seed) * rangeLat;
    const startLng = config.bounds.west + seededRandom(seed + 1) * rangeLng;
    const route = generateRoadRoute(startLat, startLng, seed);

    // Realistic speed: 15-60 km/h
    const kmh = SPEED_CONFIG.minKmh + seededRandom(seed + 3) * (SPEED_CONFIG.maxKmh - SPEED_CONFIG.minKmh);

    boxes.push({
      id: idPrefix + '-' + String(i + 1).padStart(3, '0'),
      name: namePrefix + ' ' + String.fromCharCode(65 + (i % 26)) + (Math.floor(i / 26) || ''),
      lat: startLat,
      lng: startLng,
      heading: 0,
      speed: kmh,
      color,
      district,
      battery: Math.round(30 + seededRandom(seed + 4) * 70),
      signal: Math.round(50 + seededRandom(seed + 5) * 50),
      isActive: seededRandom(seed + 6) > 0.1,
      aqi: Math.round(40 + seededRandom(seed + 7) * 160),
      temp: Math.round((15 + seededRandom(seed + 8) * 25) * 10) / 10,
      routeIndex: 0,
      route,
      segmentProgress: 0,
    });
  }
  return boxes;
}

export function createGlobalMovingBoxes(
  cities: Array<{ name: string; country: string; lat: number; lng: number; count: number; color: string }>,
): MovingBox[] {
  const boxes: MovingBox[] = [];
  let idx = 0;

  cities.forEach((city) => {
    for (let i = 0; i < city.count; i++) {
      const seed = idx * 137 + 42;
      const startLat = city.lat + (seededRandom(seed) - 0.5) * 0.03;
      const startLng = city.lng + (seededRandom(seed + 1) - 0.5) * 0.03;
      const route = generateGlobalRoadRoute(city.lat, city.lng, seed);

      const kmh = SPEED_CONFIG.minKmh + seededRandom(seed + 3) * (SPEED_CONFIG.maxKmh - SPEED_CONFIG.minKmh);

      boxes.push({
        id: city.name.substring(0, 3).toUpperCase() + '-' + String(i + 1).padStart(3, '0'),
        name: 'Box ' + String.fromCharCode(65 + (i % 26)),
        lat: startLat,
        lng: startLng,
        heading: 0,
        speed: kmh,
        color: city.color,
        city: city.name,
        country: city.country,
        battery: Math.round(30 + seededRandom(seed + 4) * 70),
        signal: Math.round(50 + seededRandom(seed + 5) * 50),
        isActive: seededRandom(seed + 6) > 0.15,
        aqi: Math.round(30 + seededRandom(seed + 7) * 180),
        temp: Math.round((10 + seededRandom(seed + 8) * 30) * 10) / 10,
        routeIndex: 0,
        route,
        segmentProgress: 0,
      });
      idx++;
    }
  });
  return boxes;
}

export function tickBoxes(boxes: MovingBox[]): MovingBox[] {
  return boxes.map((box) => {
    if (!box.isActive || box.route.length < 2) return box;

    const current = box.route[box.routeIndex];
    const nextIdx = (box.routeIndex + 1) % box.route.length;
    const next = box.route[nextIdx];

    // Target lat/lng
    const targetLng = next[0];
    const targetLat = next[1];

    // Distance to next waypoint
    const dLat = targetLat - box.lat;
    const dLng = targetLng - box.lng;
    const dist = Math.sqrt(dLat * dLat + dLng * dLng);

    // Speed in degrees per tick
    const latPerTick = kmhToLatPerTick(box.speed);
    const lngPerTick = kmhToLngPerTick(box.speed);

    // Total segment distance
    const segmentDist = Math.sqrt(
      Math.pow(next[1] - current[1], 2) + Math.pow(next[0] - current[0], 2)
    );

    // If very close to waypoint, advance to next
    if (dist < 0.0002) {
      return {
        ...box,
        routeIndex: nextIdx,
        segmentProgress: 0,
      };
    }

    // Move toward next waypoint
    const step = Math.min(latPerTick, dist);
    const ratio = step / dist;
    const newLat = box.lat + dLat * ratio;
    const newLng = box.lng + dLng * ratio;
    const heading = Math.atan2(dLng, dLat) * (180 / Math.PI);

    // Signal fluctuation
    const signalNoise = Math.sin(Date.now() / 3000 + box.lat * 1000) * 1.5;

    return {
      ...box,
      lat: newLat,
      lng: newLng,
      heading,
      signal: Math.max(40, Math.min(99, box.signal + signalNoise)),
      segmentProgress: segmentDist > 0 ? Math.min(1, (box.segmentProgress * segmentDist + step) / segmentDist) : 0,
    };
  });
}

export function generateConnections(boxes: MovingBox[], maxPerBox: number = 2, maxTotal: number = 300): [string, string][] {
  const conns: [string, string][] = [];
  const activeBoxes = boxes.filter(b => b.isActive);

  for (let i = 0; i < activeBoxes.length && conns.length < maxTotal; i++) {
    const box = activeBoxes[i];
    const sorted = activeBoxes
      .filter(b => b.id !== box.id)
      .map(b => ({
        id: b.id,
        d: Math.sqrt(Math.pow(box.lat - b.lat, 2) + Math.pow(box.lng - b.lng, 2))
      }))
      .sort((a, b) => a.d - b.d)
      .slice(0, maxPerBox);

    sorted.forEach(s => {
      if (!conns.some(c => (c[0] === box.id && c[1] === s.id) || (c[0] === s.id && c[1] === box.id))) {
        conns.push([box.id, s.id]);
      }
    });
  }
  return conns;
}

export function connectionsToGeoJSON(boxes: MovingBox[], connections: [string, string][]): GeoJSON.FeatureCollection {
  const boxMap = new Map(boxes.map(b => [b.id, b]));
  const features: GeoJSON.Feature[] = [];
  connections.forEach(([fromId, toId]) => {
    const from = boxMap.get(fromId);
    const to = boxMap.get(toId);
    if (from && to) {
      features.push({
        type: 'Feature',
        properties: { color: from.color, from: fromId, to: toId },
        geometry: {
          type: 'LineString',
          coordinates: [[from.lng, from.lat], [to.lng, to.lat]],
        },
      });
    }
  });
  return { type: 'FeatureCollection', features };
}
