'use client';

import React, { useEffect, useRef, useState, useMemo, useCallback } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { Sidebar } from '@/components/dashboard/sidebar';
import { Header } from '@/components/dashboard/header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Radio, Globe, MapPin, Wind, Thermometer, Activity, RefreshCw,
  Signal, Wifi, Battery, Leaf, Eye, Droplets, Sun
} from 'lucide-react';
import { createDeliveryBoxIcon, createCityHubIcon } from '@/lib/map-icons';
import {
  createMovingBoxes, createGlobalMovingBoxes, tickBoxes,
  generateConnections, connectionsToGeoJSON,
  type MovingBox
} from '@/lib/box-movement';
import { AQI_LEVELS } from '@/lib/mesh-data';

type ViewMode = 'globe' | 'city';

const TEHRAN_BOUNDS = { north: 35.720, south: 35.640, east: 51.420, west: 51.360 };
const TEHRAN_CENTER: [number, number] = [51.3890, 35.6892];

const GLOBAL_CITIES = [
  { name: 'Tehran', country: 'Iran', lat: 35.6892, lng: 51.3890, count: 30, color: '#00D4FF' },
  { name: 'Isfahan', country: 'Iran', lat: 32.6546, lng: 51.6680, count: 12, color: '#00D4FF' },
  { name: 'Dubai', country: 'UAE', lat: 25.2048, lng: 55.2708, count: 15, color: '#00FFA3' },
  { name: 'Istanbul', country: 'Turkey', lat: 41.0082, lng: 28.9784, count: 18, color: '#00FFA3' },
  { name: 'Riyadh', country: 'Saudi Arabia', lat: 24.7136, lng: 46.6753, count: 12, color: '#00FFA3' },
  { name: 'London', country: 'UK', lat: 51.5074, lng: -0.1278, count: 20, color: '#FFB800' },
  { name: 'Paris', country: 'France', lat: 48.8566, lng: 2.3522, count: 16, color: '#FFB800' },
  { name: 'Berlin', country: 'Germany', lat: 52.5200, lng: 13.4050, count: 14, color: '#FFB800' },
  { name: 'Moscow', country: 'Russia', lat: 55.7558, lng: 37.6173, count: 12, color: '#FFB800' },
  { name: 'New York', country: 'USA', lat: 40.7128, lng: -74.0060, count: 22, color: '#FF4D4D' },
  { name: 'Los Angeles', country: 'USA', lat: 34.0522, lng: -118.2437, count: 18, color: '#FF4D4D' },
  { name: 'Tokyo', country: 'Japan', lat: 35.6762, lng: 139.6503, count: 20, color: '#00FF84' },
  { name: 'Seoul', country: 'South Korea', lat: 37.5665, lng: 126.9780, count: 14, color: '#00FF84' },
  { name: 'Beijing', country: 'China', lat: 39.9042, lng: 116.4074, count: 25, color: '#00FF84' },
  { name: 'Mumbai', country: 'India', lat: 19.0760, lng: 72.8777, count: 15, color: '#00FF84' },
  { name: 'Singapore', country: 'Singapore', lat: 1.3521, lng: 103.8198, count: 16, color: '#00FFA3' },
  { name: 'Sydney', country: 'Australia', lat: -33.8688, lng: 151.2093, count: 14, color: '#00FFA3' },
];

