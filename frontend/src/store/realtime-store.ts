import { create } from 'zustand';
import type { Box, TelemetryLog, Notification, DashboardMetrics } from '@/types';

interface RealtimeState {
  boxes: Box[];
  latestTelemetry: Record<string, TelemetryLog>;
  notifications: Notification[];
  metrics: DashboardMetrics;
  alerts: Alert[];
  updateBox: (box: Box) => void;
  setBoxes: (boxes: Box[]) => void;
  updateTelemetry: (boxId: string, log: TelemetryLog) => void;
  addNotification: (notification: Notification) => void;
  markNotificationRead: (id: string) => void;
  setMetrics: (metrics: DashboardMetrics) => void;
  addAlert: (alert: Alert) => void;
  dismissAlert: (id: string) => void;
}

export interface Alert {
  id: string;
  type: 'temperature' | 'battery' | 'shock' | 'door' | 'offline' | 'speed';
  box_id: string;
  box_name: string;
  message: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  timestamp: string;
}

export const useRealtimeStore = create<RealtimeState>((set) => ({
  boxes: [],
  latestTelemetry: {},
  notifications: [],
  metrics: {
    active_orders: 0,
    active_boxes: 0,
    revenue_today: 0,
    delivery_success_rate: 0,
    total_deliveries_today: 0,
    avg_delivery_time: 0,
    temperature_alerts: 0,
    low_battery_alerts: 0,
  },
  alerts: [],
  updateBox: (box) =>
    set((state) => ({
      boxes: state.boxes.map((b) => (b.id === box.id ? box : b)),
    })),
  setBoxes: (boxes) => set({ boxes }),
  updateTelemetry: (boxId, log) =>
    set((state) => ({
      latestTelemetry: { ...state.latestTelemetry, [boxId]: log },
    })),
  addNotification: (notification) =>
    set((state) => ({
      notifications: [notification, ...state.notifications].slice(0, 50),
    })),
  markNotificationRead: (id) =>
    set((state) => ({
      notifications: state.notifications.map((n) =>
        n.id === id ? { ...n, read: true } : n
      ),
    })),
  setMetrics: (metrics) => set({ metrics }),
  addAlert: (alert) =>
    set((state) => ({
      alerts: [alert, ...state.alerts].slice(0, 100),
    })),
  dismissAlert: (id) =>
    set((state) => ({
      alerts: state.alerts.filter((a) => a.id !== id),
    })),
}));
