-- ============================================================================
-- BOXINOW Smart Delivery Box Management System
-- Seed Data for Development and Testing
-- ============================================================================

-- ============================================================================
-- 1. PROFILES (Users)
-- ============================================================================

-- Note: In production, profiles are created via auth.users signup trigger.
-- For development, we insert directly (requires service_role or disabled RLS).

-- Admin user
INSERT INTO auth.users (
    id,
    email,
    encrypted_password,
    email_confirmed_at,
    created_at,
    updated_at,
    raw_app_meta_data,
    raw_user_meta_data,
    is_super_admin,
    role
) VALUES (
    'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11'::uuid,
    'admin@boxinow.com',
    crypt('admin123', gen_salt('bf')),
    NOW(),
    NOW(),
    NOW(),
    '{"provider": "email", "providers": ["email"]}'::jsonb,
    '{"full_name": "System Admin", "role": "admin"}'::jsonb,
    false,
    'authenticated'
) ON CONFLICT (id) DO NOTHING;

-- Operator user
INSERT INTO auth.users (
    id,
    email,
    encrypted_password,
    email_confirmed_at,
    created_at,
    updated_at,
    raw_app_meta_data,
    raw_user_meta_data,
    is_super_admin,
    role
) VALUES (
    'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a22'::uuid,
    'operator@boxinow.com',
    crypt('operator123', gen_salt('bf')),
    NOW(),
    NOW(),
    NOW(),
    '{"provider": "email", "providers": ["email"]}'::jsonb,
    '{"full_name": "Operations Manager", "role": "operator"}'::jsonb,
    false,
    'authenticated'
) ON CONFLICT (id) DO NOTHING;

-- Driver user
INSERT INTO auth.users (
    id,
    email,
    encrypted_password,
    email_confirmed_at,
    created_at,
    updated_at,
    raw_app_meta_data,
    raw_user_meta_data,
    is_super_admin,
    role
) VALUES (
    'c0eebc99-9c0b-4ef8-bb6d-6bb9bd380a33'::uuid,
    'driver@boxinow.com',
    crypt('driver123', gen_salt('bf')),
    NOW(),
    NOW(),
    NOW(),
    '{"provider": "email", "providers": ["email"]}'::jsonb,
    '{"full_name": "John Driver", "role": "driver"}'::jsonb,
    false,
    'authenticated'
) ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- PROFILES TABLE
-- ============================================================================

INSERT INTO public.profiles (id, role, full_name, phone, avatar_url, created_at)
VALUES
    ('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11'::uuid, 'admin', 'System Admin', '+628123456789', '', NOW()),
    ('b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a22'::uuid, 'operator', 'Operations Manager', '+628123456790', '', NOW()),
    ('c0eebc99-9c0b-4ef8-bb6d-6bb9bd380a33'::uuid, 'driver', 'John Driver', '+628123456791', '', NOW())
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- 2. BOXES (IoT Delivery Boxes)
-- ============================================================================

-- Box 1: Jakarta Central (Active, assigned to driver)
INSERT INTO public.boxes (
    id,
    box_code,
    name,
    driver_id,
    status,
    temp_target_cold,
    temp_target_hot,
    lat,
    lng,
    battery_pct,
    cpu_temp,
    air_quality,
    fan_speed_cold,
    fan_speed_hot,
    last_telemetry_at,
    created_at
) VALUES (
    'd0eebc99-9c0b-4ef8-bb6d-6bb9bd380a44'::uuid,
    'BOX-JKT-001',
    'Jakarta Central Box',
    'c0eebc99-9c0b-4ef8-bb6d-6bb9bd380a33'::uuid,
    'active',
    4.0,
    65.0,
    -6.2088,
    106.8456,
    87,
    42.5,
    85,
    75,
    60,
    NOW(),
    NOW()
) ON CONFLICT (box_code) DO NOTHING;

