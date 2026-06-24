-- ============================================================================
-- BOXINOW Smart Delivery Box Management System
-- Functions Migration
-- Version: 002
-- Description: Creates utility functions for location updates, distance
--              calculations, and geofenced advertisement queries.
-- ============================================================================

-- ============================================================================
-- 1. TRIGGER FUNCTION: Auto-update box location with geom
-- ============================================================================

-- Function to update box location and timestamp when telemetry arrives
CREATE OR REPLACE FUNCTION public.update_box_location()
RETURNS TRIGGER AS $$
BEGIN
    -- Update the box's current location
    UPDATE public.boxes
    SET 
        lat = NEW.payload->>'lat',
        lng = NEW.payload->>'lng',
        battery_pct = COALESCE((NEW.payload->>'battery_pct')::INTEGER, battery_pct),
        cpu_temp = COALESCE((NEW.payload->>'cpu_temp')::DECIMAL, cpu_temp),
        air_quality = COALESCE((NEW.payload->>'air_quality')::INTEGER, air_quality),
        fan_speed_cold = COALESCE((NEW.payload->>'fan_speed_cold')::INTEGER, fan_speed_cold),
        fan_speed_hot = COALESCE((NEW.payload->>'fan_speed_hot')::INTEGER, fan_speed_hot),
        last_telemetry_at = NEW.received_at
    WHERE id = NEW.box_id;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to auto-update box location from telemetry
CREATE TRIGGER trigger_update_box_location
    AFTER INSERT ON public.telemetry_logs
    FOR EACH ROW
    EXECUTE FUNCTION public.update_box_location();

-- ============================================================================
-- 2. UTILITY FUNCTION: Haversine distance calculation
-- ============================================================================

-- Calculate distance between two lat/lng points in kilometers using Haversine formula
CREATE OR REPLACE FUNCTION public.calculate_distance(
    lat1 DECIMAL,
    lng1 DECIMAL,
    lat2 DECIMAL,
    lng2 DECIMAL
) RETURNS DECIMAL AS $$
DECLARE
    R DECIMAL := 6371; -- Earth's radius in kilometers
    dlat DECIMAL;
    dlng DECIMAL;
    a DECIMAL;
    c DECIMAL;
BEGIN
    -- Calculate differences in radians
    dlat := RADIANS(lat2 - lat1);
    dlng := RADIANS(lng2 - lng1);
    
    -- Haversine formula
    a := SIN(dlat / 2) * SIN(dlat / 2) +
         COS(RADIANS(lat1)) * COS(RADIANS(lat2)) *
         SIN(dlng / 2) * SIN(dlng / 2);
    
    c := 2 * ATAN2(SQRT(a), SQRT(1 - a));
    
    -- Return distance in kilometers
    RETURN R * c;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- ============================================================================
-- 3. UTILITY FUNCTION: Get active ads for location
-- ============================================================================

-- Return active advertisements within specified radius of a location
CREATE OR REPLACE FUNCTION public.get_active_ads_for_location(
    p_lat DECIMAL,
    p_lng DECIMAL,
    p_radius_km DECIMAL DEFAULT 5.0
)
RETURNS SETOF public.advertisements AS $$
BEGIN
    RETURN QUERY
    SELECT *
    FROM public.advertisements a
    WHERE a.is_active = true
      AND NOW() BETWEEN a.start_date AND a.end_date
      AND public.calculate_distance(p_lat, p_lng, a.lat, a.lng) <= a.target_radius_km
      AND public.calculate_distance(p_lat, p_lng, a.lat, a.lng) <= p_radius_km
    ORDER BY public.calculate_distance(p_lat, p_lng, a.lat, a.lng) ASC;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- 4. UTILITY FUNCTION: Get box with distance from location
-- ============================================================================

