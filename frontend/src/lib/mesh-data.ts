// Tehran district boundaries
const TEHRAN_DISTRICTS = [
  { name: 'District 1', lat: 35.7200, lng: 51.3900, radius: 0.015 },
  { name: 'District 2', lat: 35.7000, lng: 51.3700, radius: 0.012 },
  { name: 'District 3', lat: 35.6900, lng: 51.3850, radius: 0.010 },
  { name: 'District 4', lat: 35.7100, lng: 51.4000, radius: 0.013 },
  { name: 'District 5', lat: 35.6800, lng: 51.3600, radius: 0.011 },
  { name: 'District 6', lat: 35.6950, lng: 51.3950, radius: 0.009 },
  { name: 'District 7', lat: 35.6850, lng: 51.3900, radius: 0.008 },
  { name: 'District 8', lat: 35.6920, lng: 51.3750, radius: 0.007 },
  { name: 'District 9', lat: 35.6700, lng: 51.3700, radius: 0.010 },
  { name: 'District 10', lat: 35.6820, lng: 51.3820, radius: 0.006 },
  { name: 'District 11', lat: 35.6780, lng: 51.3900, radius: 0.005 },
  { name: 'District 12', lat: 35.6750, lng: 51.3950, radius: 0.007 },
  { name: 'District 13', lat: 35.6700, lng: 51.4000, radius: 0.008 },
  { name: 'District 14', lat: 35.6650, lng: 51.4050, radius: 0.009 },
  { name: 'District 15', lat: 35.6600, lng: 51.4100, radius: 0.011 },
  { name: 'District 16', lat: 35.6550, lng: 51.4000, radius: 0.010 },
  { name: 'District 17', lat: 35.6650, lng: 51.3800, radius: 0.008 },
  { name: 'District 18', lat: 35.6550, lng: 51.3700, radius: 0.012 },
  { name: 'District 19', lat: 35.6450, lng: 51.3650, radius: 0.010 },
  { name: 'District 20', lat: 35.6400, lng: 51.3800, radius: 0.013 },
];

// World cities for global mesh
const WORLD_CITIES = [
  { name: 'Tehran', country: 'Iran', lat: 35.6892, lng: 51.3890, boxes: 30, color: '#00D4FF' },
  { name: 'Isfahan', country: 'Iran', lat: 32.6546, lng: 51.6680, boxes: 12, color: '#00D4FF' },
  { name: 'Shiraz', country: 'Iran', lat: 29.5918, lng: 52.5836, boxes: 8, color: '#00D4FF' },
  { name: 'Tabriz', country: 'Iran', lat: 38.0800, lng: 46.2919, boxes: 7, color: '#00D4FF' },
  { name: 'Mashhad', country: 'Iran', lat: 36.2972, lng: 59.6067, boxes: 10, color: '#00D4FF' },
  { name: 'Dubai', country: 'UAE', lat: 25.2048, lng: 55.2708, boxes: 15, color: '#00FFA3' },
  { name: 'Istanbul', country: 'Turkey', lat: 41.0082, lng: 28.9784, boxes: 18, color: '#00FFA3' },
  { name: 'Riyadh', country: 'Saudi Arabia', lat: 24.7136, lng: 46.6753, boxes: 12, color: '#00FFA3' },
  { name: 'London', country: 'UK', lat: 51.5074, lng: -0.1278, boxes: 20, color: '#FFB800' },
  { name: 'Paris', country: 'France', lat: 48.8566, lng: 2.3522, boxes: 16, color: '#FFB800' },
  { name: 'Berlin', country: 'Germany', lat: 52.5200, lng: 13.4050, boxes: 14, color: '#FFB800' },
  { name: 'Moscow', country: 'Russia', lat: 55.7558, lng: 37.6173, boxes: 12, color: '#FFB800' },
  { name: 'New York', country: 'USA', lat: 40.7128, lng: -74.0060, boxes: 22, color: '#FF4D4D' },
  { name: 'Los Angeles', country: 'USA', lat: 34.0522, lng: -118.2437, boxes: 18, color: '#FF4D4D' },
  { name: 'Chicago', country: 'USA', lat: 41.8781, lng: -87.6298, boxes: 12, color: '#FF4D4D' },
  { name: 'Tokyo', country: 'Japan', lat: 35.6762, lng: 139.6503, boxes: 20, color: '#00FF84' },
  { name: 'Seoul', country: 'South Korea', lat: 37.5665, lng: 126.9780, boxes: 14, color: '#00FF84' },
  { name: 'Beijing', country: 'China', lat: 39.9042, lng: 116.4074, boxes: 25, color: '#00FF84' },
  { name: 'Shanghai', country: 'China', lat: 31.2304, lng: 121.4737, boxes: 18, color: '#00FF84' },
  { name: 'Mumbai', country: 'India', lat: 19.0760, lng: 72.8777, boxes: 15, color: '#00FF84' },
  { name: 'Delhi', country: 'India', lat: 28.7041, lng: 77.1025, boxes: 12, color: '#00FF84' },
  { name: 'Singapore', country: 'Singapore', lat: 1.3521, lng: 103.8198, boxes: 16, color: '#00FFA3' },
  { name: 'Sydney', country: 'Australia', lat: -33.8688, lng: 151.2093, boxes: 14, color: '#00FFA3' },
  { name: 'São Paulo', country: 'Brazil', lat: -23.5505, lng: -46.6333, boxes: 12, color: '#FFB800' },
];

