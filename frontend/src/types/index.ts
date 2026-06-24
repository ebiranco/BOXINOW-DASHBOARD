export interface Profile {
  id: string;
  email: string;
  full_name: string;
  avatar_url: string | null;
  role: 'admin' | 'operator' | 'driver' | 'viewer';
  phone: string | null;
  created_at: string;
  updated_at: string;
}

export interface Box {
  id: string;
  device_id: string;
  name: string;
  status: 'active' | 'idle' | 'offline' | 'maintenance' | 'alert';
  driver_id: string | null;
  driver?: Profile;
  current_lat: number;
  current_lng: number;
  heading: number;
  speed: number;
  battery_level: number;
  cold_zone_temp: number;
  hot_zone_temp: number;
  cold_zone_target: number;
  hot_zone_target: number;
  last_telemetry_at: string;
  firmware_version: string;
  created_at: string;
  updated_at: string;
}

export interface Order {
  id: string;
  order_number: string;
  box_id: string;
  box?: Box;
  driver_id: string | null;
  driver?: Profile;
  customer_name: string;
  customer_phone: string;
  customer_address: string;
  customer_lat: number;
  customer_lng: number;
  restaurant_name: string;
  restaurant_lat: number;
  restaurant_lng: number;
  status: 'pending' | 'assigned' | 'picked_up' | 'in_transit' | 'delivered' | 'failed';
  total_amount: number;
  delivery_fee: number;
  payment_method: 'cash' | 'card' | 'online';
  items: OrderItem[];
  notes: string | null;
  estimated_delivery: string | null;
  actual_delivery: string | null;
  created_at: string;
  updated_at: string;
}

export interface OrderItem {
  id: string;
  name: string;
  quantity: number;
  price: number;
}

export interface Route {
  id: string;
  box_id: string;
  order_id: string;
  driver_id: string;
  waypoints: RouteWaypoint[];
  status: 'planned' | 'active' | 'completed' | 'cancelled';
  distance_km: number;
  estimated_minutes: number;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
}

export interface RouteWaypoint {
  lat: number;
  lng: number;
  label: string;
  order: number;
}

export interface Advertisement {
  id: string;
  title: string;
  description: string;
  media_url: string;
  media_type: 'image' | 'video';
  campaign_name: string;
  geofence_lat: number;
  geofence_lng: number;
  geofence_radius: number;
  impressions: number;
  clicks: number;
  status: 'active' | 'paused' | 'expired' | 'draft';
  start_date: string;
  end_date: string;
  created_at: string;
  updated_at: string;
}

export interface TelemetryLog {
  id: string;
  box_id: string;
  timestamp: string;
  cold_zone_temp: number;
  hot_zone_temp: number;
  battery_level: number;
  battery_voltage: number;
  speed: number;
  lat: number;
  lng: number;
  heading: number;
  door_open: boolean;
  shock_detected: boolean;
  gps_quality: 'excellent' | 'good' | 'fair' | 'poor';
}

export interface LoraLink {
  id: string;
  box_id: string;
  rssi: number;
  snr: number;
  frequency: number;
  spread_factor: number;
  bandwidth: number;
  connected: boolean;
  last_seen: string;
  created_at: string;
}

export interface HelmetData {
  id: string;
  driver_id: string;
  box_id: string;
  wearing: boolean;
  impact_detected: boolean;
  speed_at_impact: number | null;
  timestamp: string;
}

export interface VoiceCall {
  id: string;
  caller_id: string;
  caller?: Profile;
  receiver_id: string;
  receiver?: Profile;
  box_id: string | null;
  box?: Box;
  status: 'ringing' | 'active' | 'ended' | 'missed' | 'rejected';
  started_at: string;
  ended_at: string | null;
  duration_seconds: number;
  created_at: string;
}

export interface Notification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: 'info' | 'warning' | 'error' | 'success';
  read: boolean;
  action_url: string | null;
  created_at: string;
}

export interface DashboardMetrics {
  active_orders: number;
  active_boxes: number;
  revenue_today: number;
  delivery_success_rate: number;
  total_deliveries_today: number;
  avg_delivery_time: number;
  temperature_alerts: number;
  low_battery_alerts: number;
}

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: Profile;
        Insert: Omit<Profile, 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Omit<Profile, 'id'>>;
      };
      boxes: {
        Row: Box;
        Insert: Omit<Box, 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Omit<Box, 'id'>>;
      };
      orders: {
        Row: Order;
        Insert: Omit<Order, 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Omit<Order, 'id'>>;
      };
      routes: {
        Row: Route;
        Insert: Omit<Route, 'id' | 'created_at'>;
        Update: Partial<Omit<Route, 'id'>>;
      };
      advertisements: {
        Row: Advertisement;
        Insert: Omit<Advertisement, 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Omit<Advertisement, 'id'>>;
      };
      telemetry_logs: {
        Row: TelemetryLog;
        Insert: Omit<TelemetryLog, 'id'>;
        Update: Partial<Omit<TelemetryLog, 'id'>>;
      };
      lora_links: {
        Row: LoraLink;
        Insert: Omit<LoraLink, 'id' | 'created_at'>;
        Update: Partial<Omit<LoraLink, 'id'>>;
      };
      helmet_data: {
        Row: HelmetData;
        Insert: Omit<HelmetData, 'id'>;
        Update: Partial<Omit<HelmetData, 'id'>>;
      };
      voice_calls: {
        Row: VoiceCall;
        Insert: Omit<VoiceCall, 'id' | 'created_at'>;
        Update: Partial<Omit<VoiceCall, 'id'>>;
      };
      notifications: {
        Row: Notification;
        Insert: Omit<Notification, 'id' | 'created_at'>;
        Update: Partial<Omit<Notification, 'id'>>;
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
  };
}