-- Box 2: Bandung Branch (Active, unassigned)
INSERT INTO public.boxes (
    id,
    box_code,
    name,
    driver_id,
    status,
    temp_target_cold,
    temp_target_hot,
    lat,
    lng,
    battery_pct,
    cpu_temp,
    air_quality,
    fan_speed_cold,
    fan_speed_hot,
    last_telemetry_at,
    created_at
) VALUES (
    'e0eebc99-9c0b-4ef8-bb6d-6bb9bd380a55'::uuid,
    'BOX-BDG-001',
    'Bandung Branch Box',
    NULL,
    'active',
    4.0,
    65.0,
    -6.9175,
    107.6191,
    92,
    38.2,
    92,
    0,
    0,
    NOW(),
    NOW()
) ON CONFLICT (box_code) DO NOTHING;

-- Box 3: Maintenance (In maintenance mode)
INSERT INTO public.boxes (
    id,
    box_code,
    name,
    driver_id,
    status,
    temp_target_cold,
    temp_target_hot,
    lat,
    lng,
    battery_pct,
    cpu_temp,
    air_quality,
    fan_speed_cold,
    fan_speed_hot,
    last_telemetry_at,
    created_at
) VALUES (
    'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a66'::uuid,
    'BOX-SRG-001',
    'Semarang Box',
    NULL,
    'maintenance',
    4.0,
    65.0,
    -6.9666,
    110.4196,
    45,
    0,
    78,
    0,
    0,
    NOW() - INTERVAL '2 days',
    NOW() - INTERVAL '30 days'
) ON CONFLICT (box_code) DO NOTHING;

-- ============================================================================
-- 3. ORDERS (Sample Delivery Orders)
-- ============================================================================

-- Order 1: Pending (waiting for assignment)
INSERT INTO public.orders (
    id,
    order_code,
    customer_name,
    customer_phone,
    customer_lat,
    customer_lng,
    box_id,
    driver_id,
    status,
    pickup_lat,
    pickup_lng,
    pickup_address,
    delivery_address,
    total_amount,
    delivery_fee,
    payment_method,
    payment_status,
    notes,
    created_at,
    updated_at
) VALUES (
    '10eebc99-9c0b-4ef8-bb6d-6bb9bd380a77'::uuid,
    'ORD-2024-001',
    'Alice Customer',
    '+628111222333',
    -6.2297,
    106.8456,
    NULL,
    NULL,
    'pending',
    -6.1751,
    106.8650,
    'Restaurant ABC, Jakarta Pusat',
    'Jl. Sudirman No. 123, Jakarta Selatan',
    150000.00,
    15000.00,
    'cash',
    'pending',
    'Extra spicy, no onions',
    NOW(),
    NOW()
) ON CONFLICT (order_code) DO NOTHING;

-- Order 2: Assigned (driver picked up)
INSERT INTO public.orders (
    id,
    order_code,
    customer_name,
    customer_phone,
    customer_lat,
    customer_lng,
    box_id,
    driver_id,
    status,
    pickup_lat,
    pickup_lng,
    pickup_address,
    delivery_address,
    total_amount,
    delivery_fee,
    payment_method,
    payment_status,
    notes,
    created_at,
    updated_at
) VALUES (
    '20eebc99-9c0b-4ef8-bb6d-6bb9bd380a88'::uuid,
    'ORD-2024-002',
    'Bob Receiver',
    '+628444555666',
    -6.2400,
    106.8300,
    'd0eebc99-9c0b-4ef8-bb6d-6bb9bd380a44'::uuid,
    'c0eebc99-9c0b-4ef8-bb6d-6bb9bd380a33'::uuid,
    'in_transit',
    -6.1850,
    106.8500,
    'Restaurant XYZ, Jakarta Barat',
    'Jl. Gatot Subroto No. 456, Jakarta Pusat',
    225000.00,
    20000.00,
    'online',
    'paid',
    'Ring doorbell twice',
    NOW() - INTERVAL '15 minutes',
    NOW()
) ON CONFLICT (order_code) DO NOTHING;

