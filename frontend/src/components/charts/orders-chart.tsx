'use client';

import React from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ShoppingCart } from 'lucide-react';

const mockData = Array.from({ length: 7 }, (_, i) => {
  const date = new Date();
  date.setDate(date.getDate() - (6 - i));
  return {
    day: date.toLocaleDateString('en-US', { weekday: 'short' }),
    delivered: Math.floor(20 + Math.random() * 30),
    failed: Math.floor(1 + Math.random() * 5),
  };
});

interface OrdersChartProps {
  data?: typeof mockData;
}

export function OrdersChart({ data = mockData }: OrdersChartProps) {
  return (
    <Card className="glass-card overflow-hidden">
      <CardHeader className="border-b border-boxinow-card/50 pb-3">
        <div className="flex items-center gap-2">
          <div className="rounded-lg bg-boxinow-primary-dim p-1.5">
            <ShoppingCart className="h-4 w-4 text-boxinow-primary" />
          </div>
          <CardTitle className="text-base font-semibold">Orders per Day</CardTitle>
        </div>
      </CardHeader>
      <CardContent className="p-4">
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(0, 212, 255, 0.05)" />
            <XAxis
              dataKey="day"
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
            <Bar
              dataKey="delivered"
              fill="#00FF84"
              radius={[4, 4, 0, 0]}
              name="Delivered"
              opacity={0.9}
            />
            <Bar
              dataKey="failed"
              fill="#FF4D4D"
              radius={[4, 4, 0, 0]}
              name="Failed"
              opacity={0.9}
            />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
