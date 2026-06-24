'use client';

import { useState, useEffect, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { TelemetryLog } from '@/types';

export function useTelemetry(boxId: string, limit: number = 100) {
  const [data, setData] = useState<TelemetryLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchTelemetry = useCallback(async () => {
    try {
      const supabase = createClient();
      const { data: logs, error: fetchError } = await supabase
        .from('telemetry_logs')
        .select('*')
        .eq('box_id', boxId)
        .order('timestamp', { ascending: false })
        .limit(limit);

      if (fetchError) throw fetchError;
      setData(logs || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch telemetry');
    } finally {
      setLoading(false);
    }
  }, [boxId, limit]);

  useEffect(() => {
    fetchTelemetry();
  }, [fetchTelemetry]);

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`telemetry-${boxId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'telemetry_logs',
          filter: `box_id=eq.${boxId}`,
        },
        (payload) => {
          setData((prev) => [payload.new as TelemetryLog, ...prev].slice(0, limit));
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [boxId, limit]);

  return { data, loading, error, refetch: fetchTelemetry };
}
