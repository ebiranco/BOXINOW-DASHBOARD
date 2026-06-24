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
import { formatCurrency } from '@/lib/utils';
import { TrendingUp } from 'lucide-react';

const mockData = Array.from({ length: 7 }, (_, i) => {
  const date = new Date();
  date.setDate(date.getDate() - (6 - i));
  return {
    day: date.toLocaleDateString('en-US', { weekday: 'short' }),
    revenue: 500000 + Math.random() * 1000000,
  };
});

interface RevenueChartProps {
  data?: typeof mockData;
}

export function RevenueChart({ data = mockData }: RevenueChartProps) {
  return (
    <Card className="glass-card overflow-hidden">
      <CardHeader className="border-b border-boxinow-card/50 pb-3">
        <div className="flex items-center gap-2">
          <div className="rounded-lg bg-boxinow-success-dim p-1.5">
            <TrendingUp className="h-4 w-4 text-boxinow-success" />
          </div>
          <CardTitle className="text-base font-semibold">Revenue Trend</CardTitle>
        </div>
      </CardHeader>
      <CardContent className="p-4">
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={data}>
            <defs>
              <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#00D4FF" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#00D4FF" stopOpacity={0} />
              </linearGradient>
            </defs>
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
              formatter={(value: number) => [formatCurrency(value), 'Revenue']}
            />
            <Line
              type="monotone"
              dataKey="revenue"
              stroke="#00D4FF"
              strokeWidth={2}
              dot={{ fill: '#00D4FF', strokeWidth: 2, r: 4, stroke: '#07111F' }}
              activeDot={{ r: 6, fill: '#00D4FF', stroke: '#07111F', strokeWidth: 2 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
