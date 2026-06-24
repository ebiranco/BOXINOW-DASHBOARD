'use client';

import { useEffect, useRef } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useRealtimeStore } from '@/store/realtime-store';
import type { Box, TelemetryLog, Notification } from '@/types';
import type { RealtimeChannel } from '@supabase/supabase-js';

export function useRealtime() {
  const channelRef = useRef<RealtimeChannel | null>(null);
  const { updateBox, updateTelemetry, addNotification, addAlert } =
    useRealtimeStore();

  useEffect(() => {
    const supabase = createClient();

    const channel = supabase
      .channel('realtime-all')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'boxes' },
        (payload) => {
          if (payload.eventType === 'INSERT' || payload.eventType === 'UPDATE') {
            updateBox(payload.new as Box);
          }
        }
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'telemetry_logs' },
        (payload) => {
          const log = payload.new as TelemetryLog;
          updateTelemetry(log.box_id, log);

          if (log.cold_zone_temp < 0 || log.cold_zone_temp > 10) {
            addAlert({
              id: `temp-${log.id}`,
              type: 'temperature',
              box_id: log.box_id,
              box_name: '',
              message: `Temperature warning: ${log.cold_zone_temp}°C`,
              severity: log.cold_zone_temp < -5 || log.cold_zone_temp > 15 ? 'critical' : 'high',
              timestamp: log.timestamp,
            });
          }

          if (log.battery_level < 20) {
            addAlert({
              id: `batt-${log.id}`,
              type: 'battery',
              box_id: log.box_id,
              box_name: '',
              message: `Low battery: ${log.battery_level}%`,
              severity: log.battery_level < 10 ? 'critical' : 'medium',
              timestamp: log.timestamp,
            });
          }

          if (log.shock_detected) {
            addAlert({
              id: `shock-${log.id}`,
              type: 'shock',
              box_id: log.box_id,
              box_name: '',
              message: 'Impact/shock detected!',
              severity: 'critical',
              timestamp: log.timestamp,
            });
          }
        }
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'notifications' },
        (payload) => {
          addNotification(payload.new as Notification);
        }
      )
      .subscribe();

    channelRef.current = channel;

    return () => {
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
      }
    };
  }, [updateBox, updateTelemetry, addNotification, addAlert]);

  return channelRef;
}
