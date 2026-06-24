'use client';

import React, { useEffect, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { Sidebar } from '@/components/dashboard/sidebar';
import { Header } from '@/components/dashboard/header';
import { MetricsCards } from '@/components/dashboard/metrics-cards';
import { RecentOrders } from '@/components/dashboard/recent-orders';
import { AlertsPanel } from '@/components/dashboard/alerts-panel';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { createDeliveryBoxIcon } from '@/lib/map-icons';
import { createMovingBoxes, tickBoxes, generateConnections, connectionsToGeoJSON, type MovingBox } from '@/lib/box-movement';

const TEHRAN_BOUNDS = { north: 35.720, south: 35.640, east: 51.420, west: 51.360 };
const TEHRAN_CENTER: [number, number] = [51.3890, 35.6892];

export default function DashboardPage() {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<Map<string, maplibregl.Marker>>(new Map());
  const [mapLoaded, setMapLoaded] = useState(false);
  const boxesRef = useRef<MovingBox[]>([]);
  const [tick, setTick] = useState(0);
  const [activeCount, setActiveCount] = useState(0);

  useEffect(() => {
    boxesRef.current = createMovingBoxes(
      40,
      { bounds: TEHRAN_BOUNDS },
      '#00D4FF',
      'THR',
      'Box'
    );
    setActiveCount(boxesRef.current.filter(b => b.isActive).length);
  }, []);

  useEffect(() => {
    if (!mapContainer.current) return;
    map.current = new maplibregl.Map({
      container: mapContainer.current,
      style: 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json',
      center: TEHRAN_CENTER,
      zoom: 13,
      pitch: 50,
      attributionControl: false,
    });
    map.current.addControl(new maplibregl.NavigationControl({ showCompass: true }), 'top-right');
    map.current.addControl(new maplibregl.ScaleControl({ maxWidth: 200 }), 'bottom-right');
    map.current.on('load', () => {
      setMapLoaded(true);
      map.current!.addSource('mesh-lines', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.current!.addLayer({ id: 'mesh-lines-layer', type: 'line', source: 'mesh-lines', paint: { 'line-color': '#00D4FF', 'line-width': 1, 'line-opacity': 0.35 } });
      map.current!.addLayer({ id: 'mesh-lines-glow', type: 'line', source: 'mesh-lines', paint: { 'line-color': '#00D4FF', 'line-width': 4, 'line-opacity': 0.1, 'line-blur': 3 } });
    });
    return () => { map.current?.remove(); };
  }, []);

  useEffect(() => {
    if (!mapLoaded) return;
    const interval = setInterval(() => {
      boxesRef.current = tickBoxes(boxesRef.current);
      setTick(t => t + 1);
    }, 100);
    return () => clearInterval(interval);
  }, [mapLoaded]);

  useEffect(() => {
    if (!map.current || !mapLoaded) return;
    const boxes = boxesRef.current;

    boxes.forEach(box => {
      const existing = markersRef.current.get(box.id);
      const html = createDeliveryBoxIcon(box.color, 26, box.name);
      if (existing) {
        existing.setLngLat([box.lng, box.lat]);
      } else {
        const el = document.createElement('div');
        el.innerHTML = html;
        el.style.filter = 'drop-shadow(0 0 6px ' + box.color + '44)';
        const marker = new maplibregl.Marker({ element: el }).setLngLat([box.lng, box.lat]).addTo(map.current!);
        markersRef.current.set(box.id, marker);
      }
    });

    const boxIds = new Set(boxes.map(b => b.id));
    markersRef.current.forEach((marker, id) => {
      if (!boxIds.has(id)) { marker.remove(); markersRef.current.delete(id); }
    });

    const conns = generateConnections(boxes, 2, 80);
    const source = map.current.getSource('mesh-lines') as maplibregl.GeoJSONSource;
    if (source) source.setData(connectionsToGeoJSON(boxes, conns));
  }, [tick, mapLoaded]);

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
                  <span className="text-gradient">Command Center</span>
                  <span className="text-xs font-normal text-gray-500 bg-boxinow-card px-2 py-0.5 rounded border border-boxinow-card">MVP v1.0</span>
                </h1>
                <p className="text-gray-400 text-sm mt-1">Real-time fleet monitoring and delivery orchestration</p>
              </div>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2 text-xs text-gray-500">
                  <div className="h-2 w-2 rounded-full bg-boxinow-success animate-pulse" />
                  <span>LIVE</span>
                  <span className="text-boxinow-primary">●</span>
                  <span>{activeCount} boxes moving</span>
                </div>
                <div className="text-xs text-gray-500 bg-boxinow-card px-2 py-1 rounded border border-boxinow-card">{new Date().toLocaleTimeString()}</div>
              </div>
            </div>

            <MetricsCards />

            <div className="grid gap-6 lg:grid-cols-3">
              <div className="lg:col-span-2">
                <Card className="glass-card border-boxinow-primary/20 overflow-hidden" style={{ height: '500px' }}>
                  <div className="relative w-full h-full">
                    <div ref={mapContainer} className="w-full h-full" />
                    {!mapLoaded && (
                      <div className="absolute inset-0 flex items-center justify-center bg-boxinow-bg/90">
                        <div className="flex flex-col items-center gap-3">
                          <div className="h-8 w-8 border-2 border-boxinow-primary border-t-transparent rounded-full animate-spin" />
                          <div className="text-sm text-gray-400">Initializing Fleet Map...</div>
                        </div>
                      </div>
                    )}
                    <div className="absolute inset-0 pointer-events-none bg-gradient-to-t from-boxinow-bg/20 to-transparent" />
                    <div className="absolute top-4 left-4 flex items-center gap-2 bg-boxinow-card/80 backdrop-blur-sm rounded-lg px-3 py-2 border border-boxinow-primary/20">
                      <div className="h-2 w-2 rounded-full bg-boxinow-success animate-pulse" />
                      <span className="text-xs text-white font-medium">LIVE FLEET</span>
                    </div>
                    <div className="absolute bottom-4 left-4 bg-boxinow-card/80 backdrop-blur-sm rounded-lg px-3 py-2 border border-boxinow-card">
                      <div className="flex items-center gap-4 text-[10px]">
                        <div className="flex items-center gap-1"><div className="h-2 w-2 rounded-full bg-boxinow-success" /><span className="text-gray-400">Active</span></div>
                        <div className="flex items-center gap-1"><div className="h-2 w-2 rounded-full bg-boxinow-warning" /><span className="text-gray-400">Idle</span></div>
                        <div className="flex items-center gap-1"><div className="h-2 w-2 rounded-full bg-boxinow-danger" /><span className="text-gray-400">Alert</span></div>
                      </div>
                    </div>
                  </div>
                </Card>
              </div>
              <div>
                <AlertsPanel />
              </div>
            </div>

            <RecentOrders />
          </div>
        </main>
      </div>
    </div>
  );
}
