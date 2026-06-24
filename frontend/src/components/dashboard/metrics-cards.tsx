'use client';

import React from 'react';
import { ShoppingCart, Box, DollarSign, CheckCircle, AlertTriangle, Battery, TrendingUp, Activity } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useRealtimeStore } from '@/store/realtime-store';
import { formatCurrency } from '@/lib/utils';

const metrics = [
  {
    title: 'Active Orders',
    key: 'active_orders' as const,
    icon: ShoppingCart,
    color: 'boxinow-primary',
    bgClass: 'bg-boxinow-primary-dim',
    glowClass: 'glow-primary',
    format: (v: number) => v.toString(),
    trend: '+12%',
  },
  {
    title: 'Active Boxes',
    key: 'active_boxes' as const,
    icon: Box,
    color: 'boxinow-secondary',
    bgClass: 'bg-boxinow-secondary-dim',
    glowClass: 'glow-secondary',
    format: (v: number) => v.toString(),
    trend: '+3%',
  },
  {
    title: 'Revenue Today',
    key: 'revenue_today' as const,
    icon: DollarSign,
    color: 'boxinow-success',
    bgClass: 'bg-boxinow-success-dim',
    glowClass: '',
    format: (v: number) => formatCurrency(v),
    trend: '+24%',
  },
  {
    title: 'Delivery Success',
    key: 'delivery_success_rate' as const,
    icon: CheckCircle,
    color: 'boxinow-primary',
    bgClass: 'bg-boxinow-primary-dim',
    glowClass: '',
    format: (v: number) => `${v.toFixed(1)}%`,
    trend: '+2.1%',
  },
];

const alertMetrics = [
  {
    title: 'Temp Alerts',
    key: 'temperature_alerts' as const,
    icon: AlertTriangle,
    color: 'boxinow-warning',
    bgClass: 'bg-boxinow-warning-dim',
  },
  {
    title: 'Low Battery',
    key: 'low_battery_alerts' as const,
    icon: Battery,
    color: 'boxinow-danger',
    bgClass: 'bg-boxinow-danger-dim',
  },
];

export function MetricsCards() {
  const { metrics: storeMetrics } = useRealtimeStore();

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      {metrics.map((metric) => (
        <Card key={metric.key} className={`relative overflow-hidden glass-card ${metric.glowClass}`}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-400">
              {metric.title}
            </CardTitle>
            <div className={`rounded-lg p-2 ${metric.bgClass}`}>
              <metric.icon className={`h-4 w-4 text-${metric.color}`} />
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex items-end gap-2">
              <div className="text-2xl font-bold text-white">
                {metric.format(storeMetrics[metric.key])}
              </div>
              <div className="flex items-center text-xs text-boxinow-success mb-1">
                <TrendingUp className="h-3 w-3 mr-0.5" />
                {metric.trend}
              </div>
            </div>
          </CardContent>
          {/* Neon accent line at bottom */}
          <div
            className={`absolute bottom-0 left-0 h-0.5 w-full bg-gradient-to-r from-${metric.color} to-transparent opacity-60`}
          />
          {/* Subtle scan line effect */}
          <div className="absolute inset-0 pointer-events-none opacity-20">
            <div className="absolute inset-0 bg-gradient-to-b from-transparent via-boxinow-primary/5 to-transparent animate-scan-line" />
          </div>
        </Card>
      ))}
    </div>
  );
}
