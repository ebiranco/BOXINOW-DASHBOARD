'use client';

import React, { useEffect, useRef } from 'react';
import maplibregl from 'maplibre-gl';

interface RouteLayerProps {
  map: maplibregl.Map;
  waypoints: { lat: number; lng: number }[];
  color?: string;
}

export function RouteLayer({ map, waypoints, color = '#00D4FF' }: RouteLayerProps) {
  const sourceId = useRef(`route-${Date.now()}`);

  useEffect(() => {
    if (!map || waypoints.length < 2) return;

    const coordinates = waypoints.map((wp) => [wp.lng, wp.lat]);

    if (map.getSource(sourceId.current)) {
      map.removeLayer(`${sourceId.current}-glow`);
      map.removeLayer(`${sourceId.current}-line`);
      map.removeSource(sourceId.current);
    }

    map.addSource(sourceId.current, {
      type: 'geojson',
      data: {
        type: 'Feature',
        properties: {},
        geometry: {
          type: 'LineString',
          coordinates,
        },
      },
    });

    // Glow effect layer
    map.addLayer({
      id: `${sourceId.current}-glow`,
      type: 'line',
      source: sourceId.current,
      layout: {
        'line-join': 'round',
        'line-cap': 'round',
      },
      paint: {
        'line-color': color,
        'line-width': 10,
        'line-opacity': 0.15,
        'line-blur': 5,
      },
    });

    // Main route line
    map.addLayer({
      id: `${sourceId.current}-line`,
      type: 'line',
      source: sourceId.current,
      layout: {
        'line-join': 'round',
        'line-cap': 'round',
      },
      paint: {
        'line-color': color,
        'line-width': 4,
        'line-opacity': 0.9,
      },
    });

    waypoints.forEach((wp, index) => {
      const el = document.createElement('div');
      el.className = 'flex items-center justify-center';
      const isStart = index === 0;
      const isEnd = index === waypoints.length - 1;
      const markerColor = isStart ? '#00FF84' : isEnd ? '#FF4D4D' : color;

      el.innerHTML = `
        <div style="
          position: relative;
          width: 24px; height: 24px;
        ">
          <div style="
            position: absolute;
            inset: -3px;
            background: ${markerColor}40;
            border-radius: 50%;
            filter: blur(4px);
          "></div>
          <div style="
            position: relative;
            width: 24px; height: 24px;
            background: ${markerColor};
            border: 2px solid #07111F;
            border-radius: 50%;
            display: flex; align-items: center; justify-content: center;
            font-size: 10px; font-weight: bold; color: #07111F;
            box-shadow: 0 0 10px ${markerColor}60, 0 4px 8px rgba(0,0,0,0.3);
          ">${index + 1}</div>
        </div>
      `;

      new maplibregl.Marker({ element: el })
        .setLngLat([wp.lng, wp.lat])
        .addTo(map);
    });

    return () => {
      if (map.getSource(sourceId.current)) {
        map.removeLayer(`${sourceId.current}-glow`);
        map.removeLayer(`${sourceId.current}-line`);
        map.removeSource(sourceId.current);
      }
    };
  }, [map, waypoints, color]);

  return null;
}