// AQI scale descriptions
const AQI_LEVELS = [
  { min: 0, max: 50, label: 'Good', color: '#00FF84', advice: 'Air quality is satisfactory' },
  { min: 51, max: 100, label: 'Moderate', color: '#FFB800', advice: 'Acceptable quality' },
  { min: 101, max: 150, label: 'Unhealthy for Sensitive', color: '#FF8C00', advice: 'Sensitive groups may be affected' },
  { min: 151, max: 200, label: 'Unhealthy', color: '#FF4D4D', advice: 'Everyone may begin to experience effects' },
  { min: 201, max: 300, label: 'Very Unhealthy', color: '#9933FF', advice: 'Health alert: increased risk' },
  { min: 301, max: 500, label: 'Hazardous', color: '#7D0023', advice: 'Emergency conditions' },
];

export interface AirQualityData {
  aqi: number;
  pm25: number;
  pm10: number;
  o3: number;
  no2: number;
  so2: number;
  co: number;
  temperature: number;
  humidity: number;
  windSpeed: number;
  windDirection: string;
  pressure: number;
  visibility: number;
  uvIndex: number;
  description: string;
  color: string;
}

export interface WeatherData {
  temp: number;
  feelsLike: number;
  humidity: number;
  description: string;
  icon: string;
  windSpeed: number;
  windDirection: string;
  pressure: number;
  visibility: number;
  uvIndex: number;
  sunrise: string;
  sunset: string;
}

export interface MeshBox {
  id: string;
  name: string;
  lat: number;
  lng: number;
  district?: string;
  city?: string;
  country?: string;
  battery: number;
  signal: number;
  speed: number;
  airQuality: AirQualityData;
  weather: WeatherData;
  lastUpdate: string;
  isActive: boolean;
}

export interface GlobalCity {
  name: string;
  country: string;
  lat: number;
  lng: number;
  boxes: MeshBox[];
  color: string;
  totalAqi: number;
}

// Seeded random for consistent data
function seededRandom(seed: number): number {
  const x = Math.sin(seed) * 10000;
  return x - Math.floor(x);
}

