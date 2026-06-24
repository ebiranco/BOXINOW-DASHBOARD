-- ============================================================================
-- BOXINOW Smart Delivery Box Management System
-- Initial Database Schema Migration
-- Version: 001
-- Description: Creates all core tables, RLS policies, PostGIS geometry columns,
--              triggers, indexes, and enables realtime for live updates.
-- ============================================================================

-- ============================================================================
-- 1. ENABLE REQUIRED EXTENSIONS
-- ============================================================================

-- PostGIS for geospatial queries (distance calculations, radius searches)
CREATE EXTENSION IF NOT EXISTS postgis WITH SCHEMA extensions;

-- UUID generation
CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA extensions;

-- ============================================================================
-- 2. CORE TABLES
-- ============================================================================

-- --------------------------------------------------------------------------
-- 2.1 profiles - Extends Supabase auth.users with app-specific data
-- --------------------------------------------------------------------------
CREATE TABLE public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    role TEXT NOT NULL DEFAULT 'driver' CHECK (role IN ('admin', 'operator', 'driver')),
    full_name TEXT NOT NULL DEFAULT '',
    phone TEXT DEFAULT '',
    avatar_url TEXT DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE public.profiles IS 'User profiles extending auth.users with role-based access';
COMMENT ON COLUMN public.profiles.role IS 'User role: admin (full access), operator (manage ops), driver (delivery)';

-- --------------------------------------------------------------------------
-- 2.2 boxes - IoT delivery box devices with telemetry data
-- --------------------------------------------------------------------------
CREATE TABLE public.boxes (
    id UUID PRIMARY KEY DEFAULT extensions.uuid_generate_v4(),
    box_code TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL DEFAULT '',
    driver_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    status TEXT NOT NULL DEFAULT 'inactive' CHECK (status IN ('active', 'inactive', 'maintenance')),
    temp_target_cold DECIMAL(5,2) DEFAULT 4.0,
    temp_target_hot DECIMAL(5,2) DEFAULT 65.0,
    lat DECIMAL(10,8) DEFAULT 0,
    lng DECIMAL(11,8) DEFAULT 0,
    battery_pct INTEGER DEFAULT 100 CHECK (battery_pct >= 0 AND battery_pct <= 100),
    cpu_temp DECIMAL(5,2) DEFAULT 0,
    air_quality INTEGER DEFAULT 100,
    fan_speed_cold INTEGER DEFAULT 0 CHECK (fan_speed_cold >= 0 AND fan_speed_cold <= 100),
    fan_speed_hot INTEGER DEFAULT 0 CHECK (fan_speed_hot >= 0 AND fan_speed_hot <= 100),
    last_telemetry_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    geom GEOMETRY(Point, 4326)
);

COMMENT ON TABLE public.boxes IS 'IoT delivery boxes with dual temperature zones and real-time telemetry';

-- --------------------------------------------------------------------------
-- 2.3 orders - Food delivery order management
-- --------------------------------------------------------------------------
CREATE TABLE public.orders (
    id UUID PRIMARY KEY DEFAULT extensions.uuid_generate_v4(),
    order_code TEXT UNIQUE NOT NULL,
    customer_name TEXT NOT NULL DEFAULT '',
    customer_phone TEXT NOT NULL DEFAULT '',
    customer_lat DECIMAL(10,8) DEFAULT 0,
    customer_lng DECIMAL(11,8) DEFAULT 0,
    box_id UUID REFERENCES public.boxes(id) ON DELETE SET NULL,
    driver_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'assigned', 'picked_up', 'in_transit', 'delivered', 'cancelled')),
    pickup_lat DECIMAL(10,8) DEFAULT 0,
    pickup_lng DECIMAL(11,8) DEFAULT 0,
    pickup_address TEXT DEFAULT '',
    delivery_address TEXT DEFAULT '',
    total_amount DECIMAL(10,2) DEFAULT 0,
    delivery_fee DECIMAL(10,2) DEFAULT 0,
    payment_method TEXT DEFAULT 'cash' CHECK (payment_method IN ('cash', 'card', 'online')),
    payment_status TEXT DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid', 'failed', 'refunded')),
    notes TEXT DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    pickup_geom GEOMETRY(Point, 4326),
    delivery_geom GEOMETRY(Point, 4326)
);

COMMENT ON TABLE public.orders IS 'Food delivery orders with pickup/delivery locations and payment tracking';

