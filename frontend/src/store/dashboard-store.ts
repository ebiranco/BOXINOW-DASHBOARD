import { create } from 'zustand';
import type { Box, Order } from '@/types';

interface MapViewState {
  longitude: number;
  latitude: number;
  zoom: number;
}

interface DashboardState {
  selectedBoxId: string | null;
  selectedOrderId: string | null;
  sidebarOpen: boolean;
  mapView: MapViewState;
  statusFilter: string;
  searchQuery: string;
  dateRange: { from: Date | null; to: Date | null };
  setSelectedBox: (boxId: string | null) => void;
  setSelectedOrder: (orderId: string | null) => void;
  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;
  setMapView: (view: Partial<MapViewState>) => void;
  setStatusFilter: (filter: string) => void;
  setSearchQuery: (query: string) => void;
  setDateRange: (range: { from: Date | null; to: Date | null }) => void;
}

export const useDashboardStore = create<DashboardState>((set) => ({
  selectedBoxId: null,
  selectedOrderId: null,
  sidebarOpen: true,
  mapView: {
    longitude: 110.4,
    latitude: -7.0,
    zoom: 12,
  },
  statusFilter: 'all',
  searchQuery: '',
  dateRange: { from: null, to: null },
  setSelectedBox: (boxId) => set({ selectedBoxId: boxId }),
  setSelectedOrder: (orderId) => set({ selectedOrderId: orderId }),
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  setMapView: (view) =>
    set((state) => ({ mapView: { ...state.mapView, ...view } })),
  setStatusFilter: (filter) => set({ statusFilter: filter }),
  setSearchQuery: (query) => set({ searchQuery: query }),
  setDateRange: (range) => set({ dateRange: range }),
}));
