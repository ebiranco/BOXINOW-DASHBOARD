'use client';

import React from 'react';
import { AlertTriangle, Thermometer, Battery, Zap, DoorOpen, Wifi, Shield, X } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useRealtimeStore, type Alert } from '@/store/realtime-store';
import { formatRelativeTime } from '@/lib/utils';

const alertIcons: Record<Alert['type'], React.ElementType> = {
  temperature: Thermometer,
  battery: Battery,
  shock: Zap,
  door: DoorOpen,
  offline: Wifi,
  speed: Zap,
};

const severityConfig: Record<Alert['severity'], { bg: string; text: string; border: string; icon: string }> = {
  low: {
    bg: 'bg-boxinow-primary/10',
    text: 'text-boxinow-primary',
    border: 'border-boxinow-primary/20',
    icon: 'text-boxinow-primary',
  },
  medium: {
    bg: 'bg-boxinow-warning/10',
    text: 'text-boxinow-warning',
    border: 'border-boxinow-warning/20',
    icon: 'text-boxinow-warning',
  },
  high: {
    bg: 'bg-boxinow-danger/10',
    text: 'text-boxinow-danger',
    border: 'border-boxinow-danger/20',
    icon: 'text-boxinow-danger',
  },
  critical: {
    bg: 'bg-boxinow-danger/20',
    text: 'text-boxinow-danger',
    border: 'border-boxinow-danger/40',
    icon: 'text-boxinow-danger',
  },
};

export function AlertsPanel() {
  const { alerts, dismissAlert } = useRealtimeStore();

  return (
    <Card className="glass-card overflow-hidden">
      <CardHeader className="flex flex-row items-center justify-between border-b border-boxinow-card/50 pb-3">
        <div className="flex items-center gap-2">
          <div className="rounded-lg bg-boxinow-warning-dim p-1.5">
            <AlertTriangle className="h-4 w-4 text-boxinow-warning" />
          </div>
          <CardTitle className="text-base font-semibold">Live Alerts</CardTitle>
        </div>
        <div className="flex items-center gap-2">
          <div className="h-2 w-2 rounded-full bg-boxinow-danger animate-pulse" />
          <Badge variant="secondary" className="bg-boxinow-danger/10 text-boxinow-danger border-0">
            {alerts.length}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="max-h-96 overflow-y-auto scrollbar-thin p-3">
        {alerts.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-gray-500">
            <div className="rounded-full bg-boxinow-card/50 p-4 mb-3">
              <Shield className="h-8 w-8 text-boxinow-success" />
            </div>
            <p className="text-sm font-medium">All Systems Nominal</p>
            <p className="text-xs text-gray-600 mt-1">No active alerts detected</p>
          </div>
        ) : (
          <div className="space-y-2">
            {alerts.map((alert) => {
              const Icon = alertIcons[alert.type];
              const config = severityConfig[alert.severity];
              return (
                <div
                  key={alert.id}
                  className={`group flex items-start gap-3 rounded-lg border ${config.border} ${config.bg} p-3 transition-all hover:shadow-lg`}
                >
                  <div className={`rounded-lg p-2 ${config.bg}`}>
                    <Icon className={`h-4 w-4 ${config.icon}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium truncate text-white">{alert.message}</p>
                      <Badge
                        variant="outline"
                        className={`text-[10px] shrink-0 ${config.border} ${config.text} border`}
                      >
                        {alert.severity}
                      </Badge>
                    </div>
                    <p className="text-xs text-gray-400 mt-0.5">
                      Box: <span className="text-boxinow-primary">{alert.box_name || alert.box_id}</span> · {formatRelativeTime(alert.timestamp)}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => dismissAlert(alert.id)}
                    className="shrink-0 text-gray-500 hover:text-boxinow-danger opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