export default function MeshPage() {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<Map<string, maplibregl.Marker>>(new Map());
  const cityMarkersRef = useRef<Map<string, maplibregl.Marker>>(new Map());
  const [mapLoaded, setMapLoaded] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>('globe');
  const [selectedBox, setSelectedBox] = useState<MovingBox | null>(null);
  const [selectedCity, setSelectedCity] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  const [tehranBoxCount, setTehranBoxCount] = useState(150);
  const [globalBoxCount, setGlobalBoxCount] = useState(0);

  const tehranBoxesRef = useRef<MovingBox[]>([]);
  const globalBoxesRef = useRef<MovingBox[]>([]);

  useEffect(() => {
    tehranBoxesRef.current = createMovingBoxes(
      150,
      { bounds: TEHRAN_BOUNDS },
      '#00D4FF',
      'THR',
      'Box'
    );
    const gBoxes = createGlobalMovingBoxes(
      GLOBAL_CITIES.map(c => ({ name: c.name, country: c.country, lat: c.lat, lng: c.lng, count: c.count, color: c.color }))
    );
    globalBoxesRef.current = gBoxes;
    setGlobalBoxCount(gBoxes.length);
  }, []);

  useEffect(() => {
    if (!mapContainer.current) return;

    map.current = new maplibregl.Map({
      container: mapContainer.current,
      style: 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json',
      center: [30, 30],
      zoom: 2,
      pitch: 40,
      attributionControl: false,
    });

    map.current.addControl(new maplibregl.NavigationControl({ showCompass: true }), 'top-right');

    map.current.on('load', () => {
      setMapLoaded(true);

      map.current!.addSource('global-lines', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      });
      map.current!.addLayer({
        id: 'global-lines-layer',
        type: 'line',
        source: 'global-lines',
        paint: { 'line-color': '#00D4FF', 'line-width': 1.5, 'line-opacity': 0.35, 'line-blur': 1 },
      });

      map.current!.addSource('city-hubs', {
        type: 'geojson',
        data: {
          type: 'FeatureCollection',
          features: GLOBAL_CITIES.map(c => ({
            type: 'Feature',
            properties: { name: c.name, country: c.country, color: c.color, count: c.count, aqi: Math.round(40 + Math.random() * 120) },
            geometry: { type: 'Point', coordinates: [c.lng, c.lat] },
          })),
        },
      });
      map.current!.addLayer({
        id: 'city-hubs-glow',
        type: 'circle',
        source: 'city-hubs',
        paint: {
          'circle-radius': 30,
          'circle-color': ['get', 'color'],
          'circle-opacity': 0.12,
          'circle-blur': 4,
        },
      });
      map.current!.addLayer({
        id: 'city-hubs-dot',
        type: 'circle',
        source: 'city-hubs',
        paint: {
          'circle-radius': 8,
          'circle-color': ['get', 'color'],
          'circle-opacity': 0.8,
          'circle-stroke-color': '#ffffff',
          'circle-stroke-width': 1.5,
        },
      });

      map.current!.on('click', 'city-hubs-dot', (e) => {
        if (e.features && e.features.length > 0) {
          const props = e.features[0].properties;
          if (props && props.name) {
            setSelectedCity(props.name);
            setViewMode('city');
          }
        }
      });
    });

    return () => { map.current?.remove(); };
  }, []);

  useEffect(() => {
    if (!map.current || !mapLoaded) return;
    if (viewMode === 'globe') {
      map.current.flyTo({ center: [30, 30], zoom: 2, pitch: 40, duration: 2000 });
    } else if (viewMode === 'city') {
      if (selectedCity === 'Tehran') {
        map.current.flyTo({ center: TEHRAN_CENTER, zoom: 14, pitch: 60, duration: 2000 });
      } else {
        const city = GLOBAL_CITIES.find(c => c.name === selectedCity);
        if (city) map.current.flyTo({ center: [city.lng, city.lat], zoom: 14, pitch: 60, duration: 2000 });
      }
    }
  }, [viewMode, selectedCity, mapLoaded]);

  useEffect(() => {
    if (!mapLoaded) return;
    const interval = setInterval(() => {
      tehranBoxesRef.current = tickBoxes(tehranBoxesRef.current);
      globalBoxesRef.current = tickBoxes(globalBoxesRef.current);
      setTick(t => t + 1);
    }, 100);
    return () => clearInterval(interval);
  }, [mapLoaded]);

  useEffect(() => {
    if (!map.current || !mapLoaded) return;

    const viewBoxes = viewMode === 'city'
      ? (selectedCity === 'Tehran' ? tehranBoxesRef.current : globalBoxesRef.current.filter(b => b.city === selectedCity))
      : globalBoxesRef.current;

    const visibleBoxes = viewBoxes.filter(b => {
      if (!map.current) return false;
      const bounds = map.current.getBounds();
      return b.lat >= bounds.getSouth() - 0.05 && b.lat <= bounds.getNorth() + 0.05 &&
             b.lng >= bounds.getWest() - 0.05 && b.lng <= bounds.getEast() + 0.05;
    });

    visibleBoxes.forEach(box => {
      const existing = markersRef.current.get(box.id);
      const html = createDeliveryBoxIcon(box.color, viewMode === 'city' ? 28 : 20, viewMode === 'city' ? box.name : undefined);

      if (existing) {
        existing.setLngLat([box.lng, box.lat]);
      } else {
        const el = document.createElement('div');
        el.innerHTML = html;
        el.style.filter = 'drop-shadow(0 0 6px ' + box.color + '44)';
        const marker = new maplibregl.Marker({ element: el, offset: [0, 0] })
          .setLngLat([box.lng, box.lat])
          .addTo(map.current!);
        el.addEventListener('click', () => setSelectedBox(box));
        markersRef.current.set(box.id, marker);
      }
    });

    const visibleIds = new Set(visibleBoxes.map(b => b.id));
    markersRef.current.forEach((marker, id) => {
      if (!visibleIds.has(id)) {
        marker.remove();
        markersRef.current.delete(id);
      }
    });

    const conns = viewMode === 'city'
      ? generateConnections(viewBoxes, viewMode === 'city' ? 2 : 1, viewMode === 'city' ? 500 : 100)
      : generateConnections(viewBoxes, 1, 80);

    const source = map.current.getSource('global-lines') as maplibregl.GeoJSONSource;
    if (source) source.setData(connectionsToGeoJSON(viewBoxes, conns));
  }, [tick, mapLoaded, viewMode, selectedCity]);

  const tehranBoxes = tehranBoxesRef.current;
  const globalBoxes = globalBoxesRef.current;
  const totalBoxes = tehranBoxes.length + globalBoxes.length;
  const activeBoxes = tehranBoxes.filter(b => b.isActive).length + globalBoxes.filter(b => b.isActive).length;
  const avgAqi = tehranBoxes.length > 0 ? Math.round(tehranBoxes.reduce((a, b) => a + (b.aqi || 0), 0) / tehranBoxes.length) : 0;
  const avgSignal = tehranBoxes.length > 0 ? Math.round(tehranBoxes.reduce((a, b) => a + b.signal, 0) / tehranBoxes.length) : 0;

  const cityStats = useMemo(() => {
    return GLOBAL_CITIES.map(c => {
      const cityBoxes = globalBoxes.filter(b => b.city === c.name);
      const avg = cityBoxes.length > 0 ? Math.round(cityBoxes.reduce((a, b) => a + (b.aqi || 0), 0) / cityBoxes.length) : 0;
      return { ...c, totalAqi: avg, liveCount: cityBoxes.length };
    });
  }, [globalBoxes]);

  return (
    <div className="flex h-screen overflow-hidden bg-boxinow-bg">
      <Sidebar />
      <div className="flex flex-1 flex-col overflow-hidden">
        <Header />
        <main className="flex-1 overflow-y-auto p-6 scrollbar-thin">
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-white flex items-center gap-2">
                  <Radio className="h-6 w-6 text-boxinow-primary" />
                  <span className="text-gradient">Global Mesh Network</span>
                </h1>
                <p className="text-gray-400 text-sm mt-1">Real-time IoT mesh with air quality monitoring worldwide</p>
              </div>
              <div className="flex items-center gap-3">
                <Badge className="bg-boxinow-success/20 text-boxinow-success border-boxinow-success/30">
                  <div className="h-1.5 w-1.5 rounded-full bg-boxinow-success mr-1.5 animate-pulse" />
                  {totalBoxes} BOXES
                </Badge>
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
              <Card className="glass-card border-boxinow-primary/20"><CardContent className="p-4">
                <div className="flex items-center gap-2"><Globe className="h-4 w-4 text-boxinow-primary" /><span className="text-xs text-gray-400">Global</span></div>
                <p className="text-2xl font-bold text-white mt-1">{totalBoxes}</p>
              </CardContent></Card>
              <Card className="glass-card border-boxinow-success/20"><CardContent className="p-4">
                <div className="flex items-center gap-2"><Wifi className="h-4 w-4 text-boxinow-success" /><span className="text-xs text-gray-400">Active</span></div>
                <p className="text-2xl font-bold text-boxinow-success mt-1">{activeBoxes}</p>
              </CardContent></Card>
              <Card className="glass-card border-boxinow-primary/20"><CardContent className="p-4">
                <div className="flex items-center gap-2"><MapPin className="h-4 w-4 text-boxinow-primary" /><span className="text-xs text-gray-400">Cities</span></div>
                <p className="text-2xl font-bold text-white mt-1">{GLOBAL_CITIES.length}</p>
              </CardContent></Card>
              <Card className="glass-card border-boxinow-secondary/20"><CardContent className="p-4">
                <div className="flex items-center gap-2"><Activity className="h-4 w-4 text-boxinow-secondary" /><span className="text-xs text-gray-400">Links</span></div>
                <p className="text-2xl font-bold text-boxinow-secondary mt-1">~{Math.round(totalBoxes * 1.5)}</p>
              </CardContent></Card>
              <Card className="glass-card border-boxinow-warning/20"><CardContent className="p-4">
                <div className="flex items-center gap-2"><Leaf className="h-4 w-4 text-boxinow-warning" /><span className="text-xs text-gray-400">Tehran AQI</span></div>
                <p className="text-2xl font-bold text-boxinow-warning mt-1">{avgAqi}</p>
              </CardContent></Card>
              <Card className="glass-card border-boxinow-primary/20"><CardContent className="p-4">
                <div className="flex items-center gap-2"><Signal className="h-4 w-4 text-boxinow-primary" /><span className="text-xs text-gray-400">Avg Signal</span></div>
                <p className="text-2xl font-bold text-white mt-1">{avgSignal}%</p>
              </CardContent></Card>
            </div>

            <div className="flex items-center gap-2">
              <Button variant={viewMode === 'globe' ? 'default' : 'outline'} className={viewMode === 'globe' ? 'bg-boxinow-primary text-boxinow-bg' : 'border-boxinow-card text-gray-400'} onClick={() => setViewMode('globe')}>
                <Globe className="mr-2 h-4 w-4" />Globe
              </Button>
              <Button variant={viewMode === 'city' ? 'default' : 'outline'} className={viewMode === 'city' ? 'bg-boxinow-primary text-boxinow-bg' : 'border-boxinow-card text-gray-400'} onClick={() => { setViewMode('city'); setSelectedCity('Tehran'); }}>
                <MapPin className="mr-2 h-4 w-4" />Tehran (150)
              </Button>
              {GLOBAL_CITIES.filter(c => c.name !== 'Tehran').slice(0, 5).map(c => (
                <Button key={c.name} variant="outline" size="sm" className="border-boxinow-card text-gray-400 hover:text-white text-xs" onClick={() => { setViewMode('city'); setSelectedCity(c.name); }}>
                  {c.name}
                </Button>
              ))}
            </div>

            <div className="grid gap-6 lg:grid-cols-4">
              <div className="lg:col-span-3">
                <Card className="glass-card border-boxinow-primary/20 overflow-hidden" style={{ height: '600px' }}>
                  <div className="relative w-full h-full">
                    <div ref={mapContainer} className="w-full h-full" />
                    {!mapLoaded && (
                      <div className="absolute inset-0 flex items-center justify-center bg-boxinow-bg/90">
                        <div className="flex flex-col items-center gap-3">
                          <div className="h-8 w-8 border-2 border-boxinow-primary border-t-transparent rounded-full animate-spin" />
                          <div className="text-sm text-gray-400">Initializing Global Mesh...</div>
                        </div>
                      </div>
                    )}
                    <div className="absolute inset-0 pointer-events-none bg-gradient-to-t from-boxinow-bg/20 to-transparent" />
                    <div className="absolute top-4 left-4 flex items-center gap-2 bg-boxinow-card/80 backdrop-blur-sm rounded-lg px-3 py-2 border border-boxinow-primary/20">
                      <div className="h-2 w-2 rounded-full bg-boxinow-success animate-pulse" />
                      <span className="text-xs text-white font-medium">LIVE</span>
                      <span className="text-xs text-gray-400">{viewMode === 'globe' ? 'Globe' : selectedCity || 'Tehran'}</span>
                    </div>
                    <div className="absolute bottom-4 left-4 bg-boxinow-card/80 backdrop-blur-sm rounded-lg p-3 border border-boxinow-card">
                      <div className="text-[10px] text-gray-400 mb-2">AQI</div>
                      <div className="flex gap-1">
                        {AQI_LEVELS.map(l => (
                          <div key={l.label} className="flex flex-col items-center">
                            <div className="h-3 w-6 rounded-sm" style={{ background: l.color }} />
                            <span className="text-[8px] text-gray-500 mt-0.5">{l.min}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </Card>
              </div>

              <div className="space-y-4">
                <Card className="glass-card border-boxinow-primary/20">
                  <CardHeader className="pb-3"><CardTitle className="text-sm font-medium text-white flex items-center gap-2">
                    <Leaf className="h-4 w-4 text-boxinow-success" />Tehran Air Quality
                  </CardTitle></CardHeader>
                  <CardContent className="space-y-4">
                    <div className="text-center p-4 rounded-lg bg-boxinow-card/50 border border-boxinow-card">
                      <div className="text-4xl font-bold text-boxinow-warning">{avgAqi}</div>
                      <div className="text-xs text-gray-400 mt-1">Average AQI</div>
                      <Badge className="mt-2 bg-boxinow-warning/20 text-boxinow-warning border-boxinow-warning/30">Moderate</Badge>
                    </div>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between"><span className="text-gray-400">PM2.5</span><span className="text-white">{Math.round(tehranBoxes.reduce((a, b) => a + ((b.aqi || 0) * 0.4), 0) / Math.max(1, tehranBoxes.length))} µg/m³</span></div>
                      <div className="flex justify-between"><span className="text-gray-400">PM10</span><span className="text-white">{Math.round(tehranBoxes.reduce((a, b) => a + ((b.aqi || 0) * 0.6), 0) / Math.max(1, tehranBoxes.length))} µg/m³</span></div>
                      <div className="flex justify-between"><span className="text-gray-400">O₃</span><span className="text-white">{Math.round(tehranBoxes.reduce((a, b) => a + ((b.aqi || 0) * 0.25), 0) / Math.max(1, tehranBoxes.length))} ppb</span></div>
                      <div className="flex justify-between"><span className="text-gray-400">NO₂</span><span className="text-white">{Math.round(tehranBoxes.reduce((a, b) => a + ((b.aqi || 0) * 0.2), 0) / Math.max(1, tehranBoxes.length))} ppb</span></div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="glass-card border-boxinow-primary/20">
                  <CardHeader className="pb-3"><CardTitle className="text-sm font-medium text-white flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-boxinow-primary" />Cities ({GLOBAL_CITIES.length})
                  </CardTitle></CardHeader>
                  <CardContent className="p-0 max-h-[320px] overflow-y-auto scrollbar-thin">
                    <div className="p-3 border-b border-boxinow-card/50 cursor-pointer hover:bg-boxinow-card/50" onClick={() => { setViewMode('city'); setSelectedCity('Tehran'); }}>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="h-3 w-3 rounded-full bg-boxinow-primary" style={{ boxShadow: '0 0 8px #00D4FF66' }} />
                          <div><p className="text-sm font-medium text-white">Tehran</p><p className="text-xs text-gray-500">Iran · 150 boxes</p></div>
                        </div>
                        <Badge className="bg-boxinow-primary/20 text-boxinow-primary border-boxinow-primary/30 text-[10px]">{avgAqi} AQI</Badge>
                      </div>
                    </div>
                    {cityStats.filter(c => c.name !== 'Tehran').map(city => (
                      <div key={city.name} className="p-3 border-b border-boxinow-card/50 cursor-pointer hover:bg-boxinow-card/50" onClick={() => { setViewMode('city'); setSelectedCity(city.name); }}>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <div className="h-3 w-3 rounded-full" style={{ background: city.color, boxShadow: '0 0 8px ' + city.color + '66' }} />
                            <div><p className="text-sm font-medium text-white">{city.name}</p><p className="text-xs text-gray-500">{city.country} · {city.count} boxes</p></div>
                          </div>
                          <Badge className="text-[10px]" style={{ background: city.color + '20', color: city.color, borderColor: city.color + '30' }}>{city.totalAqi} AQI</Badge>
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              </div>
            </div>

            {selectedBox && (
              <Card className="glass-card border-boxinow-primary/30 glow-primary">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="h-12 w-12 rounded-lg bg-boxinow-primary/20 flex items-center justify-center">
                        <Radio className="h-6 w-6 text-boxinow-primary" />
                      </div>
                      <div>
                        <h3 className="text-lg font-bold text-white">{selectedBox.name}</h3>
                        <p className="text-sm text-gray-400">{selectedBox.id} · {selectedBox.city || selectedBox.district || 'Tehran'}</p>
                      </div>
                    </div>
                    <Button variant="ghost" size="sm" onClick={() => setSelectedBox(null)}>✕</Button>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                    <div className="p-3 rounded-lg bg-boxinow-card/50"><div className="flex items-center gap-2 text-xs text-gray-400"><Battery className="h-3 w-3" />Battery</div><p className="text-lg font-bold text-white mt-1">{selectedBox.battery}%</p></div>
                    <div className="p-3 rounded-lg bg-boxinow-card/50"><div className="flex items-center gap-2 text-xs text-gray-400"><Signal className="h-3 w-3" />Signal</div><p className="text-lg font-bold text-white mt-1">{selectedBox.signal}%</p></div>
                    <div className="p-3 rounded-lg bg-boxinow-card/50"><div className="flex items-center gap-2 text-xs text-gray-400"><Wind className="h-3 w-3" />Speed</div><p className="text-lg font-bold text-white mt-1">{Math.round(selectedBox.speed * 50000)} km/h</p></div>
                    <div className="p-3 rounded-lg bg-boxinow-card/50"><div className="flex items-center gap-2 text-xs text-gray-400"><Thermometer className="h-3 w-3" />Temp</div><p className="text-lg font-bold text-white mt-1">{selectedBox.temp}°C</p></div>
                  </div>
                  <div className="p-4 rounded-lg bg-boxinow-card/50 border border-boxinow-card">
                    <div className="flex items-center gap-2 mb-3">
                      <Leaf className="h-4 w-4 text-boxinow-success" />
                      <span className="text-sm font-medium text-white">Air Quality</span>
                      <Badge className="ml-auto bg-boxinow-warning/20 text-boxinow-warning border-boxinow-warning/30">AQI: {selectedBox.aqi}</Badge>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                      <div><span className="text-gray-400">PM2.5</span><p className="text-white font-medium">{Math.round((selectedBox.aqi || 0) * 0.4)} µg/m³</p></div>
                      <div><span className="text-gray-400">PM10</span><p className="text-white font-medium">{Math.round((selectedBox.aqi || 0) * 0.6)} µg/m³</p></div>
                      <div><span className="text-gray-400">O₃</span><p className="text-white font-medium">{Math.round((selectedBox.aqi || 0) * 0.25)} ppb</p></div>
                      <div><span className="text-gray-400">NO₂</span><p className="text-white font-medium">{Math.round((selectedBox.aqi || 0) * 0.2)} ppb</p></div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
