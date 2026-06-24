'use client';

import React from 'react';
import { ZoomIn, ZoomOut, Maximize, Layers } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useDashboardStore } from '@/store/dashboard-store';

export function MapControls() {
  const { setMapView } = useDashboardStore();

  return (
    <div className="absolute top-4 right-4 z-10 flex flex-col gap-2">
      <Button
        variant="secondary"
        size="icon"
        className="h-8 w-8 shadow-md bg-boxinow-card/80 border-boxinow-card text-gray-300 hover:bg-boxinow-card hover:text-boxinow-primary backdrop-blur-sm"
        onClick={() => setMapView({ zoom: 16 })}
      >
        <ZoomIn className="h-4 w-4" />
      </Button>
      <Button
        variant="secondary"
        size="icon"
        className="h-8 w-8 shadow-md bg-boxinow-card/80 border-boxinow-card text-gray-300 hover:bg-boxinow-card hover:text-boxinow-primary backdrop-blur-sm"
        onClick={() => setMapView({ zoom: 8 })}
      >
        <ZoomOut className="h-4 w-4" />
      </Button>
      <Button
        variant="secondary"
        size="icon"
        className="h-8 w-8 shadow-md bg-boxinow-card/80 border-boxinow-card text-gray-300 hover:bg-boxinow-card hover:text-boxinow-primary backdrop-blur-sm"
        onClick={() => setMapView({ longitude: 110.4, latitude: -7.0, zoom: 12 })}
      >
        <Maximize className="h-4 w-4" />
      </Button>
    </div>
  );
}