-- --------------------------------------------------------------------------
-- 2.4 routes - Optimized delivery routes with polyline data
-- --------------------------------------------------------------------------
CREATE TABLE public.routes (
    id UUID PRIMARY KEY DEFAULT extensions.uuid_generate_v4(),
    order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
    box_id UUID NOT NULL REFERENCES public.boxes(id) ON DELETE CASCADE,
    polyline TEXT DEFAULT '',
    waypoints JSONB DEFAULT '[]'::jsonb,
    estimated_duration_min INTEGER DEFAULT 0,
    distance_km DECIMAL(8,2) DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE public.routes IS 'Optimized delivery routes with encoded polyline and waypoints';

-- --------------------------------------------------------------------------
-- 2.5 advertisements - Location-based advertising system
-- --------------------------------------------------------------------------
CREATE TABLE public.advertisements (
    id UUID PRIMARY KEY DEFAULT extensions.uuid_generate_v4(),
    title TEXT NOT NULL DEFAULT '',
    description TEXT DEFAULT '',
    media_url TEXT NOT NULL DEFAULT '',
    media_type TEXT NOT NULL DEFAULT 'image' CHECK (media_type IN ('image', 'video')),
    target_radius_km DECIMAL(6,2) DEFAULT 1.0,
    lat DECIMAL(10,8) DEFAULT 0,
    lng DECIMAL(11,8) DEFAULT 0,
    start_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    end_date TIMESTAMPTZ NOT NULL DEFAULT NOW() + INTERVAL '30 days',
    is_active BOOLEAN DEFAULT true,
    impressions_count INTEGER DEFAULT 0,
    created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    geom GEOMETRY(Point, 4326)
);

COMMENT ON TABLE public.advertisements IS 'Location-based advertisements displayed on delivery box screens';

-- --------------------------------------------------------------------------
-- 2.6 ad_impressions - Track ad views by delivery boxes
-- --------------------------------------------------------------------------
CREATE TABLE public.ad_impressions (
    id UUID PRIMARY KEY DEFAULT extensions.uuid_generate_v4(),
    ad_id UUID NOT NULL REFERENCES public.advertisements(id) ON DELETE CASCADE,
    box_id UUID NOT NULL REFERENCES public.boxes(id) ON DELETE CASCADE,
    viewed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    lat DECIMAL(10,8) DEFAULT 0,
    lng DECIMAL(11,8) DEFAULT 0
);

COMMENT ON TABLE public.ad_impressions IS 'Tracks when and where advertisements were viewed by delivery boxes';

-- --------------------------------------------------------------------------
-- 2.7 telemetry_logs - IoT device telemetry data (partitioned)
-- --------------------------------------------------------------------------
CREATE TABLE public.telemetry_logs (
    id UUID DEFAULT extensions.uuid_generate_v4(),
    box_id UUID NOT NULL REFERENCES public.boxes(id) ON DELETE CASCADE,
    payload JSONB NOT NULL DEFAULT '{}'::jsonb,
    received_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (id, received_at)
) PARTITION BY RANGE (received_at);

COMMENT ON TABLE public.telemetry_logs IS 'Partitioned telemetry logs from IoT boxes (monthly partitions)';

-- Create partitions for current and next 3 months
DO $$
DECLARE
    start_date DATE := DATE_TRUNC('month', NOW());
    end_date DATE;
    partition_name TEXT;
BEGIN
    FOR i IN 0..3 LOOP
        end_date := start_date + INTERVAL '1 month';
        partition_name := 'telemetry_logs_' || TO_CHAR(start_date, 'YYYY_MM');
        
        EXECUTE FORMAT(
            'CREATE TABLE IF NOT EXISTS public.%I PARTITION OF public.telemetry_logs FOR VALUES FROM (%L) TO (%L)',
            partition_name, start_date, end_date
        );
        
        start_date := end_date;
    END LOOP;
END $$;

-- --------------------------------------------------------------------------
-- 2.8 lora_links - LoRa mesh network connections between boxes
-- --------------------------------------------------------------------------
CREATE TABLE public.lora_links (
    id UUID PRIMARY KEY DEFAULT extensions.uuid_generate_v4(),
    source_box_id UUID NOT NULL REFERENCES public.boxes(id) ON DELETE CASCADE,
    dest_box_id UUID NOT NULL REFERENCES public.boxes(id) ON DELETE CASCADE,
    rssi DECIMAL(6,2) DEFAULT 0,
    snr DECIMAL(6,2) DEFAULT 0,
    measured_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE public.lora_links IS 'LoRa mesh network signal strength measurements between boxes';

-- --------------------------------------------------------------------------
-- 2.9 helmet_data - Driver helmet IoT device status
-- --------------------------------------------------------------------------
CREATE TABLE public.helmet_data (
    id UUID PRIMARY KEY DEFAULT extensions.uuid_generate_v4(),
    box_id UUID NOT NULL REFERENCES public.boxes(id) ON DELETE CASCADE,
    battery_pct INTEGER DEFAULT 100 CHECK (battery_pct >= 0 AND battery_pct <= 100),
    signal_strength INTEGER DEFAULT 0,
    is_paired BOOLEAN DEFAULT false,
    last_heartbeat_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE public.helmet_data IS 'Connected helmet device telemetry and pairing status';

-- --------------------------------------------------------------------------
-- 2.10 voice_calls - WebRTC voice call sessions
-- --------------------------------------------------------------------------
CREATE TABLE public.voice_calls (
    id UUID PRIMARY KEY DEFAULT extensions.uuid_generate_v4(),
    caller_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    receiver_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    room_id TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'ringing' CHECK (status IN ('ringing', 'active', 'ended')),
    started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    ended_at TIMESTAMPTZ
);

COMMENT ON TABLE public.voice_calls IS 'WebRTC voice call sessions between drivers and operators';

-- --------------------------------------------------------------------------
-- 2.11 notifications - Push and in-app notifications
-- --------------------------------------------------------------------------
CREATE TABLE public.notifications (
    id UUID PRIMARY KEY DEFAULT extensions.uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    title TEXT NOT NULL DEFAULT '',
    body TEXT NOT NULL DEFAULT '',
    type TEXT NOT NULL DEFAULT 'info',
    data JSONB DEFAULT '{}'::jsonb,
    read BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE public.notifications IS 'User notifications for orders, alerts, and system messages';

-- ============================================================================
-- 3. INDEXES
-- ============================================================================

-- profiles
CREATE INDEX idx_profiles_role ON public.profiles(role);
CREATE INDEX idx_profiles_phone ON public.profiles(phone);

-- boxes
CREATE INDEX idx_boxes_status ON public.boxes(status);
CREATE INDEX idx_boxes_driver_id ON public.boxes(driver_id);
CREATE INDEX idx_boxes_box_code ON public.boxes(box_code);
CREATE INDEX idx_boxes_geom ON public.boxes USING GIST(geom);

-- orders
CREATE INDEX idx_orders_status ON public.orders(status);
CREATE INDEX idx_orders_box_id ON public.orders(box_id);
CREATE INDEX idx_orders_driver_id ON public.orders(driver_id);
CREATE INDEX idx_orders_created_at ON public.orders(created_at);
CREATE INDEX idx_orders_customer_phone ON public.orders(customer_phone);
CREATE INDEX idx_orders_pickup_geom ON public.orders USING GIST(pickup_geom);
CREATE INDEX idx_orders_delivery_geom ON public.orders USING GIST(delivery_geom);

-- routes
CREATE INDEX idx_routes_order_id ON public.routes(order_id);
CREATE INDEX idx_routes_box_id ON public.routes(box_id);

-- advertisements
CREATE INDEX idx_advertisements_geom ON public.advertisements USING GIST(geom);
CREATE INDEX idx_advertisements_is_active ON public.advertisements(is_active);
CREATE INDEX idx_advertisements_start_end ON public.advertisements(start_date, end_date);

-- ad_impressions
CREATE INDEX idx_ad_impressions_ad_id ON public.ad_impressions(ad_id);
CREATE INDEX idx_ad_impressions_box_id ON public.ad_impressions(box_id);

-- telemetry_logs (on partitioned table)
CREATE INDEX idx_telemetry_logs_box_id ON public.telemetry_logs(box_id);
CREATE INDEX idx_telemetry_logs_received_at ON public.telemetry_logs(received_at);

-- lora_links
CREATE INDEX idx_lora_links_source_box_id ON public.lora_links(source_box_id);
CREATE INDEX idx_lora_links_measured_at ON public.lora_links(measured_at);

-- helmet_data
CREATE INDEX idx_helmet_data_box_id ON public.helmet_data(box_id);

-- voice_calls
CREATE INDEX idx_voice_calls_caller_id ON public.voice_calls(caller_id);
CREATE INDEX idx_voice_calls_receiver_id ON public.voice_calls(receiver_id);
CREATE INDEX idx_voice_calls_room_id ON public.voice_calls(room_id);

-- notifications
CREATE INDEX idx_notifications_user_id ON public.notifications(user_id);
CREATE INDEX idx_notifications_read ON public.notifications(read);

-- ============================================================================
-- 4. TRIGGER FUNCTION: Auto-update geometry from lat/lng
-- ============================================================================

-- Function to update geometry column when lat/lng changes
CREATE OR REPLACE FUNCTION public.update_geom_from_latlng()
RETURNS TRIGGER AS $$
BEGIN
    -- Update boxes geometry
    IF TG_TABLE_NAME = 'boxes' THEN
        IF NEW.lat != 0 OR NEW.lng != 0 THEN
            NEW.geom := ST_SetSRID(ST_MakePoint(NEW.lng, NEW.lat), 4326);
        END IF;
    END IF;
    
    -- Update orders pickup geometry
    IF TG_TABLE_NAME = 'orders' THEN
        IF NEW.pickup_lat != 0 OR NEW.pickup_lng != 0 THEN
            NEW.pickup_geom := ST_SetSRID(ST_MakePoint(NEW.pickup_lng, NEW.pickup_lat), 4326);
        END IF;
        IF NEW.delivery_lat != 0 OR NEW.delivery_lng != 0 THEN
            NEW.delivery_geom := ST_SetSRID(ST_MakePoint(NEW.delivery_lng, NEW.delivery_lat), 4326);
        END IF;
        NEW.updated_at := NOW();
    END IF;
    
    -- Update advertisements geometry
    IF TG_TABLE_NAME = 'advertisements' THEN
        IF NEW.lat != 0 OR NEW.lng != 0 THEN
            NEW.geom := ST_SetSRID(ST_MakePoint(NEW.lng, NEW.lat), 4326);
        END IF;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply triggers to relevant tables
CREATE TRIGGER trigger_boxes_update_geom
    BEFORE INSERT OR UPDATE ON public.boxes
    FOR EACH ROW
    EXECUTE FUNCTION public.update_geom_from_latlng();

CREATE TRIGGER trigger_orders_update_geom
    BEFORE INSERT OR UPDATE ON public.orders
    FOR EACH ROW
    EXECUTE FUNCTION public.update_geom_from_latlng();

CREATE TRIGGER trigger_advertisements_update_geom
    BEFORE INSERT OR UPDATE ON public.advertisements
    FOR EACH ROW
    EXECUTE FUNCTION public.update_geom_from_latlng();

-- ============================================================================
-- 5. ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.boxes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.routes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.advertisements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ad_impressions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.telemetry_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lora_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.helmet_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.voice_calls ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- --------------------------------------------------------------------------
-- profiles policies
-- --------------------------------------------------------------------------
-- All authenticated users can read all profiles
CREATE POLICY "profiles_select_all" ON public.profiles
    FOR SELECT TO authenticated
    USING (true);

-- Users can update their own profile
CREATE POLICY "profiles_update_own" ON public.profiles
    FOR UPDATE TO authenticated
    USING (auth.uid() = id)
    WITH CHECK (auth.uid() = id);

-- Admin can do everything on profiles
CREATE POLICY "profiles_admin_all" ON public.profiles
    FOR ALL TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

-- --------------------------------------------------------------------------
-- boxes policies
-- --------------------------------------------------------------------------
-- All authenticated users can read boxes
CREATE POLICY "boxes_select_all" ON public.boxes
    FOR SELECT TO authenticated
    USING (true);

-- Admin and operator can insert/update/delete boxes
CREATE POLICY "boxes_admin_operator_crud" ON public.boxes
    FOR ALL TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE id = auth.uid() AND role IN ('admin', 'operator')
        )
    );

-- Drivers can update telemetry on their own box
CREATE POLICY "boxes_driver_update_own" ON public.boxes
    FOR UPDATE TO authenticated
    USING (driver_id = auth.uid())
    WITH CHECK (driver_id = auth.uid());

-- --------------------------------------------------------------------------
-- orders policies
-- --------------------------------------------------------------------------
-- Admin and operator can do everything on orders
CREATE POLICY "orders_admin_operator_all" ON public.orders
    FOR ALL TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE id = auth.uid() AND role IN ('admin', 'operator')
        )
    );