-- Order 3: Delivered (completed)
INSERT INTO public.orders (
    id,
    order_code,
    customer_name,
    customer_phone,
    customer_lat,
    customer_lng,
    box_id,
    driver_id,
    status,
    pickup_lat,
    pickup_lng,
    pickup_address,
    delivery_address,
    total_amount,
    delivery_fee,
    payment_method,
    payment_status,
    notes,
    created_at,
    updated_at
) VALUES (
    '30eebc99-9c0b-4ef8-bb6d-6bb9bd380a99'::uuid,
    'ORD-2024-003',
    'Charlie Diner',
    '+628777888999',
    -6.2150,
    106.8550,
    'd0eebc99-9c0b-4ef8-bb6d-6bb9bd380a44'::uuid,
    'c0eebc99-9c0b-4ef8-bb6d-6bb9bd380a33'::uuid,
    'delivered',
    -6.1900,
    106.8420,
    'Warung Berkah, Jakarta Utara',
    'Jl. Kemang Raya No. 789, Jakarta Selatan',
    180000.00,
    18000.00,
    'card',
    'paid',
    '',
    NOW() - INTERVAL '2 hours',
    NOW() - INTERVAL '1 hour'
) ON CONFLICT (order_code) DO NOTHING;

-- Order 4: Cancelled
INSERT INTO public.orders (
    id,
    order_code,
    customer_name,
    customer_phone,
    customer_lat,
    customer_lng,
    box_id,
    driver_id,
    status,
    pickup_lat,
    pickup_lng,
    pickup_address,
    delivery_address,
    total_amount,
    delivery_fee,
    payment_method,
    payment_status,
    notes,
    created_at,
    updated_at
) VALUES (
    '40eebc99-9c0b-4ef8-bb6d-6bb9bd380b10'::uuid,
    'ORD-2024-004',
    'David Cancel',
    '+628000111222',
    -6.2300,
    106.8400,
    NULL,
    NULL,
    'cancelled',
    -6.1800,
    106.8600,
    'Restaurant DEF, Jakarta Timur',
    'Jl. HR Rasuna Said No. 321, Jakarta Selatan',
    95000.00,
    12000.00,
    'cash',
    'refunded',
    'Customer changed mind',
    NOW() - INTERVAL '3 hours',
    NOW() - INTERVAL '3 hours'
) ON CONFLICT (order_code) DO NOTHING;

-- ============================================================================
-- 4. ADVERTISEMENTS (Sample Ads)
-- ============================================================================

-- Ad 1: Local restaurant promotion
INSERT INTO public.advertisements (
    id,
    title,
    description,
    media_url,
    media_type,
    target_radius_km,
    lat,
    lng,
    start_date,
    end_date,
    is_active,
    impressions_count,
    created_by,
    created_at
) VALUES (
    '50eebc99-9c0b-4ef8-bb6d-6bb9bd380b20'::uuid,
    'Special Nasi Goreng - 20% Off!',
    'Get 20% discount on our signature Nasi Goreng. Valid for delivery orders only!',
    'https://storage.boxinow.com/ads/nasi-goreng-promo.jpg',
    'image',
    5.0,
    -6.2088,
    106.8456,
    NOW(),
    NOW() + INTERVAL '30 days',
    true,
    0,
    'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11'::uuid,
    NOW()
) ON CONFLICT (id) DO NOTHING;

-- Ad 2: Delivery service promo
INSERT INTO public.advertisements (
    id,
    title,
    description,
    media_url,
    media_type,
    target_radius_km,
    lat,
    lng,
    start_date,
    end_date,
    is_active,
    impressions_count,
    created_by,
    created_at
) VALUES (
    '60eebc99-9c0b-4ef8-bb6d-6bb9bd380b30'::uuid,
    'Free Delivery on First Order!',
    'New to BOXINOW? Get free delivery on your first order. Use code: WELCOME100',
    'https://storage.boxinow.com/ads/free-delivery.mp4',
    'video',
    10.0,
    -6.9175,
    107.6191,
    NOW(),
    NOW() + INTERVAL '60 days',
    true,
    0,
    'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11'::uuid,
    NOW()
) ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- 5. ROUTES (Sample Delivery Routes)
-- ============================================================================