// Generate AQI data
function generateAirQuality(seed: number, district?: string): AirQualityData {
  const baseAqi = district ? 80 + seededRandom(seed * 7) * 120 : 40 + seededRandom(seed * 3) * 160;
  const aqi = Math.round(baseAqi);
  const level = AQI_LEVELS.find(l => aqi >= l.min && aqi <= l.max) || AQI_LEVELS[0];

  return {
    aqi,
    pm25: Math.round(10 + seededRandom(seed * 11) * 80),
    pm10: Math.round(20 + seededRandom(seed * 13) * 120),
    o3: Math.round(20 + seededRandom(seed * 17) * 60),
    no2: Math.round(10 + seededRandom(seed * 19) * 50),
    so2: Math.round(5 + seededRandom(seed * 23) * 20),
    co: Math.round((0.5 + seededRandom(seed * 29) * 3) * 10) / 10,
    temperature: Math.round((15 + seededRandom(seed * 31) * 25) * 10) / 10,
    humidity: Math.round(30 + seededRandom(seed * 37) * 50),
    windSpeed: Math.round((2 + seededRandom(seed * 41) * 20) * 10) / 10,
    windDirection: ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.floor(seededRandom(seed * 43) * 8)],
    pressure: Math.round(1000 + seededRandom(seed * 47) * 30),
    visibility: Math.round(5 + seededRandom(seed * 53) * 15),
    uvIndex: Math.round(1 + seededRandom(seed * 59) * 10),
    description: level.label,
    color: level.color,
  };
}

// Generate weather data
function generateWeather(seed: number, lat: number): WeatherData {
  const isHot = lat < 30 || lat > 40;
  const baseTemp = isHot ? 30 + seededRandom(seed * 61) * 15 : 10 + seededRandom(seed * 67) * 20;
  const conditions = ['Clear', 'Partly Cloudy', 'Cloudy', 'Light Rain', 'Sunny', 'Overcast'];
  
  return {
    temp: Math.round(baseTemp * 10) / 10,
    feelsLike: Math.round((baseTemp + (seededRandom(seed * 71) * 6 - 3)) * 10) / 10,
    humidity: Math.round(30 + seededRandom(seed * 73) * 50),
    description: conditions[Math.floor(seededRandom(seed * 79) * conditions.length)],
    icon: '☀️',
    windSpeed: Math.round((3 + seededRandom(seed * 83) * 25) * 10) / 10,
    windDirection: ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.floor(seededRandom(seed * 89) * 8)],
    pressure: Math.round(1005 + seededRandom(seed * 97) * 25),
    visibility: Math.round(8 + seededRandom(seed * 101) * 12),
    uvIndex: Math.round(1 + seededRandom(seed * 103) * 11),
    sunrise: '06:12',
    sunset: '18:45',
  };
}

// Generate Tehran boxes
export function generateTehranBoxes(): MeshBox[] {
  const boxes: MeshBox[] = [];
  let boxIndex = 0;

  TEHRAN_DISTRICTS.forEach((district) => {
    const boxesInDistrict = Math.ceil(150 / TEHRAN_DISTRICTS.length);
    for (let i = 0; i < boxesInDistrict && boxes.length < 150; i++) {
      const seed = boxIndex * 137 + 42;
      const angle = seededRandom(seed) * Math.PI * 2;
      const dist = seededRandom(seed + 1) * district.radius;
      
      boxes.push({
        id: `THR-${String(boxIndex + 1).padStart(3, '0')}`,
        name: `Box ${district.name.split(' ')[1]}-${String.fromCharCode(65 + (i % 26))}`,
        lat: district.lat + Math.cos(angle) * dist,
        lng: district.lng + Math.sin(angle) * dist,
        district: district.name,
        battery: Math.round(30 + seededRandom(seed + 2) * 70),
        signal: Math.round(50 + seededRandom(seed + 3) * 50),
        speed: Math.round(seededRandom(seed + 4) * 45),
        airQuality: generateAirQuality(seed, district.name),
        weather: generateWeather(seed, district.lat),
        lastUpdate: `${Math.floor(seededRandom(seed + 5) * 59)}s ago`,
        isActive: seededRandom(seed + 6) > 0.1,
      });
      boxIndex++;
    }
  });

  return boxes;
}

