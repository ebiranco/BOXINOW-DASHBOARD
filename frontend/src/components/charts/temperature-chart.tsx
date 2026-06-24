'use client';

import React from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Thermometer } from 'lucide-react';

const mockData = Array.from({ length: 24 }, (_, i) => ({
  time: `${i.toString().padStart(2, '0')}:00`,
  cold_zone: 2 + Math.random() * 6,
  hot_zone: 60 + Math.random() * 15,
}));

interface TemperatureChartProps {
  data?: typeof mockData;
}

export function TemperatureChart({ data = mockData }: TemperatureChartProps) {
  return (
    <Card className="glass-card overflow-hidden">
      <CardHeader className="border-b border-boxinow-card/50 pb-3">
        <div className="flex items-center gap-2">
          <div className="rounded-lg bg-boxinow-primary-dim p-1.5">
            <Thermometer className="h-4 w-4 text-boxinow-primary" />
          </div>
          <CardTitle className="text-base font-semibold">Temperature Monitor</CardTitle>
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
            />
            <Legend
              wrapperStyle={{ color: '#9CA3AF', fontSize: '12px' }}
            />
            <Line
              type="monotone"
              dataKey="cold_zone"
              stroke="#00D4FF"
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4, fill: '#00D4FF', stroke: '#07111F', strokeWidth: 2 }}
              name="Cold Zone (°C)"
            />
            <Line
              type="monotone"
              dataKey="hot_zone"
              stroke="#FF4D4D"
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4, fill: '#FF4D4D', stroke: '#07111F', strokeWidth: 2 }}
              name="Hot Zone (°C)"
            />
          </LineChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
