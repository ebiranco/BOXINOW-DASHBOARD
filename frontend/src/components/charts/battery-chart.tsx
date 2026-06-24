'use client';

import React from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Battery } from 'lucide-react';

const mockData = Array.from({ length: 24 }, (_, i) => ({
  time: `${i.toString().padStart(2, '0')}:00`,
  battery: Math.max(10, 100 - i * 2 + Math.random() * 10),
}));

interface BatteryChartProps {
  data?: typeof mockData;
}

export function BatteryChart({ data = mockData }: BatteryChartProps) {
  return (
    <Card className="glass-card overflow-hidden">
      <CardHeader className="border-b border-boxinow-card/50 pb-3">
        <div className="flex items-center gap-2">
          <div className="rounded-lg bg-boxinow-success-dim p-1.5">
            <Battery className="h-4 w-4 text-boxinow-success" />
          </div>
          <CardTitle className="text-base font-semibold">Battery Levels</CardTitle>
        </div>
      </CardHeader>
      <CardContent className="p-4">
        <ResponsiveContainer width="100%" height={300}>
          <AreaChart data={data}>
            <defs>
              <linearGradient id="batteryGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#00FF84" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#00FF84" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(0, 212, 255, 0.05)" />
            <XAxis
              dataKey="time"
              className="text-xs"
              tick={{ fontSize: 11, fill: '#6B7280' }}
              axisLine={{ stroke: 'rgba(0, 212, 255, 0.1)' }}
            />
            <YAxis
              domain={[0, 100]}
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
              formatter={(value: number) => [`${value.toFixed(1)}%`, 'Battery']}
            />
            <Area
              type="monotone"
              dataKey="battery"
              stroke="#00FF84"
              fill="url(#batteryGradient)"
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4, fill: '#00FF84', stroke: '#07111F', strokeWidth: 2 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