// Generate global boxes
export function generateGlobalBoxes(): GlobalCity[] {
  return WORLD_CITIES.map((city, cityIndex) => {
    const cityBoxes: MeshBox[] = [];
    for (let i = 0; i < city.boxes; i++) {
      const seed = cityIndex * 1000 + i * 137 + 42;
      const angle = seededRandom(seed) * Math.PI * 2;
      const dist = seededRandom(seed + 1) * 0.05;
      
      cityBoxes.push({
        id: `${city.name.substring(0, 3).toUpperCase()}-${String(i + 1).padStart(3, '0')}`,
        name: `Box ${String.fromCharCode(65 + (i % 26))}${Math.floor(i / 26) + 1}`,
        lat: city.lat + Math.cos(angle) * dist,
        lng: city.lng + Math.sin(angle) * dist,
        city: city.name,
        country: city.country,
        battery: Math.round(30 + seededRandom(seed + 2) * 70),
        signal: Math.round(50 + seededRandom(seed + 3) * 50),
        speed: Math.round(seededRandom(seed + 4) * 40),
        airQuality: generateAirQuality(seed),
        weather: generateWeather(seed, city.lat),
        lastUpdate: `${Math.floor(seededRandom(seed + 5) * 59)}s ago`,
        isActive: seededRandom(seed + 6) > 0.15,
      });
    }

    const totalAqi = Math.round(cityBoxes.reduce((a, b) => a + b.airQuality.aqi, 0) / cityBoxes.length);

    return {
      name: city.name,
      country: city.country,
      lat: city.lat,
      lng: city.lng,
      boxes: cityBoxes,
      color: city.color,
      totalAqi,
    };
  });
}

// Generate mesh connections between boxes
export function generateMeshConnections(boxes: MeshBox[], maxConnections: number = 200): Array<[string, string]> {
  const connections: Array<[string, string]> = [];
  const boxMap = new Map(boxes.map(b => [b.id, b]));

  // Connect nearby boxes
  for (let i = 0; i < boxes.length && connections.length < maxConnections; i++) {
    const box = boxes[i];
    const nearby = boxes
      .filter(b => b.id !== box.id)
      .map(b => ({
        id: b.id,
        dist: Math.sqrt(Math.pow(box.lat - b.lat, 2) + Math.pow(box.lng - b.lng, 2))
      }))
      .sort((a, b) => a.dist - b.dist)
      .slice(0, 2);

    nearby.forEach(n => {
      if (!connections.some(c => (c[0] === box.id && c[1] === n.id) || (c[0] === n.id && c[1] === box.id))) {
        connections.push([box.id, n.id]);
      }
    });
  }

  return connections;
}

// Generate global connections between cities
export function generateGlobalConnections(cities: GlobalCity[]): Array<{ from: GlobalCity; to: GlobalCity }> {
  const connections: Array<{ from: GlobalCity; to: GlobalCity }> = [];
  
  // Connect nearby cities
  for (let i = 0; i < cities.length; i++) {
    const city = cities[i];
    const nearby = cities
      .filter(c => c.name !== city.name)
      .map(c => ({
        city: c,
        dist: Math.sqrt(Math.pow(city.lat - c.lat, 2) + Math.pow(city.lng - c.lng, 2))
      }))
      .sort((a, b) => a.dist - b.dist)
      .slice(0, 2);

    nearby.forEach(n => {
      if (!connections.some(c => 
        (c.from.name === city.name && c.to.name === n.city.name) || 
        (c.from.name === n.city.name && c.to.name === city.name)
      )) {
        connections.push({ from: city, to: n.city });
      }
    });
  }

  return connections;
}

export { TEHRAN_DISTRICTS, WORLD_CITIES, AQI_LEVELS };