-- Route for Order 2 (in_transit)
INSERT INTO public.routes (
    id,
    order_id,
    box_id,
    polyline,
    waypoints,
    estimated_duration_min,
    distance_km,
    status,
    created_at
) VALUES (
    '70eebc99-9c0b-4ef8-bb6d-6bb9bd380b40'::uuid,
    '20eebc99-9c0b-4ef8-bb6d-6bb9bd380a88'::uuid,
    'd0eebc99-9c0b-4ef8-bb6d-6bb9bd380a44'::uuid,
    'poly~{p~FnpkwR_Aa@bBc@dC',
    '[
        {"lat": -6.1850, "lng": 106.8500, "name": "Restaurant XYZ"},
        {"lat": -6.1950, "lng": 106.8450, "name": "Waypoint 1"},
        {"lat": -6.2200, "lng": 106.8350, "name": "Waypoint 2"},
        {"lat": -6.2400, "lng": 106.8300, "name": "Bob\'s Office"}
    ]'::jsonb,
    25,
    8.5,
    'active',
    NOW() - INTERVAL '15 minutes'
) ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- 6. TELEMETRY LOGS (Sample IoT Data)
-- ============================================================================

-- Recent telemetry for Box 1
INSERT INTO public.telemetry_logs (id, box_id, payload, received_at)
VALUES
    (
        gen_random_uuid(),
        'd0eebc99-9c0b-4ef8-bb6d-6bb9bd380a44'::uuid,
        '{
            "lat": -6.2088,
            "lng": 106.8456,
            "temp_cold": 4.2,
            "temp_hot": 64.8,
            "battery_pct": 87,
            "cpu_temp": 42.5,
            "air_quality": 85,
            "fan_speed_cold": 75,
            "fan_speed_hot": 60,
            "humidity": 65
        }'::jsonb,
        NOW()
    ),
    (
        gen_random_uuid(),
        'd0eebc99-9c0b-4ef8-bb6d-6bb9bd380a44'::uuid,
        '{
            "lat": -6.2095,
            "lng": 106.8462,
            "temp_cold": 4.1,
            "temp_hot": 65.1,
            "battery_pct": 86,
            "cpu_temp": 43.0,
            "air_quality": 84,
            "fan_speed_cold": 76,
            "fan_speed_hot": 61,
            "humidity": 64
        }'::jsonb,
        NOW() - INTERVAL '5 minutes'
    ),
    (
        gen_random_uuid(),
        'd0eebc99-9c0b-4ef8-bb6d-6bb9bd380a44'::uuid,
        '{
            "lat": -6.2102,
            "lng": 106.8470,
            "temp_cold": 3.9,
            "temp_hot": 65.3,
            "battery_pct": 85,
            "cpu_temp": 41.8,
            "air_quality": 86,
            "fan_speed_cold": 74,
            "fan_speed_hot": 59,
            "humidity": 66
        }'::jsonb,
        NOW() - INTERVAL '10 minutes'
    );

-- Recent telemetry for Box 2
INSERT INTO public.telemetry_logs (id, box_id, payload, received_at)
VALUES
    (
        gen_random_uuid(),
        'e0eebc99-9c0b-4ef8-bb6d-6bb9bd380a55'::uuid,
        '{
            "lat": -6.9175,
            "lng": 107.6191,
            "temp_cold": 4.0,
            "temp_hot": 65.0,
            "battery_pct": 92,
            "cpu_temp": 38.2,
            "air_quality": 92,
            "fan_speed_cold": 0,
            "fan_speed_hot": 0,
            "humidity": 55
        }'::jsonb,
        NOW()
    );

-- ============================================================================
-- 7. HELMET DATA (Sample Device Status)
-- ============================================================================

-- Helmet paired with Box 1
INSERT INTO public.helmet_data (
    id,
    box_id,
    battery_pct,
    signal_strength,
    is_paired,
    last_heartbeat_at,
    created_at
) VALUES (
    '80eebc99-9c0b-4ef8-bb6d-6bb9bd380b50'::uuid,
    'd0eebc99-9c0b-4ef8-bb6d-6bb9bd380a44'::uuid,
    78,
    -45,
    true,
    NOW(),
    NOW()
) ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- 8. LORA LINKS (Sample Mesh Network Data)
-- ============================================================================

