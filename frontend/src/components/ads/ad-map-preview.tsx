'use client';

import React, { useEffect, useRef } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';

interface AdMapPreviewProps {
  lat: number;
  lng: number;
  radius: number;
  height?: number;
}

export function AdMapPreview({ lat, lng, radius, height = 200 }: AdMapPreviewProps) {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);

  useEffect(() => {
    if (!mapContainer.current) return;

    map.current = new maplibregl.Map({
      container: mapContainer.current,
      style: 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json',
      center: [lng, lat],
      zoom: 13,
      interactive: false,
    });

    map.current.on('load', () => {
      if (!map.current) return;

      map.current.addSource('geofence', {
        type: 'geojson',
        data: {
          type: 'Feature',
          properties: {},
          geometry: {
            type: 'Point',
            coordinates: [lng, lat],
          },
        },
      });

      map.current.addLayer({
        id: 'geofence-circle',
        type: 'circle',
        source: 'geofence',
        paint: {
          'circle-radius': radius / 10,
          'circle-color': '#00D4FF',
          'circle-opacity': 0.15,
          'circle-stroke-color': '#00D4FF',
          'circle-stroke-width': 2,
          'circle-stroke-opacity': 0.6,
        },
      });

      // Add glow effect for the geofence
      map.current.addLayer({
        id: 'geofence-glow',
        type: 'circle',
        source: 'geofence',
        paint: {
          'circle-radius': radius / 8,
          'circle-color': '#00D4FF',
          'circle-opacity': 0.05,
          'circle-stroke-color': '#00D4FF',
          'circle-stroke-width': 1,
          'circle-stroke-opacity': 0.3,
        },
      });

      const el = document.createElement('div');
      el.innerHTML = `
        <div style="
          position: relative;
          width: 24px; height: 24px;
        ">
          <div style="
            position: absolute;
            inset: -4px;
            background: rgba(0, 212, 255, 0.3);
            border-radius: 50%;
            filter: blur(4px);
          "></div>
          <div style="
            position: relative;
            width: 24px; height: 24px;
            background: linear-gradient(135deg, #00D4FF, #00FFA3);
            border: 2px solid #00D4FF;
            border-radius: 50%;
            box-shadow: 0 0 12px rgba(0, 212, 255, 0.5), 0 4px 8px rgba(0, 0, 0, 0.3);
          "></div>
        </div>
      `;

      new maplibregl.Marker({ element: el })
        .setLngLat([lng, lat])
        .addTo(map.current);
    });

    return () => {
      map.current?.remove();
    };
  }, [lat, lng, radius]);

  return (
    <div
      ref={mapContainer}
      className="w-full rounded-lg overflow-hidden border border-boxinow-card"
      style={{ height }}
    />
  );
}
