'use client';

import React, { useEffect, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { useDashboardStore } from '@/store/dashboard-store';
import { useRealtimeStore } from '@/store/realtime-store';
import { generateBoxColor, generateBoxMarkerHtml } from '@/lib/utils';

export function BoxMap() {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const markers = useRef<Map<string, maplibregl.Marker>>(new Map());
  const popups = useRef<Map<string, maplibregl.Popup>>(new Map());
  const { mapView, setSelectedBox, selectedBoxId } = useDashboardStore();
  const { boxes } = useRealtimeStore();
  const [mapLoaded, setMapLoaded] = useState(false);

  useEffect(() => {
    if (!mapContainer.current) return;

    // Use dark matter style for command center aesthetic
    map.current = new maplibregl.Map({
      container: mapContainer.current,
      style: 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json',
      center: [mapView.longitude, mapView.latitude],
      zoom: mapView.zoom,
      attributionControl: false,
    });

    map.current.addControl(new maplibregl.NavigationControl({ showCompass: true }), 'top-right');
    map.current.addControl(new maplibregl.ScaleControl({ maxWidth: 200 }), 'bottom-right');

    // Add custom attribution
    map.current.addControl(
      new maplibregl.AttributionControl({ compact: true }),
      'bottom-left'
    );

    map.current.on('load', () => {
      setMapLoaded(true);
    });

    return () => {
      map.current?.remove();
    };
  }, []);

  useEffect(() => {
    if (!map.current || !mapLoaded) return;
    map.current.flyTo({
      center: [mapView.longitude, mapView.latitude],
      zoom: mapView.zoom,
      duration: 1000,
      essential: true,
    });
  }, [mapView, mapLoaded]);

  useEffect(() => {
    if (!map.current || !mapLoaded) return;

    boxes.forEach((box) => {
      const existingMarker = markers.current.get(box.id);
      const color = generateBoxColor(box.status);
      const html = generateBoxMarkerHtml(box.status, box.name);

      if (existingMarker) {
        existingMarker.setLngLat([box.current_lng, box.current_lat]);
      } else {
        const el = document.createElement('div');
        el.innerHTML = html;
        el.style.cursor = 'pointer';
        el.style.filter = 'drop-shadow(0 0 8px rgba(0, 212, 255, 0.4))';

        const marker = new maplibregl.Marker({ element: el })
          .setLngLat([box.current_lng, box.current_lat])
          .addTo(map.current!);

        el.addEventListener('click', (e) => {
          e.stopPropagation();
          setSelectedBox(box.id);

          const existingPopup = popups.current.get(box.id);
          if (existingPopup) {
            existingPopup.remove();
            popups.current.delete(box.id);
            return;
          }

          // Create styled popup matching DESIGN.md
          const popup = new maplibregl.Popup({
            offset: 25,
            closeButton: true,
            className: 'boxinow-popup',
          })
            .setLngLat([box.current_lng, box.current_lat])
            .setHTML(
              `<div class="bg-[#132238] rounded-lg p-4 min-w-[240px] border border-[rgba(0,212,255,0.2)] shadow-2xl">
                <div class="flex items-center gap-2 mb-3 pb-2 border-b border-[rgba(0,212,255,0.1)]">
                  <div class="h-3 w-3 rounded-full" style="background: ${color}; box-shadow: 0 0 8px ${color}"></div>
                  <h3 class="font-bold text-sm text-white">${box.name}</h3>
                  <span class="ml-auto text-[10px] px-1.5 py-0.5 rounded bg-[rgba(0,212,255,0.1)] text-[#00D4FF]">${box.status}</span>
                </div>
                <div class="space-y-2 text-xs">
                  <div class="flex justify-between items-center">
                    <span class="text-gray-400 flex items-center gap-1.5">
                      <span class="text-[10px]">⚡</span> Battery
                    </span>
                    <div class="flex items-center gap-2">
                      <div class="w-16 h-1.5 bg-[#0D1B2A] rounded-full overflow-hidden">
                        <div class="h-full rounded-full ${box.battery_level > 50 ? 'bg-[#00FF84]' : box.battery_level > 20 ? 'bg-[#FFB800]' : 'bg-[#FF4D4D]'}" style="width: ${box.battery_level}%"></div>
                      </div>
                      <span class="font-medium text-white">${box.battery_level}%</span>
                    </div>
                  </div>
                  <div class="flex justify-between">
                    <span class="text-gray-400 flex items-center gap-1.5">
                      <span class="text-[10px]">❄️</span> Cold Zone
                    </span>
                    <span class="font-medium text-[#00D4FF]">${box.cold_zone_temp}°C</span>
                  </div>
                  <div class="flex justify-between">
                    <span class="text-gray-400 flex items-center gap-1.5">
                      <span class="text-[10px]">🔥</span> Hot Zone
                    </span>
                    <span class="font-medium text-[#FFB800]">${box.hot_zone_temp}°C</span>
                  </div>
                  <div class="flex justify-between">
                    <span class="text-gray-400 flex items-center gap-1.5">
                      <span class="text-[10px]">🚀</span> Speed
                    </span>
                    <span class="font-medium text-[#00FFA3]">${box.speed} km/h</span>
                  </div>
                </div>
              </div>`
            )
            .addTo(map.current!);

          popups.current.set(box.id, popup);
        });

        markers.current.set(box.id, marker);
      }
    });

    // Remove markers for boxes that no longer exist
    const currentBoxIds = new Set(boxes.map((b) => b.id));
    markers.current.forEach((marker, id) => {
      if (!currentBoxIds.has(id)) {
        marker.remove();
        markers.current.delete(id);
      }
    });
  }, [boxes, mapLoaded, setSelectedBox]);

  // Fly to selected box
  useEffect(() => {
    if (!map.current || !selectedBoxId) return;
    const box = boxes.find((b) => b.id === selectedBoxId);
    if (box) {
      map.current.flyTo({
        center: [box.current_lng, box.current_lat],
        zoom: 15,
        duration: 1500,
      });
    }
  }, [selectedBoxId, boxes]);

  return (
    <div className="relative w-full h-full rounded-lg overflow-hidden border border-boxinow-card glass-card">
      <div ref={mapContainer} className="w-full h-full" />
      {!mapLoaded && (
        <div className="absolute inset-0 flex items-center justify-center bg-boxinow-bg/90">
          <div className="flex flex-col items-center gap-3">
            <div className="h-8 w-8 border-2 border-boxinow-primary border-t-transparent rounded-full animate-spin" />
            <div className="text-sm text-gray-400">Initializing Map Systems...</div>
          </div>
        </div>
      )}
      {/* Map overlay gradient for depth */}
      <div className="absolute inset-0 pointer-events-none bg-gradient-to-t from-boxinow-bg/20 to-transparent" />
    </div>
  );
}
