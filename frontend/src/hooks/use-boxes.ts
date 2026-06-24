'use client';

import { useState, useEffect, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { Box } from '@/types';

export function useBoxes() {
  const [boxes, setBoxes] = useState<Box[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchBoxes = useCallback(async () => {
    try {
      const supabase = createClient();
      const { data, error: fetchError } = await supabase
        .from('boxes')
        .select('*')
        .order('updated_at', { ascending: false });

      if (fetchError) throw fetchError;
      setBoxes((data as Box[]) || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch boxes');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBoxes();
  }, [fetchBoxes]);

  const createBox = async (box: Partial<Box>) => {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('boxes')
      .insert(box as any)
      .select()
      .single();

    if (error) throw error;
    setBoxes((prev) => [data as Box, ...prev]);
    return data;
  };

  const updateBox = async (id: string, updates: Partial<Box>) => {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('boxes')
      .update(updates as any)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    setBoxes((prev) => prev.map((b) => (b.id === id ? (data as Box) : b)));
    return data;
  };

  const deleteBox = async (id: string) => {
    const supabase = createClient();
    const { error } = await supabase.from('boxes').delete().eq('id', id);
    if (error) throw error;
    setBoxes((prev) => prev.filter((b) => b.id !== id));
  };

  return { boxes, loading, error, createBox, updateBox, deleteBox, refetch: fetchBoxes };
}