-- Link between Box 1 and Box 2
INSERT INTO public.lora_links (
    id,
    source_box_id,
    dest_box_id,
    rssi,
    snr,
    measured_at
) VALUES (
    '90eebc99-9c0b-4ef8-bb6d-6bb9bd380b60'::uuid,
    'd0eebc99-9c0b-4ef8-bb6d-6bb9bd380a44'::uuid,
    'e0eebc99-9c0b-4ef8-bb6d-6bb9bd380a55'::uuid,
    -65.5,
    9.2,
    NOW()
) ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- 9. NOTIFICATIONS (Sample Alerts)
-- ============================================================================

-- Order assigned notification for driver
INSERT INTO public.notifications (
    id,
    user_id,
    title,
    body,
    type,
    data,
    read,
    created_at
) VALUES (
    'a1eebc99-9c0b-4ef8-bb6d-6bb9bd380b70'::uuid,
    'c0eebc99-9c0b-4ef8-bb6d-6bb9bd380a33'::uuid,
    'New Order Assigned',
    'You have a new delivery order ORD-2024-002 from Restaurant XYZ',
    'order_assigned',
    '{"order_id": "20eebc99-9c0b-4ef8-bb6d-6bb9bd380a88", "order_code": "ORD-2024-002"}'::jsonb,
    false,
    NOW()
) ON CONFLICT (id) DO NOTHING;

-- Low battery alert for Box 3
INSERT INTO public.notifications (
    id,
    user_id,
    title,
    body,
    type,
    data,
    read,
    created_at
) VALUES (
    'b1eebc99-9c0b-4ef8-bb6d-6bb9bd380b80'::uuid,
    'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11'::uuid,
    'Low Battery Alert',
    'Box BOX-SRG-001 battery is at 45%. Please schedule charging.',
    'alert',
    '{"box_id": "f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a66", "battery_pct": 45}'::jsonb,
    false,
    NOW() - INTERVAL '1 hour'
) ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- 10. VOICE CALLS (Sample Call Records)
-- ============================================================================

-- Active call between operator and driver
INSERT INTO public.voice_calls (
    id,
    caller_id,
    receiver_id,
    room_id,
    status,
    started_at,
    ended_at
) VALUES (
    'c1eebc99-9c0b-4ef8-bb6d-6bb9bd380b90'::uuid,
    'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a22'::uuid,
    'c0eebc99-9c0b-4ef8-bb6d-6bb9bd380a33'::uuid,
    'room_test_abc123',
    'active',
    NOW() - INTERVAL '5 minutes',
    NULL
) ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- 11. AD IMPRESSIONS (Sample View Data)
-- ============================================================================

-- Impressions for Ad 1
INSERT INTO public.ad_impressions (
    id,
    ad_id,
    box_id,
    viewed_at,
    lat,
    lng
) VALUES
    (
        gen_random_uuid(),
        '50eebc99-9c0b-4ef8-bb6d-6bb9bd380b20'::uuid,
        'd0eebc99-9c0b-4ef8-bb6d-6bb9bd380a44'::uuid,
        NOW() - INTERVAL '10 minutes',
        -6.2088,
        106.8456
    ),
    (
        gen_random_uuid(),
        '50eebc99-9c0b-4ef8-bb6d-6bb9bd380b20'::uuid,
        'd0eebc99-9c0b-4ef8-bb6d-6bb9bd380a44'::uuid,
        NOW() - INTERVAL '5 minutes',
        -6.2095,
        106.8462
    );

-- Update impressions count on Ad 1
UPDATE public.advertisements 
SET impressions_count = 2 
WHERE id = '50eebc99-9c0b-4ef8-bb6d-6bb9bd380b20'::uuid;

-- ============================================================================
-- END OF SEED DATA
-- ============================================================================
