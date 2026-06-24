'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Radio, Wifi, WifiOff, Activity } from 'lucide-react';

interface LoraNode {
  id: string;
  name: string;
  lat: number;
  lng: number;
  rssi: number;
  snr: number;
  status: 'online' | 'offline' | 'weak';
}

interface LoraLink {
  source: string;
  target: string;
  rssi: number;
  snr: number;
  quality: 'excellent' | 'good' | 'fair' | 'poor';
}

const mockNodes: LoraNode[] = [
  { id: 'box-1', name: 'Box Alpha', lat: -7.0, lng: 110.4, rssi: -65, snr: 12.5, status: 'online' },
  { id: 'box-2', name: 'Box Beta', lat: -7.05, lng: 110.45, rssi: -78, snr: 8.2, status: 'online' },
  { id: 'box-3', name: 'Box Gamma', lat: -6.95, lng: 110.35, rssi: -92, snr: 3.1, status: 'weak' },
  { id: 'box-4', name: 'Box Delta', lat: -7.1, lng: 110.5, rssi: -105, snr: -2.3, status: 'offline' },
  { id: 'box-5', name: 'Box Echo', lat: -7.02, lng: 110.42, rssi: -58, snr: 15.8, status: 'online' },
];

const mockLinks: LoraLink[] = [
  { source: 'box-1', target: 'box-2', rssi: -68, snr: 11.2, quality: 'excellent' },
  { source: 'box-1', target: 'box-5', rssi: -62, snr: 13.5, quality: 'excellent' },
  { source: 'box-2', target: 'box-3', rssi: -85, snr: 5.8, quality: 'fair' },
  { source: 'box-3', target: 'box-4', rssi: -98, snr: 1.2, quality: 'poor' },
  { source: 'box-5', target: 'box-2', rssi: -72, snr: 9.8, quality: 'good' },
  { source: 'box-5', target: 'box-3', rssi: -88, snr: 4.5, quality: 'fair' },
];

const qualityColors: Record<string, string> = {
  excellent: '#00FF84',
  good: '#00D4FF',
  fair: '#FFB800',
  poor: '#FF4D4D',
};

const statusColors: Record<string, string> = {
  online: '#00FF84',
  offline: '#FF4D4D',
  weak: '#FFB800',
};

export function LoraMeshVisualization() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [nodes] = useState<LoraNode[]>(mockNodes);
  const [links] = useState<LoraLink[]>(mockLinks);
  const [selectedNode, setSelectedNode] = useState<LoraNode | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * 2;
    canvas.height = rect.height * 2;
    ctx.scale(2, 2);

    const width = rect.width;
    const height = rect.height;

    // Clear canvas
    ctx.fillStyle = '#07111F';
    ctx.fillRect(0, 0, width, height);

    // Draw grid
    ctx.strokeStyle = 'rgba(0, 212, 255, 0.05)';
    ctx.lineWidth = 1;
    for (let i = 0; i < width; i += 30) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, height);
      ctx.stroke();
    }
    for (let i = 0; i < height; i += 30) {
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(width, i);
      ctx.stroke();
    }

    // Calculate node positions
    const nodePositions = new Map<string, { x: number; y: number }>();
    nodes.forEach((node, i) => {
      const x = 80 + (i % 3) * (width - 160) / 2;
      const y = 80 + Math.floor(i / 3) * (height - 160) / 2;
      nodePositions.set(node.id, { x, y });
    });

    // Draw links
    links.forEach((link) => {
      const sourcePos = nodePositions.get(link.source);
      const targetPos = nodePositions.get(link.target);
      if (!sourcePos || !targetPos) return;

      const color = qualityColors[link.quality];

      // Glow effect
      ctx.strokeStyle = `${color}30`;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(sourcePos.x, sourcePos.y);
      ctx.lineTo(targetPos.x, targetPos.y);
      ctx.stroke();

      // Main line
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.setLineDash(link.quality === 'poor' ? [5, 5] : []);
      ctx.beginPath();
      ctx.moveTo(sourcePos.x, sourcePos.y);
      ctx.lineTo(targetPos.x, targetPos.y);
      ctx.stroke();
      ctx.setLineDash([]);
    });

    // Draw nodes
    nodes.forEach((node) => {
      const pos = nodePositions.get(node.id);
      if (!pos) return;

      const color = statusColors[node.status];

      // Outer glow
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, 25, 0, Math.PI * 2);
      ctx.fillStyle = `${color}15`;
      ctx.fill();

      // Node circle
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, 18, 0, Math.PI * 2);
      ctx.fillStyle = '#132238';
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Inner dot
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, 6, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();

      // Label
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 10px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(node.name, pos.x, pos.y + 35);
    });
  }, [nodes, links]);

  return (
    <Card className="glass-card overflow-hidden">
      <CardHeader className="border-b border-boxinow-card/50 pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="rounded-lg bg-boxinow-secondary-dim p-1.5">
              <Radio className="h-4 w-4 text-boxinow-secondary" />
            </div>
            <CardTitle className="text-base font-semibold">LoRa Mesh Network</CardTitle>
          </div>
          <div className="flex items-center gap-4 text-xs">
            <div className="flex items-center gap-1.5">
              <div className="h-2 w-2 rounded-full bg-boxinow-success" />
              <span className="text-gray-400">Excellent</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="h-2 w-2 rounded-full bg-boxinow-primary" />
              <span className="text-gray-400">Good</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="h-2 w-2 rounded-full bg-boxinow-warning" />
              <span className="text-gray-400">Fair</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="h-2 w-2 rounded-full bg-boxinow-danger" />
              <span className="text-gray-400">Poor</span>
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        <div className="relative">
          <canvas
            ref={canvasRef}
            className="w-full"
            style={{ height: 400 }}
          />
          {/* Node details panel */}
          {selectedNode && (
            <div className="absolute top-4 left-4 bg-boxinow-panel/90 backdrop-blur-sm border border-boxinow-card rounded-lg p-4 min-w-[200px]">
              <div className="flex items-center gap-2 mb-2">
                <div className="h-3 w-3 rounded-full" style={{ background: statusColors[selectedNode.status] }} />
                <span className="font-medium text-white">{selectedNode.name}</span>
              </div>
              <div className="space-y-1 text-xs">
                <div className="flex justify-between">
                  <span className="text-gray-400">RSSI</span>
                  <span className="text-white">{selectedNode.rssi} dBm</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">SNR</span>
                  <span className="text-white">{selectedNode.snr} dB</span>
                </div>
              </div>
            </div>
          )}
        </div>
        {/* Node list */}
        <div className="grid grid-cols-5 gap-2 p-4 border-t border-boxinow-card/50">
          {nodes.map((node) => (
            <div
              key={node.id}
              className="flex flex-col items-center gap-1 p-2 rounded-lg bg-boxinow-card/30 hover:bg-boxinow-card/50 cursor-pointer transition-colors"
              onClick={() => setSelectedNode(node)}
            >
              <div className="h-3 w-3 rounded-full" style={{ background: statusColors[node.status] }} />
              <span className="text-[10px] text-gray-400 text-center">{node.name}</span>
              <span className="text-[9px] text-gray-500">{node.rssi} dBm</span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