-- Drivers can read orders assigned to them
CREATE POLICY "orders_driver_select_own" ON public.orders
    FOR SELECT TO authenticated
    USING (driver_id = auth.uid());

-- Drivers can update status on their assigned orders
CREATE POLICY "orders_driver_update_status" ON public.orders
    FOR UPDATE TO authenticated
    USING (driver_id = auth.uid())
    WITH CHECK (driver_id = auth.uid());

-- --------------------------------------------------------------------------
-- routes policies
-- --------------------------------------------------------------------------
-- All authenticated users can read routes
CREATE POLICY "routes_select_all" ON public.routes
    FOR SELECT TO authenticated
    USING (true);

-- Admin and operator can create routes
CREATE POLICY "routes_admin_operator_insert" ON public.routes
    FOR INSERT TO authenticated
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE id = auth.uid() AND role IN ('admin', 'operator')
        )
    );

-- --------------------------------------------------------------------------
-- advertisements policies
-- --------------------------------------------------------------------------
-- All authenticated users can read active advertisements
CREATE POLICY "advertisements_select_active" ON public.advertisements
    FOR SELECT TO authenticated
    USING (is_active = true OR 
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE id = auth.uid() AND role IN ('admin', 'operator')
        )
    );

-- Admin can do everything on advertisements
CREATE POLICY "advertisements_admin_all" ON public.advertisements
    FOR ALL TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

