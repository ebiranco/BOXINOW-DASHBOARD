'use client';

import React, { useEffect, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { Sidebar } from '@/components/dashboard/sidebar';
import { Header } from '@/components/dashboard/header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Phone, PhoneOff, PhoneCall, Mic, MicOff, Volume2, VolumeX,
  Video, VideoOff, Clock, Signal, Users, Radio, MapPin, Battery
} from 'lucide-react';
import { createDeliveryBoxIcon } from '@/lib/map-icons';
import { createMovingBoxes, tickBoxes, type MovingBox } from '@/lib/box-movement';

const TEHRAN_BOUNDS = { north: 35.720, south: 35.640, east: 51.420, west: 51.360 };
const TEHRAN_CENTER: [number, number] = [51.3890, 35.6892];

interface DriverInfo {
  id: string;
  name: string;
  phone: string;
  boxName: string;
  status: 'online' | 'busy' | 'offline';
  rating: number;
  trips: number;
}

const DRIVERS: DriverInfo[] = [
  { id: 'D-001', name: 'Ali Rezaei', phone: '+98 912 123 4567', boxName: 'Box A1', status: 'online', rating: 4.8, trips: 342 },
  { id: 'D-002', name: 'Sara Ahmadi', phone: '+98 913 234 5678', boxName: 'Box B2', status: 'online', rating: 4.9, trips: 521 },
  { id: 'D-003', name: 'Mohammad Hosseini', phone: '+98 912 345 6789', boxName: 'Box C3', status: 'online', rating: 4.7, trips: 289 },
  { id: 'D-004', name: 'Fatima Karimi', phone: '+98 913 456 7890', boxName: 'Box D4', status: 'busy', rating: 4.6, trips: 198 },
  { id: 'D-005', name: 'Hassan Mohammadi', phone: '+98 912 567 8901', boxName: 'Box E5', status: 'online', rating: 4.5, trips: 456 },
  { id: 'D-006', name: 'Zahra Sadeghi', phone: '+98 913 678 9012', boxName: 'Box F6', status: 'offline', rating: 4.8, trips: 312 },
  { id: 'D-007', name: 'Amir Fallahi', phone: '+98 912 789 0123', boxName: 'Box G7', status: 'online', rating: 4.4, trips: 178 },
  { id: 'D-008', name: 'Maryam Hashemi', phone: '+98 913 890 1234', boxName: 'Box H8', status: 'online', rating: 4.9, trips: 623 },
];

const RECENT_CALLS = [
  { id: 'C-001', driver: 'Ali Rezaei', type: 'outgoing' as const, duration: '3:42', time: '2m ago', status: 'completed' as const },
  { id: 'C-002', driver: 'Sara Ahmadi', type: 'incoming' as const, duration: '1:15', time: '15m ago', status: 'completed' as const },
  { id: 'C-003', driver: 'Mohammad Hosseini', type: 'outgoing' as const, duration: '0:00', time: '1h ago', status: 'missed' as const },
  { id: 'C-004', driver: 'Fatima Karimi', type: 'incoming' as const, duration: '5:23', time: '2h ago', status: 'completed' as const },
];

type CallState = 'idle' | 'ringing' | 'connected' | 'ended';