-- Return boxes sorted by distance from a given location
CREATE OR REPLACE FUNCTION public.get_boxes_by_distance(
    p_lat DECIMAL,
    p_lng DECIMAL,
    p_limit INTEGER DEFAULT 10
)
RETURNS TABLE (
    box_id UUID,
    box_code TEXT,
    name TEXT,
    distance_km DECIMAL,
    status TEXT,
    battery_pct INTEGER,
    lat DECIMAL,
    lng DECIMAL
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        b.id,
        b.box_code,
        b.name,
        public.calculate_distance(p_lat, p_lng, b.lat, b.lng) as distance,
        b.status,
        b.battery_pct,
        b.lat,
        b.lng
    FROM public.boxes b
    WHERE b.lat != 0 OR b.lng != 0
    ORDER BY distance ASC
    LIMIT p_limit;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- 5. UTILITY FUNCTION: Get order with distance info
-- ============================================================================

-- Return order details with calculated distances
CREATE OR REPLACE FUNCTION public.get_order_with_distance(p_order_id UUID)
RETURNS TABLE (
    order_id UUID,
    order_code TEXT,
    customer_name TEXT,
    customer_phone TEXT,
    status TEXT,
    pickup_address TEXT,
    delivery_address TEXT,
    pickup_distance_km DECIMAL,
    delivery_distance_km DECIMAL,
    box_id UUID,
    driver_id UUID
) AS $$
DECLARE
    v_order RECORD;
BEGIN
    -- Get the order details
    SELECT * INTO v_order
    FROM public.orders
    WHERE id = p_order_id;
    
    IF NOT FOUND THEN
        RETURN;
    END IF;
    
    -- Return with distances
    RETURN QUERY
    SELECT 
        o.id,
        o.order_code,
        o.customer_name,
        o.customer_phone,
        o.status,
        o.pickup_address,
        o.delivery_address,
        public.calculate_distance(o.customer_lat, o.customer_lng, o.pickup_lat, o.pickup_lng) as pickup_dist,
        public.calculate_distance(o.customer_lat, o.customer_lng, o.delivery_lat, o.delivery_lng) as delivery_dist,
        o.box_id,
        o.driver_id
    FROM public.orders o
    WHERE o.id = p_order_id;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- 6. UTILITY FUNCTION: Get active orders for driver
-- ============================================================================

-- Return active orders assigned to a specific driver
CREATE OR REPLACE FUNCTION public.get_driver_active_orders(p_driver_id UUID)
RETURNS SETOF public.orders AS $$
BEGIN
    RETURN QUERY
    SELECT *
    FROM public.orders
    WHERE driver_id = p_driver_id
      AND status NOT IN ('delivered', 'cancelled')
    ORDER BY created_at DESC;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- 7. UTILITY FUNCTION: Get box telemetry summary
-- ============================================================================

-- Return aggregated telemetry statistics for a box
CREATE OR REPLACE FUNCTION public.get_box_telemetry_summary(
    p_box_id UUID,
    p_hours INTEGER DEFAULT 24
)
RETURNS TABLE (
    avg_temp_cold DECIMAL,
    avg_temp_hot DECIMAL,
    avg_battery DECIMAL,
    total_messages BIGINT,
    first_received_at TIMESTAMPTZ,
    last_received_at TIMESTAMPTZ
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        AVG((payload->>'temp_cold')::DECIMAL) as avg_cold,
        AVG((payload->>'temp_hot')::DECIMAL) as avg_hot,
        AVG((payload->>'battery_pct')::DECIMAL) as avg_batt,
        COUNT(*) as msg_count,
        MIN(received_at) as first_at,
        MAX(received_at) as last_at
    FROM public.telemetry_logs
    WHERE box_id = p_box_id
      AND received_at >= NOW() - (p_hours || ' hours')::INTERVAL;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- 8. UTILITY FUNCTION: Get LoRa mesh topology
-- ============================================================================

-- Return the current LoRa mesh network topology
CREATE OR REPLACE FUNCTION public.get_lora_topology()
RETURNS TABLE (
    source_box_code TEXT,
    dest_box_code TEXT,
    rssi DECIMAL,
    snr DECIMAL,
    measured_at TIMESTAMPTZ
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        sb.box_code,
        db.box_code,
        l.rssi,
        l.snr,
        l.measured_at
    FROM public.lora_links l
    JOIN public.boxes sb ON l.source_box_id = sb.id
    JOIN public.boxes db ON l.dest_box_id = db.id
    WHERE l.measured_at >= NOW() - INTERVAL '1 hour'
    ORDER BY l.measured_at DESC;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- 9. UTILITY FUNCTION: Calculate delivery metrics
-- ============================================================================

-- Return delivery performance metrics for a date range
CREATE OR REPLACE FUNCTION public.get_delivery_metrics(
    p_start_date DATE DEFAULT CURRENT_DATE - INTERVAL '7 days',
    p_end_date DATE DEFAULT CURRENT_DATE
)
RETURNS TABLE (
    total_orders BIGINT,
    delivered_orders BIGINT,
    cancelled_orders BIGINT,
    avg_delivery_time_min DECIMAL,
    avg_delivery_distance_km DECIMAL,
    total_revenue DECIMAL
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        COUNT(*) as total,
        COUNT(*) FILTER (WHERE status = 'delivered') as delivered,
        COUNT(*) FILTER (WHERE status = 'cancelled') as cancelled,
        AVG(EXTRACT(EPOCH FROM (updated_at - created_at)) / 60) as avg_time,
        AVG(public.calculate_distance(
            pickup_lat, pickup_lng, 
            customer_lat, customer_lng
        )) as avg_distance,
        SUM(total_amount) FILTER (WHERE payment_status = 'paid') as revenue
    FROM public.orders
    WHERE created_at::DATE BETWEEN p_start_date AND p_end_date;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- 10. UTILITY FUNCTION: Archive old orders
-- ============================================================================

-- Archive delivered/cancelled orders older than specified days
CREATE OR REPLACE FUNCTION public.archive_old_orders(p_days_old INTEGER DEFAULT 365)
RETURNS INTEGER AS $$
DECLARE
    archived_count INTEGER;
BEGIN
    -- Create archive table if it doesn't exist
    CREATE TABLE IF NOT EXISTS public.orders_archive (
        LIKE public.orders INCLUDING ALL
    );
    
    -- Move old orders to archive
    WITH moved AS (
        DELETE FROM public.orders
        WHERE status IN ('delivered', 'cancelled')
          AND created_at < NOW() - (p_days_old || ' days')::INTERVAL
        RETURNING *
    )
    INSERT INTO public.orders_archive
    SELECT * FROM moved;
    
    GET DIAGNOSTICS archived_count = ROW_COUNT;
    
    RETURN archived_count;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- END OF MIGRATION 002
-- ============================================================================
