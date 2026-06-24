'use client';

import React from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Zap } from 'lucide-react';

const mockData = Array.from({ length: 24 }, (_, i) => ({
  time: `${i.toString().padStart(2, '0')}:00`,
  speed: Math.max(0, 30 + Math.sin(i / 3) * 25 + Math.random() * 10),
}));

interface SpeedChartProps {
  data?: typeof mockData;
}

export function SpeedChart({ data = mockData }: SpeedChartProps) {
  return (
    <Card className="glass-card overflow-hidden">
      <CardHeader className="border-b border-boxinow-card/50 pb-3">
        <div className="flex items-center gap-2">
          <div className="rounded-lg bg-boxinow-secondary-dim p-1.5">
            <Zap className="h-4 w-4 text-boxinow-secondary" />
          </div>
          <CardTitle className="text-base font-semibold">Speed History</CardTitle>
        </div>
      </CardHeader>
      <CardContent className="p-4">
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(0, 212, 255, 0.05)" />
            <XAxis
              dataKey="time"
              className="text-xs"
              tick={{ fontSize: 11, fill: '#6B7280' }}
              axisLine={{ stroke: 'rgba(0, 212, 255, 0.1)' }}
            />
            <YAxis
              className="text-xs"
              tick={{ fontSize: 11, fill: '#6B7280' }}
              axisLine={{ stroke: 'rgba(0, 212, 255, 0.1)' }}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: '#132238',
                border: '1px solid rgba(0, 212, 255, 0.2)',
                borderRadius: '8px',
                color: '#fff',
                boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4)',
              }}
              labelStyle={{ color: '#00D4FF' }}
              itemStyle={{ color: '#fff' }}
              formatter={(value: number) => [`${value.toFixed(1)} km/h`, 'Speed']}
            />
            <Line
              type="monotone"
              dataKey="speed"
              stroke="#00FFA3"
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4, fill: '#00FFA3', stroke: '#07111F', strokeWidth: 2 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