-- --------------------------------------------------------------------------
-- ad_impressions policies
-- --------------------------------------------------------------------------
-- Service role can insert, authenticated can read
CREATE POLICY "ad_impressions_insert_service" ON public.ad_impressions
    FOR INSERT TO service_role
    WITH CHECK (true);

CREATE POLICY "ad_impressions_select_authenticated" ON public.ad_impressions
    FOR SELECT TO authenticated
    USING (true);

-- --------------------------------------------------------------------------
-- telemetry_logs policies
-- --------------------------------------------------------------------------
-- Service role only can insert
CREATE POLICY "telemetry_logs_insert_service" ON public.telemetry_logs
    FOR INSERT TO service_role
    WITH CHECK (true);

-- Authenticated can read
CREATE POLICY "telemetry_logs_select_authenticated" ON public.telemetry_logs
    FOR SELECT TO authenticated
    USING (true);

-- --------------------------------------------------------------------------
-- lora_links policies
-- --------------------------------------------------------------------------
-- Service role can insert
CREATE POLICY "lora_links_insert_service" ON public.lora_links
    FOR INSERT TO service_role
    WITH CHECK (true);

-- Authenticated can read
CREATE POLICY "lora_links_select_authenticated" ON public.lora_links
    FOR SELECT TO authenticated
    USING (true);

