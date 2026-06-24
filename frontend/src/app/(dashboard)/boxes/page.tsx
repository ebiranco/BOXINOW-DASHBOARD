'use client';

import React, { useState } from 'react';
import { Sidebar } from '@/components/dashboard/sidebar';
import { Header } from '@/components/dashboard/header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useBoxes } from '@/hooks/use-boxes';
import { useTelemetry } from '@/hooks/use-telemetry';
import { TemperatureChart } from '@/components/charts/temperature-chart';
import { BatteryChart } from '@/components/charts/battery-chart';
import { SpeedChart } from '@/components/charts/speed-chart';
import { formatCurrency, getStatusBadgeColor } from '@/lib/utils';
import { Box, Battery, Thermometer, MapPin, RefreshCw, Activity } from 'lucide-react';

const mockBoxes = [
  { id: '1', name: 'Box Alpha', device_id: 'DEV-001', status: 'active', battery_level: 85, cold_zone_temp: 4, hot_zone_temp: 65, speed: 25, current_lat: -7.0, current_lng: 110.4 },
  { id: '2', name: 'Box Beta', device_id: 'DEV-002', status: 'idle', battery_level: 45, cold_zone_temp: 3, hot_zone_temp: 62, speed: 0, current_lat: -7.05, current_lng: 110.45 },
  { id: '3', name: 'Box Gamma', device_id: 'DEV-003', status: 'alert', battery_level: 12, cold_zone_temp: 15, hot_zone_temp: 55, speed: 30, current_lat: -6.95, current_lng: 110.35 },
  { id: '4', name: 'Box Delta', device_id: 'DEV-004', status: 'offline', battery_level: 0, cold_zone_temp: 0, hot_zone_temp: 0, speed: 0, current_lat: -7.1, current_lng: 110.5 },
  { id: '5', name: 'Box Echo', device_id: 'DEV-005', status: 'maintenance', battery_level: 100, cold_zone_temp: 0, hot_zone_temp: 0, speed: 0, current_lat: -7.02, current_lng: 110.42 },
];

export default function BoxesPage() {
  const [selectedBox, setSelectedBox] = useState<string | null>(null);
  const { boxes = mockBoxes } = useBoxes();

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
                  <span className="text-gradient">Fleet Management</span>
                </h1>
                <p className="text-gray-400 text-sm mt-1">
                  Monitor and manage your delivery box fleet
                </p>
              </div>
              <Button className="bg-boxinow-primary text-boxinow-bg hover:bg-boxinow-primary/90">
                <RefreshCw className="mr-2 h-4 w-4" />
                Refresh
              </Button>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {boxes.map((box) => (
                <Card
                  key={box.id}
                  className={`cursor-pointer transition-all glass-card ${
                    selectedBox === box.id
                      ? 'ring-2 ring-boxinow-primary glow-primary'
                      : 'hover:ring-1 hover:ring-boxinow-card'
                  }`}
                  onClick={() => setSelectedBox(box.id)}
                >
                  <CardHeader className="flex flex-row items-center justify-between pb-2">
                    <div className="flex items-center gap-2">
                      <Box className="h-4 w-4 text-boxinow-primary" />
                      <CardTitle className="text-base text-white">{box.name}</CardTitle>
                    </div>
                    <Badge className={getStatusBadgeColor(box.status)}>
                      {box.status}
                    </Badge>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="flex items-center gap-2">
                        <Battery className="h-4 w-4 text-gray-400" />
                        <div>
                          <p className="text-xs text-gray-400">Battery</p>
                          <div className="flex items-center gap-2">
                            <Progress value={box.battery_level} className="h-2 w-16 bg-boxinow-card" />
                            <span className="text-sm font-medium text-white">{box.battery_level}%</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Thermometer className="h-4 w-4 text-boxinow-primary" />
                        <div>
                          <p className="text-xs text-gray-400">Cold Zone</p>
                          <p className="text-sm font-medium text-boxinow-primary">{box.cold_zone_temp}°C</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Thermometer className="h-4 w-4 text-boxinow-warning" />
                        <div>
                          <p className="text-xs text-gray-400">Hot Zone</p>
                          <p className="text-sm font-medium text-boxinow-warning">{box.hot_zone_temp}°C</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <MapPin className="h-4 w-4 text-gray-400" />
                        <div>
                          <p className="text-xs text-gray-400">Speed</p>
                          <p className="text-sm font-medium text-boxinow-secondary">{box.speed} km/h</p>
                        </div>
                      </div>
                    </div>
                    <div className="mt-3 pt-3 border-t border-boxinow-card/50">
                      <p className="text-xs text-gray-500">Device: <span className="text-gray-400">{box.device_id}</span></p>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {selectedBox && (
              <div className="space-y-6">
                <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                  <Activity className="h-5 w-5 text-boxinow-primary" />
                  Telemetry - {boxes.find((b) => b.id === selectedBox)?.name}
                </h2>
                <Tabs defaultValue="temperature" className="w-full">
                  <TabsList className="bg-boxinow-card/50 border border-boxinow-card">
                    <TabsTrigger value="temperature" className="data-[state=active]:bg-boxinow-primary data-[state=active]:text-boxinow-bg">Temperature</TabsTrigger>
                    <TabsTrigger value="battery" className="data-[state=active]:bg-boxinow-primary data-[state=active]:text-boxinow-bg">Battery</TabsTrigger>
                    <TabsTrigger value="speed" className="data-[state=active]:bg-boxinow-primary data-[state=active]:text-boxinow-bg">Speed</TabsTrigger>
                  </TabsList>
                  <TabsContent value="temperature">
                    <TemperatureChart />
                  </TabsContent>
                  <TabsContent value="battery">
                    <BatteryChart />
                  </TabsContent>
                  <TabsContent value="speed">
                    <SpeedChart />
                  </TabsContent>
                </Tabs>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