export default function CallsPage() {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const boxMarkersRef = useRef<Map<string, maplibregl.Marker>>(new Map());
  const driverMarkersRef = useRef<Map<string, maplibregl.Marker>>(new Map());
  const [mapLoaded, setMapLoaded] = useState(false);
  const [selectedDriverId, setSelectedDriverId] = useState<string | null>(null);
  const [callState, setCallState] = useState<CallState>('idle');
  const [callDuration, setCallDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeakerOn, setIsSpeakerOn] = useState(true);
  const [isVideoOn, setIsVideoOn] = useState(false);
  const boxesRef = useRef<MovingBox[]>([]);
  const [tick, setTick] = useState(0);
  const [hoveredDriver, setHoveredDriver] = useState<string | null>(null);

  // Each driver has a corresponding box that moves on the map
  useEffect(() => {
    const driverBoxes = createMovingBoxes(
      DRIVERS.length,
      { bounds: TEHRAN_BOUNDS },
      '#00D4FF',
      'DRV',
      'Driver'
    );
    // Assign colors per driver status
    boxesRef.current = driverBoxes.map((box, i) => ({
      ...box,
      id: DRIVERS[i].id,
      name: DRIVERS[i].name.split(' ')[0],
      color: DRIVERS[i].status === 'online' ? '#00FF84' : DRIVERS[i].status === 'busy' ? '#FFB800' : '#FF4D4D',
      isActive: DRIVERS[i].status !== 'offline',
    }));
  }, []);

  // Init map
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
    map.current.on('load', () => setMapLoaded(true));
    return () => { map.current?.remove(); };
  }, []);

  // Animation loop
  useEffect(() => {
    if (!mapLoaded) return;
    const interval = setInterval(() => {
      boxesRef.current = tickBoxes(boxesRef.current);
      setTick(t => t + 1);
    }, 150);
    return () => clearInterval(interval);
  }, [mapLoaded]);

  // Update markers
  useEffect(() => {
    if (!map.current || !mapLoaded) return;
    const boxes = boxesRef.current;

    boxes.forEach((box) => {
      const driver = DRIVERS.find(d => d.id === box.id);
      if (!driver) return;

      const isSelected = selectedDriverId === box.id;
      const isHovered = hoveredDriver === box.id;
      const size = isSelected ? 38 : isHovered ? 34 : 30;
      const html = createDeliveryBoxIcon(box.color, size, undefined);

      const existing = driverMarkersRef.current.get(box.id);
      if (existing) {
        existing.setLngLat([box.lng, box.lat]);
        // Update element size
        const el = existing.getElement();
        if (el.firstChild) {
          (el.firstChild as HTMLElement).innerHTML = html;
        }
      } else {
        const el = document.createElement('div');
        el.innerHTML = html;
        el.style.filter = 'drop-shadow(0 0 8px ' + box.color + '66)';
        el.style.cursor = 'pointer';
        el.style.transition = 'transform 0.2s ease';

        const marker = new maplibregl.Marker({ element: el })
          .setLngLat([box.lng, box.lat])
          .addTo(map.current!);

        el.addEventListener('click', (e) => {
          e.stopPropagation();
          setSelectedDriverId(box.id === selectedDriverId ? null : box.id);
        });

        el.addEventListener('mouseenter', () => setHoveredDriver(box.id));
        el.addEventListener('mouseleave', () => setHoveredDriver(null));

        // Popup on hover
        const popup = new maplibregl.Popup({
          offset: 25,
          closeButton: false,
          closeOnClick: false,
          className: 'driver-popup',
        }).setHTML(
          '<div style="background:#132238;border:1px solid ' + box.color + '44;border-radius:8px;padding:8px 12px;min-width:160px;">' +
            '<div style="display:flex;align-items:center;gap:8px;margin-bottom:4px;">' +
              '<div style="width:8px;height:8px;border-radius:50%;background:' + box.color + ';box-shadow:0 0 6px ' + box.color + ';"></div>' +
              '<span style="color:#fff;font-size:12px;font-weight:600;">' + driver.name + '</span>' +
            '</div>' +
            '<div style="font-size:10px;color:#888;">' + driver.boxName + ' · ' + driver.status + '</div>' +
            '<div style="font-size:10px;color:#888;margin-top:2px;">Click to call</div>' +
          '</div>'
        );

        el.addEventListener('mouseenter', () => {
          popup.setLngLat([box.lng, box.lat]).addTo(map.current!);
        });
        el.addEventListener('mouseleave', () => {
          popup.remove();
        });

        driverMarkersRef.current.set(box.id, marker);
      }
    });
  }, [tick, mapLoaded, selectedDriverId, hoveredDriver]);

  // Fly to selected driver
  useEffect(() => {
    if (!map.current || !selectedDriverId) return;
    const box = boxesRef.current.find(b => b.id === selectedDriverId);
    if (box) {
      map.current.flyTo({ center: [box.lng, box.lat], zoom: 15, duration: 1000 });
    }
  }, [selectedDriverId]);

  const selectedDriver = DRIVERS.find(d => d.id === selectedDriverId);
  const selectedBox = boxesRef.current.find(b => b.id === selectedDriverId);

  const formatDuration = (s: number) => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');

  const startCall = (driverId: string) => {
    setSelectedDriverId(driverId);
    setCallState('ringing');
    setTimeout(() => setCallState('connected'), 2000);
  };

  const endCall = () => {
    setCallState('ended');
    setTimeout(() => { setCallState('idle'); setSelectedDriverId(null); }, 1500);
  };

  useEffect(() => {
    if (callState !== 'connected') return;
    const t = setInterval(() => setCallDuration(d => d + 1), 1000);
    return () => clearInterval(t);
  }, [callState]);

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
                  <Phone className="h-6 w-6 text-boxinow-primary" />
                  <span className="text-gradient">Voice Command</span>
                </h1>
                <p className="text-gray-400 text-sm mt-1">Click any driver on the map or sidebar to call</p>
              </div>
              <Badge className="bg-boxinow-success/20 text-boxinow-success border-boxinow-success/30">
                <div className="h-1.5 w-1.5 rounded-full bg-boxinow-success mr-1.5 animate-pulse" />
                {DRIVERS.filter(d => d.status === 'online').length} ONLINE
              </Badge>
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
              {/* Left Panel */}
              <div className="space-y-4">
                {/* Active Call */}
                {callState !== 'idle' && selectedDriver && (
                  <Card className="glass-card border-boxinow-primary/30 glow-primary">
                    <CardContent className="p-6 text-center">
                      <div className="relative mx-auto w-20 h-20 mb-4">
                        <div className={'absolute inset-0 rounded-full bg-boxinow-primary/20 ' + (callState === 'connected' ? 'animate-ping' : '')} />
                        <div className="relative h-20 w-20 rounded-full bg-boxinow-card border-2 border-boxinow-primary flex items-center justify-center">
                          <Users className="h-8 w-8 text-boxinow-primary" />
                        </div>
                        {callState === 'connected' && <div className="absolute -bottom-1 -right-1 h-5 w-5 rounded-full bg-boxinow-success flex items-center justify-center"><Phone className="h-3 w-3 text-white" /></div>}
                      </div>
                      <h3 className="text-lg font-bold text-white">{selectedDriver.name}</h3>
                      <p className="text-sm text-gray-400">{selectedDriver.boxName}</p>
                      <div className="mt-4">
                        {callState === 'ringing' && <div className="flex items-center justify-center gap-2"><div className="h-2 w-2 rounded-full bg-boxinow-warning animate-bounce" /><span className="text-boxinow-warning text-sm">Connecting...</span></div>}
                        {callState === 'connected' && <div className="flex items-center justify-center gap-2"><div className="h-2 w-2 rounded-full bg-boxinow-success animate-pulse" /><span className="text-boxinow-success text-sm font-mono">{formatDuration(callDuration)}</span></div>}
                        {callState === 'ended' && <span className="text-boxinow-danger text-sm">Call Ended</span>}
                      </div>
                      {callState === 'connected' && (
                        <div className="flex items-center justify-center gap-3 mt-6">
                          <Button size="sm" variant="outline" className={'h-12 w-12 rounded-full p-0 ' + (isMuted ? 'bg-boxinow-danger/20 border-boxinow-danger text-boxinow-danger' : 'border-boxinow-card text-gray-400')} onClick={() => setIsMuted(!isMuted)}>
                            {isMuted ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
                          </Button>
                          <Button size="sm" variant="outline" className={'h-12 w-12 rounded-full p-0 ' + (!isSpeakerOn ? 'bg-boxinow-danger/20 border-boxinow-danger text-boxinow-danger' : 'border-boxinow-card text-gray-400')} onClick={() => setIsSpeakerOn(!isSpeakerOn)}>
                            {isSpeakerOn ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}
                          </Button>
                          <Button size="sm" variant="outline" className={'h-12 w-12 rounded-full p-0 ' + (isVideoOn ? 'bg-boxinow-primary/20 border-boxinow-primary text-boxinow-primary' : 'border-boxinow-card text-gray-400')} onClick={() => setIsVideoOn(!isVideoOn)}>
                            {isVideoOn ? <Video className="h-5 w-5" /> : <VideoOff className="h-5 w-5" />}
                          </Button>
                          <Button size="sm" className="h-12 w-12 rounded-full p-0 bg-boxinow-danger hover:bg-boxinow-danger/80 text-white" onClick={endCall}>
                            <PhoneOff className="h-5 w-5" />
                          </Button>
                        </div>
                      )}
                      {callState === 'ringing' && <Button size="sm" className="mt-4 bg-boxinow-danger hover:bg-boxinow-danger/80 text-white" onClick={endCall}><PhoneOff className="mr-2 h-4 w-4" />Cancel</Button>}
                    </CardContent>
                  </Card>
                )}

                {/* Driver List */}
                <Card className="glass-card border-boxinow-primary/20">
                  <CardHeader className="pb-3"><CardTitle className="text-sm font-medium text-white flex items-center gap-2"><Users className="h-4 w-4 text-boxinow-primary" />Drivers ({DRIVERS.length})</CardTitle></CardHeader>
                  <CardContent className="p-0 max-h-[320px] overflow-y-auto scrollbar-thin">
                    {DRIVERS.map(driver => {
                      const isActive = selectedDriverId === driver.id;
                      const box = boxesRef.current.find(b => b.id === driver.id);
                      return (
                        <div
                          key={driver.id}
                          className={'p-3 border-b border-boxinow-card/50 cursor-pointer transition-all hover:bg-boxinow-card/50 ' + (isActive ? 'bg-boxinow-primary/10 border-l-2 border-l-boxinow-primary' : '')}
                          onClick={() => setSelectedDriverId(driver.id === selectedDriverId ? null : driver.id)}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <div className="relative">
                                <div className="h-10 w-10 rounded-full bg-boxinow-card border border-boxinow-card flex items-center justify-center">
                                  <Users className="h-4 w-4 text-gray-500" />
                                </div>
                                <div className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-boxinow-bg" style={{ background: driver.status === 'online' ? '#00FF84' : driver.status === 'busy' ? '#FFB800' : '#FF4D4D' }} />
                              </div>
                              <div>
                                <p className="text-sm font-medium text-white">{driver.name}</p>
                                <div className="flex items-center gap-2 text-xs text-gray-500">
                                  <span>{driver.boxName}</span>
                                  {box && <span className="text-boxinow-primary">{Math.round(box.speed)} km/h</span>}
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              {driver.status === 'online' && (
                                <Button
                                  size="sm"
                                  className="h-8 w-8 rounded-full p-0 bg-boxinow-success hover:bg-boxinow-success/80 text-white"
                                  onClick={(e) => { e.stopPropagation(); startCall(driver.id); }}
                                  disabled={callState !== 'idle'}
                                >
                                  <Phone className="h-3.5 w-3.5" />
                                </Button>
                              )}
                              {driver.status === 'busy' && <Badge className="bg-boxinow-warning/20 text-boxinow-warning border-boxinow-warning/30 text-[10px]">In Call</Badge>}
                              {driver.status === 'offline' && <Badge className="bg-boxinow-danger/20 text-boxinow-danger border-boxinow-danger/30 text-[10px]">Offline</Badge>}
                            </div>
                          </div>
                          {isActive && box && (
                            <div className="mt-3 pt-3 border-t border-boxinow-card/50 grid grid-cols-3 gap-2 text-xs">
                              <div><span className="text-gray-500">Speed</span><p className="text-white font-medium">{Math.round(box.speed)} km/h</p></div>
                              <div><span className="text-gray-500">Battery</span><p className="text-white font-medium">{box.battery}%</p></div>
                              <div><span className="text-gray-500">Signal</span><p className="text-white font-medium">{Math.round(box.signal)}%</p></div>
                              <div className="col-span-3"><span className="text-gray-500">Phone</span><p className="text-boxinow-primary font-medium">{driver.phone}</p></div>
                              <div><span className="text-gray-500">Rating</span><p className="text-boxinow-warning font-medium">{driver.rating} ★</p></div>
                              <div><span className="text-gray-500">Trips</span><p className="text-white font-medium">{driver.trips}</p></div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </CardContent>
                </Card>

                {/* Recent Calls */}
                <Card className="glass-card border-boxinow-primary/20">
                  <CardHeader className="pb-3"><CardTitle className="text-sm font-medium text-white flex items-center gap-2"><Clock className="h-4 w-4 text-gray-400" />Recent Calls</CardTitle></CardHeader>
                  <CardContent className="p-0">
                    {RECENT_CALLS.map(c => (
                      <div key={c.id} className="p-3 border-b border-boxinow-card/50 hover:bg-boxinow-card/30">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className={'h-8 w-8 rounded-full flex items-center justify-center ' + (c.type === 'outgoing' ? 'bg-boxinow-primary/20' : 'bg-boxinow-secondary/20')}>
                              {c.type === 'outgoing' ? <PhoneCall className="h-4 w-4 text-boxinow-primary" /> : <Phone className="h-4 w-4 text-boxinow-secondary" />}
                            </div>
                            <div><p className="text-sm text-white">{c.driver}</p><p className="text-xs text-gray-500">{c.time}</p></div>
                          </div>
                          <div className="text-right">
                            <p className={'text-sm font-mono ' + (c.status === 'missed' ? 'text-boxinow-danger' : 'text-gray-400')}>{c.duration}</p>
                            <Badge className={'text-[10px] ' + (c.status === 'completed' ? 'bg-boxinow-success/20 text-boxinow-success border-boxinow-success/30' : 'bg-boxinow-danger/20 text-boxinow-danger border-boxinow-danger/30')}>{c.status}</Badge>
                          </div>
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              </div>

              {/* Map */}
              <div className="lg:col-span-2">
                <Card className="glass-card border-boxinow-primary/20 overflow-hidden" style={{ minHeight: '700px' }}>
                  <div className="relative w-full h-full">
                    <div ref={mapContainer} className="w-full h-full" />
                    {!mapLoaded && (
                      <div className="absolute inset-0 flex items-center justify-center bg-boxinow-bg/90">
                        <div className="flex flex-col items-center gap-3">
                          <div className="h-8 w-8 border-2 border-boxinow-primary border-t-transparent rounded-full animate-spin" />
                          <div className="text-sm text-gray-400">Loading Fleet Map...</div>
                        </div>
                      </div>
                    )}
                    <div className="absolute inset-0 pointer-events-none bg-gradient-to-t from-boxinow-bg/20 to-transparent" />
                    <div className="absolute top-4 left-4 flex flex-col gap-2">
                      <div className="bg-boxinow-card/80 backdrop-blur-sm rounded-lg px-3 py-2 border border-boxinow-primary/20">
                        <div className="flex items-center gap-2"><Radio className="h-3.5 w-3.5 text-boxinow-primary" /><span className="text-xs text-white font-medium">Fleet Map</span></div>
                      </div>
                      <div className="bg-boxinow-card/80 backdrop-blur-sm rounded-lg px-3 py-2 border border-boxinow-card">
                        <div className="flex items-center gap-3 text-[10px]">
                          <div className="flex items-center gap-1"><div className="h-2 w-2 rounded-full bg-boxinow-success" /><span className="text-gray-400">Online</span></div>
                          <div className="flex items-center gap-1"><div className="h-2 w-2 rounded-full bg-boxinow-warning" /><span className="text-gray-400">Busy</span></div>
                          <div className="flex items-center gap-1"><div className="h-2 w-2 rounded-full bg-boxinow-danger" /><span className="text-gray-400">Offline</span></div>
                        </div>
                      </div>
                    </div>

                    {/* Selected driver info bar */}
                    {selectedDriver && selectedBox && (
                      <div className="absolute bottom-4 left-4 right-4">
                        <div className="bg-boxinow-card/90 backdrop-blur-sm rounded-lg p-4 border border-boxinow-primary/20">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <div className="h-10 w-10 rounded-full bg-boxinow-primary/20 flex items-center justify-center"><Phone className="h-5 w-5 text-boxinow-primary" /></div>
                              <div>
                                <p className="text-sm font-medium text-white">{selectedDriver.name}</p>
                                <p className="text-xs text-gray-400">{selectedDriver.boxName} · {Math.round(selectedBox.speed)} km/h · {selectedDriver.status}</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <div className="flex items-center gap-3 text-xs text-gray-400 mr-4">
                                <span className="flex items-center gap-1"><Battery className="h-3 w-3" />{selectedBox.battery}%</span>
                                <span className="flex items-center gap-1"><Signal className="h-3 w-3" />{Math.round(selectedBox.signal)}%</span>
                              </div>
                              {selectedDriver.status === 'online' && callState === 'idle' && (
                                <Button size="sm" className="bg-boxinow-success hover:bg-boxinow-success/80 text-white" onClick={() => startCall(selectedDriver.id)}>
                                  <Phone className="mr-2 h-4 w-4" />Call
                                </Button>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </Card>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