-- --------------------------------------------------------------------------
-- helmet_data policies
-- --------------------------------------------------------------------------
-- Service role can insert/update
CREATE POLICY "helmet_data_insert_service" ON public.helmet_data
    FOR INSERT TO service_role
    WITH CHECK (true);

CREATE POLICY "helmet_data_update_service" ON public.helmet_data
    FOR UPDATE TO service_role
    USING (true);

-- Authenticated can read
CREATE POLICY "helmet_data_select_authenticated" ON public.helmet_data
    FOR SELECT TO authenticated
    USING (true);

-- --------------------------------------------------------------------------
-- voice_calls policies
-- --------------------------------------------------------------------------
-- Authenticated can read calls they're involved in
CREATE POLICY "voice_calls_select_own" ON public.voice_calls
    FOR SELECT TO authenticated
    USING (caller_id = auth.uid() OR receiver_id = auth.uid());

-- Authenticated can create calls
CREATE POLICY "voice_calls_insert_authenticated" ON public.voice_calls
    FOR INSERT TO authenticated
    WITH CHECK (caller_id = auth.uid());

-- Authenticated can update calls they're involved in
CREATE POLICY "voice_calls_update_own" ON public.voice_calls
    FOR UPDATE TO authenticated
    USING (caller_id = auth.uid() OR receiver_id = auth.uid());

-- --------------------------------------------------------------------------
-- notifications policies
-- --------------------------------------------------------------------------
-- Users can read their own notifications
CREATE POLICY "notifications_select_own" ON public.notifications
    FOR SELECT TO authenticated
    USING (user_id = auth.uid());

-- Service role can insert notifications
CREATE POLICY "notifications_insert_service" ON public.notifications
    FOR INSERT TO service_role
    WITH CHECK (true);

-- Users can update (mark as read) their own notifications
CREATE POLICY "notifications_update_own" ON public.notifications
    FOR UPDATE TO authenticated
    USING (user_id = auth.uid())
    WITH CHECK (user_id = auth.uid());

-- ============================================================================
-- 6. ENABLE REALTIME
-- ============================================================================

-- Enable realtime for live updates on critical tables
ALTER PUBLICATION supabase_realtime ADD TABLE public.boxes;
ALTER PUBLICATION supabase_realtime ADD TABLE public.orders;
ALTER PUBLICATION supabase_realtime ADD TABLE public.telemetry_logs;
ALTER PUBLICATION supabase_realtime ADD TABLE public.helmet_data;
ALTER PUBLICATION supabase_realtime ADD TABLE public.voice_calls;
ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;

-- ============================================================================
-- END OF MIGRATION 001
-- ============================================================================
