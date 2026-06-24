'use client';

import { useState, useEffect, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { Order } from '@/types';

interface OrderFilters {
  status?: string;
  driver_id?: string;
  from_date?: string;
  to_date?: string;
  search?: string;
}

export function useOrders(filters?: OrderFilters) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchOrders = useCallback(async () => {
    try {
      setLoading(true);
      const supabase = createClient();
      let query = supabase
        .from('orders')
        .select('*')
        .order('created_at', { ascending: false });

      if (filters?.status && filters.status !== 'all') {
        query = query.eq('status', filters.status as any);
      }
      if (filters?.driver_id) {
        query = query.eq('driver_id', filters.driver_id);
      }
      if (filters?.from_date) {
        query = query.gte('created_at', filters.from_date);
      }
      if (filters?.to_date) {
        query = query.lte('created_at', filters.to_date);
      }
      if (filters?.search) {
        query = query.or(`order_number.ilike.%${filters.search}%,customer_name.ilike.%${filters.search}%`);
      }

      const { data, error: fetchError } = await query.limit(100);

      if (fetchError) throw fetchError;
      setOrders((data as Order[]) || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch orders');
    } finally {
      setLoading(false);
    }
  }, [filters?.status, filters?.driver_id, filters?.from_date, filters?.to_date, filters?.search]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const updateOrderStatus = async (id: string, status: string) => {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('orders')
      .update({ status, updated_at: new Date().toISOString() } as any)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    setOrders((prev) => prev.map((o) => (o.id === id ? (data as Order) : o)));
    return data;
  };

  const assignDriver = async (orderId: string, driverId: string) => {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('orders')
      .update({ driver_id: driverId, status: 'assigned', updated_at: new Date().toISOString() } as any)
      .eq('id', orderId)
      .select()
      .single();

    if (error) throw error;
    setOrders((prev) => prev.map((o) => (o.id === orderId ? (data as Order) : o)));
    return data;
  };

  return { orders, loading, error, updateOrderStatus, assignDriver, refetch: fetchOrders };
}
