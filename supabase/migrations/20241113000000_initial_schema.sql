-- AIRDEX Phase 4 - Supabase Schema
-- This migration creates all tables matching the Prisma schema

-- ============================================================
-- ENUMS
-- ============================================================

CREATE TYPE cabin_class AS ENUM ('economy', 'premium_economy', 'business', 'first');
CREATE TYPE trip_type AS ENUM ('round_trip', 'one_way');
CREATE TYPE flight_sort AS ENUM ('price', 'duration', 'departure');
CREATE TYPE departure_window AS ENUM ('any', 'morning', 'afternoon', 'evening');
CREATE TYPE fare_status AS ENUM ('below_usual', 'typical', 'above_usual');
CREATE TYPE observation_source_type AS ENUM ('demo', 'live', 'manual');
CREATE TYPE collection_status AS ENUM ('pending', 'completed', 'failed', 'partial');
CREATE TYPE alert_status AS ENUM ('active', 'triggered', 'paused', 'expired');
CREATE TYPE notification_channel AS ENUM ('email', 'push', 'in_app');
CREATE TYPE provider_health AS ENUM ('healthy', 'degraded', 'down', 'unknown');

-- ============================================================
-- CORE TABLES
-- ============================================================

-- Users table (extends Supabase auth.users)
CREATE TABLE public.users (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT UNIQUE NOT NULL,
    name TEXT,
    image TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Trigger to sync with auth.users
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.users (id, email, name, image)
    VALUES (NEW.id, NEW.email, NEW.raw_user_meta_data->>'name', NEW.raw_user_meta_data->>'avatar_url')
    ON CONFLICT (id) DO NOTHING;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Update updated_at trigger
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_users_updated_at
    BEFORE UPDATE ON public.users
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================================
-- REFERENCE DATA
-- ============================================================

CREATE TABLE public.airports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    iata_code CHAR(3) UNIQUE NOT NULL,
    icao_code CHAR(4) UNIQUE,
    name TEXT NOT NULL,
    city TEXT NOT NULL,
    country TEXT NOT NULL,
    timezone TEXT NOT NULL,
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_airports_iata_code ON public.airports(iata_code);
CREATE INDEX idx_airports_city ON public.airports(city);
CREATE INDEX idx_airports_country ON public.airports(country);

CREATE TRIGGER update_airports_updated_at
    BEFORE UPDATE ON public.airports
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE public.providers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT UNIQUE NOT NULL,
    display_name TEXT NOT NULL,
    base_url TEXT,
    access_method TEXT NOT NULL, -- 'api', 'feed', 'manual'
    auth_config JSONB,
    freshness TEXT,
    coverage TEXT,
    health provider_health NOT NULL DEFAULT 'unknown',
    last_checked TIMESTAMPTZ,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER update_providers_updated_at
    BEFORE UPDATE ON public.providers
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================================
-- ROUTE & SEARCH CRITERIA
-- ============================================================

CREATE TABLE public.routes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    origin_id UUID NOT NULL REFERENCES public.airports(id) ON DELETE RESTRICT,
    destination_id UUID NOT NULL REFERENCES public.airports(id) ON DELETE RESTRICT,
    cabin cabin_class NOT NULL,
    trip_type trip_type NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (origin_id, destination_id, cabin, trip_type)
);

CREATE INDEX idx_routes_origin_id ON public.routes(origin_id);
CREATE INDEX idx_routes_destination_id ON public.routes(destination_id);

CREATE TABLE public.search_criteria (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
    origin_id UUID NOT NULL REFERENCES public.airports(id) ON DELETE RESTRICT,
    destination_id UUID NOT NULL REFERENCES public.airports(id) ON DELETE RESTRICT,
    departure_date DATE NOT NULL,
    return_date DATE,
    trip_type trip_type NOT NULL,
    passengers INTEGER NOT NULL,
    cabin cabin_class NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_search_criteria_user_id ON public.search_criteria(user_id);
CREATE INDEX idx_search_criteria_origin_dest_date ON public.search_criteria(origin_id, destination_id, departure_date);

-- ============================================================
-- FARE OBSERVATIONS
-- ============================================================

CREATE TABLE public.fare_observations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    route_id UUID NOT NULL REFERENCES public.routes(id) ON DELETE CASCADE,
    provider_id UUID NOT NULL REFERENCES public.providers(id) ON DELETE RESTRICT,
    departure_date DATE NOT NULL,
    return_date DATE,
    trip_type trip_type NOT NULL,
    passengers INTEGER NOT NULL,
    cabin cabin_class NOT NULL,
    observed_price NUMERIC(12,2) NOT NULL,
    currency CHAR(3) NOT NULL DEFAULT 'USD',
    observed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    source_type observation_source_type NOT NULL DEFAULT 'demo',
    collection_status collection_status NOT NULL DEFAULT 'completed',
    
    -- Flight details
    airline_code TEXT,
    airline_name TEXT,
    flight_numbers TEXT[],
    departure_times TEXT[],
    arrival_times TEXT[],
    duration_minutes INTEGER[],
    stops INTEGER[],
    baggage TEXT,
    fare_conditions TEXT,
    fare_class TEXT,
    
    -- Quality / provenance
    sample_size INTEGER,
    confidence_score DOUBLE PRECISION,
    raw_data JSONB,
    notes TEXT
);

CREATE INDEX idx_fare_observations_route_date ON public.fare_observations(route_id, departure_date);
CREATE INDEX idx_fare_observations_provider_observed ON public.fare_observations(provider_id, observed_at);
CREATE INDEX idx_fare_observations_source_type ON public.fare_observations(source_type);
CREATE INDEX idx_fare_observations_observed_at ON public.fare_observations(observed_at);

-- ============================================================
-- USER FEATURES
-- ============================================================

CREATE TABLE public.watchlist_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    route_id UUID NOT NULL REFERENCES public.routes(id) ON DELETE CASCADE,
    label TEXT,
    notify_on_change BOOLEAN NOT NULL DEFAULT FALSE,
    display_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, route_id)
);

CREATE INDEX idx_watchlist_user_id ON public.watchlist_items(user_id);

CREATE TRIGGER update_watchlist_updated_at
    BEFORE UPDATE ON public.watchlist_items
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE public.price_alerts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    route_id UUID NOT NULL REFERENCES public.routes(id) ON DELETE CASCADE,
    target_price NUMERIC(12,2) NOT NULL,
    currency CHAR(3) NOT NULL DEFAULT 'USD',
    status alert_status NOT NULL DEFAULT 'active',
    notification_channels notification_channel[] NOT NULL DEFAULT ARRAY['in_app']::notification_channel[],
    notify_below BOOLEAN NOT NULL DEFAULT TRUE,
    last_evaluated_at TIMESTAMPTZ,
    last_triggered_at TIMESTAMPTZ,
    trigger_count INTEGER NOT NULL DEFAULT 0,
    expires_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_price_alerts_user_id ON public.price_alerts(user_id);
CREATE INDEX idx_price_alerts_route_id ON public.price_alerts(route_id);
CREATE INDEX idx_price_alerts_status ON public.price_alerts(status);
CREATE INDEX idx_price_alerts_expires_at ON public.price_alerts(expires_at);

CREATE TRIGGER update_price_alerts_updated_at
    BEFORE UPDATE ON public.price_alerts
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE public.user_preferences (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID UNIQUE NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    default_cabin cabin_class NOT NULL DEFAULT 'economy',
    default_passengers INTEGER NOT NULL DEFAULT 1,
    default_trip_type trip_type NOT NULL DEFAULT 'round_trip',
    currency CHAR(3) NOT NULL DEFAULT 'USD',
    timezone TEXT NOT NULL DEFAULT 'UTC',
    email_notifications BOOLEAN NOT NULL DEFAULT TRUE,
    push_notifications BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER update_user_preferences_updated_at
    BEFORE UPDATE ON public.user_preferences
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================================
-- AUDIT / LOGGING
-- ============================================================

CREATE TABLE public.audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
    action TEXT NOT NULL,
    entity TEXT NOT NULL,
    entity_id UUID,
    old_data JSONB,
    new_data JSONB,
    ip_address TEXT,
    user_agent TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_audit_logs_user_id ON public.audit_logs(user_id);
CREATE INDEX idx_audit_logs_entity ON public.audit_logs(entity, entity_id);
CREATE INDEX idx_audit_logs_created_at ON public.audit_logs(created_at);

-- ============================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================

-- Enable RLS on all tables
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.airports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.providers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.routes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.search_criteria ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fare_observations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.watchlist_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.price_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Public read access for reference data
CREATE POLICY "Public read airports" ON public.airports FOR SELECT USING (is_active = TRUE);
CREATE POLICY "Public read providers" ON public.providers FOR SELECT USING (is_active = TRUE);
CREATE POLICY "Public read routes" ON public.routes FOR SELECT USING (TRUE);

-- Users can only access their own data
CREATE POLICY "Users can read own data" ON public.users FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own data" ON public.users FOR UPDATE USING (auth.uid() = id);

-- Search criteria - users can read/write their own
CREATE POLICY "Users can read own search criteria" ON public.search_criteria FOR SELECT USING (auth.uid() = user_id OR user_id IS NULL);
CREATE POLICY "Users can insert own search criteria" ON public.search_criteria FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own search criteria" ON public.search_criteria FOR UPDATE USING (auth.uid() = user_id);

-- Fare observations - public read for demo, authenticated for live
CREATE POLICY "Public read demo observations" ON public.fare_observations FOR SELECT USING (source_type = 'demo');
CREATE POLICY "Authenticated read live observations" ON public.fare_observations FOR SELECT USING (auth.uid() IS NOT NULL AND source_type = 'live');

-- Watchlist - user owns their items
CREATE POLICY "Users can read own watchlist" ON public.watchlist_items FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own watchlist" ON public.watchlist_items FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own watchlist" ON public.watchlist_items FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own watchlist" ON public.watchlist_items FOR DELETE USING (auth.uid() = user_id);

-- Price alerts - user owns their alerts
CREATE POLICY "Users can read own alerts" ON public.price_alerts FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own alerts" ON public.price_alerts FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own alerts" ON public.price_alerts FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own alerts" ON public.price_alerts FOR DELETE USING (auth.uid() = user_id);

-- System can read active alerts for evaluation
CREATE POLICY "System can read active alerts" ON public.price_alerts FOR SELECT USING (status = 'active' AND (expires_at IS NULL OR expires_at > NOW()));

-- User preferences - user owns their preferences
CREATE POLICY "Users can read own preferences" ON public.user_preferences FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can upsert own preferences" ON public.user_preferences FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own preferences" ON public.user_preferences FOR UPDATE USING (auth.uid() = user_id);

-- Audit logs - users can read their own, system can insert
CREATE POLICY "Users can read own audit logs" ON public.audit_logs FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "System can insert audit logs" ON public.audit_logs FOR INSERT WITH CHECK (TRUE);

-- ============================================================
-- SEED DATA
-- ============================================================

-- Insert airports
INSERT INTO public.airports (iata_code, icao_code, name, city, country, timezone, latitude, longitude) VALUES
('JFK', 'KJFK', 'John F. Kennedy International Airport', 'New York', 'US', 'America/New_York', 40.6413, -73.7781),
('LIS', 'LPPT', 'Humberto Delgado Airport', 'Lisbon', 'PT', 'Europe/Lisbon', 38.7742, -9.1342),
('LHR', 'EGLL', 'Heathrow Airport', 'London', 'GB', 'Europe/London', 51.4700, -0.4543),
('DEL', 'VIDP', 'Indira Gandhi International Airport', 'Delhi', 'IN', 'Asia/Kolkata', 28.5562, 77.1000),
('BOM', 'VABB', 'Chhatrapati Shivaji Maharaj International Airport', 'Mumbai', 'IN', 'Asia/Kolkata', 19.0896, 72.8656),
('BLR', 'VOBL', 'Kempegowda International Airport', 'Bengaluru', 'IN', 'Asia/Kolkata', 13.1979, 77.7063),
('HYD', 'VOHS', 'Rajiv Gandhi International Airport', 'Hyderabad', 'IN', 'Asia/Kolkata', 17.2403, 78.4294),
('SFO', 'KSFO', 'San Francisco International Airport', 'San Francisco', 'US', 'America/Los_Angeles', 37.6213, -122.3790),
('NRT', 'RJAA', 'Narita International Airport', 'Tokyo', 'JP', 'Asia/Tokyo', 35.7720, 140.3929),
('CDG', 'LFPG', 'Charles de Gaulle Airport', 'Paris', 'FR', 'Europe/Paris', 49.0097, 2.5479),
('DUB', 'EIDW', 'Dublin Airport', 'Dublin', 'IE', 'Europe/Dublin', 53.4213, -6.2701),
('BOS', 'KBOS', 'Logan International Airport', 'Boston', 'US', 'America/New_York', 42.3656, -71.0096),
('MIA', 'KMIA', 'Miami International Airport', 'Miami', 'US', 'America/New_York', 25.7933, -80.2906),
('FRA', 'EDDF', 'Frankfurt Airport', 'Frankfurt', 'DE', 'Europe/Berlin', 50.0379, 8.5622)
ON CONFLICT (iata_code) DO NOTHING;

-- Insert providers
INSERT INTO public.providers (name, display_name, access_method, freshness, coverage, health, is_active) VALUES
('airdex-demo', 'AIRDEX Demo Provider', 'demo', 'on-demand', 'sample-routes', 'healthy', TRUE),
('airdex-live-placeholder', 'AIRDEX Live Provider (Not Configured)', 'api', 'daily', 'global', 'unknown', FALSE)
ON CONFLICT (name) DO NOTHING;

-- Get airport IDs for routes
DO $$
DECLARE
    jfk_id UUID;
    lis_id UUID;
    lhr_id UUID;
    del_id UUID;
    bom_id UUID;
    blr_id UUID;
    hyd_id UUID;
    sfo_id UUID;
    nrt_id UUID;
    cdg_id UUID;
    dub_id UUID;
    bos_id UUID;
    mia_id UUID;
    fra_id UUID;
BEGIN
    SELECT id INTO jfk_id FROM public.airports WHERE iata_code = 'JFK';
    SELECT id INTO lis_id FROM public.airports WHERE iata_code = 'LIS';
    SELECT id INTO lhr_id FROM public.airports WHERE iata_code = 'LHR';
    SELECT id INTO del_id FROM public.airports WHERE iata_code = 'DEL';
    SELECT id INTO bom_id FROM public.airports WHERE iata_code = 'BOM';
    SELECT id INTO blr_id FROM public.airports WHERE iata_code = 'BLR';
    SELECT id INTO hyd_id FROM public.airports WHERE iata_code = 'HYD';
    SELECT id INTO sfo_id FROM public.airports WHERE iata_code = 'SFO';
    SELECT id INTO nrt_id FROM public.airports WHERE iata_code = 'NRT';
    SELECT id INTO cdg_id FROM public.airports WHERE iata_code = 'CDG';
    SELECT id INTO dub_id FROM public.airports WHERE iata_code = 'DUB';
    SELECT id INTO bos_id FROM public.airports WHERE iata_code = 'BOS';
    SELECT id INTO mia_id FROM public.airports WHERE iata_code = 'MIA';
    SELECT id INTO fra_id FROM public.airports WHERE iata_code = 'FRA';

    -- Insert routes
    INSERT INTO public.routes (origin_id, destination_id, cabin, trip_type) VALUES
    (jfk_id, lis_id, 'economy', 'round_trip'),
    (lhr_id, jfk_id, 'economy', 'round_trip'),
    (del_id, bom_id, 'economy', 'round_trip'),
    (sfo_id, nrt_id, 'economy', 'round_trip'),
    (cdg_id, dub_id, 'economy', 'round_trip'),
    (bos_id, mia_id, 'economy', 'round_trip'),
    (fra_id, dub_id, 'economy', 'round_trip')
    ON CONFLICT (origin_id, destination_id, cabin, trip_type) DO NOTHING;
END $$;

-- Insert demo fare observations
DO $$
DECLARE
    route_jfk_lis UUID;
    route_lhr_jfk UUID;
    route_del_bom UUID;
    route_sfo_nrt UUID;
    route_cdg_dub UUID;
    route_bos_mia UUID;
    route_fra_dub UUID;
    demo_provider_id UUID;
BEGIN
    SELECT id INTO route_jfk_lis FROM public.routes WHERE origin_id = (SELECT id FROM public.airports WHERE iata_code = 'JFK') AND destination_id = (SELECT id FROM public.airports WHERE iata_code = 'LIS') AND cabin = 'economy' AND trip_type = 'round_trip';
    SELECT id INTO route_lhr_jfk FROM public.routes WHERE origin_id = (SELECT id FROM public.airports WHERE iata_code = 'LHR') AND destination_id = (SELECT id FROM public.airports WHERE iata_code = 'JFK') AND cabin = 'economy' AND trip_type = 'round_trip';
    SELECT id INTO route_del_bom FROM public.routes WHERE origin_id = (SELECT id FROM public.airports WHERE iata_code = 'DEL') AND destination_id = (SELECT id FROM public.airports WHERE iata_code = 'BOM') AND cabin = 'economy' AND trip_type = 'round_trip';
    SELECT id INTO route_sfo_nrt FROM public.routes WHERE origin_id = (SELECT id FROM public.airports WHERE iata_code = 'SFO') AND destination_id = (SELECT id FROM public.airports WHERE iata_code = 'NRT') AND cabin = 'economy' AND trip_type = 'round_trip';
    SELECT id INTO route_cdg_dub FROM public.routes WHERE origin_id = (SELECT id FROM public.airports WHERE iata_code = 'CDG') AND destination_id = (SELECT id FROM public.airports WHERE iata_code = 'DUB') AND cabin = 'economy' AND trip_type = 'round_trip';
    SELECT id INTO route_bos_mia FROM public.routes WHERE origin_id = (SELECT id FROM public.airports WHERE iata_code = 'BOS') AND destination_id = (SELECT id FROM public.airports WHERE iata_code = 'MIA') AND cabin = 'economy' AND trip_type = 'round_trip';
    SELECT id INTO route_fra_dub FROM public.routes WHERE origin_id = (SELECT id FROM public.airports WHERE iata_code = 'FRA') AND destination_id = (SELECT id FROM public.airports WHERE iata_code = 'DUB') AND cabin = 'economy' AND trip_type = 'round_trip';
    SELECT id INTO demo_provider_id FROM public.providers WHERE name = 'airdex-demo';

    INSERT INTO public.fare_observations (route_id, provider_id, departure_date, return_date, trip_type, passengers, cabin, observed_price, currency, observed_at, source_type, collection_status, airline_code, airline_name, flight_numbers, departure_times, arrival_times, duration_minutes, stops, baggage, fare_conditions, fare_class, sample_size, confidence_score, raw_data, notes) VALUES
    -- JFK-LIS: below usual
    (route_jfk_lis, demo_provider_id, '2027-03-14', '2027-03-21', 'round_trip', 1, 'economy', 588, 'USD', '2026-11-01T09:20:00Z', 'demo', 'completed', 'TP', 'TAP Air Portugal', ARRAY['TP213', 'TP214'], ARRAY['2027-03-14T22:30:00Z', '2027-03-21T11:15:00Z'], ARRAY['2027-03-15T09:45:00Z', '2027-03-21T14:30:00Z'], ARRAY[435, 375], ARRAY[0, 0], '1 carry-on · 1 checked bag', 'Changes allowed for a fee · non-refundable', 'Y', 64, 0.85, '{"demo": true, "source": "seeded"}', 'Seeded demo observation for Phase 4 preview'),
    -- LHR-JFK: typical
    (route_lhr_jfk, demo_provider_id, '2027-03-18', '2027-03-25', 'round_trip', 1, 'economy', 806, 'USD', '2026-11-01T09:20:00Z', 'demo', 'completed', 'BA', 'British Airways', ARRAY['BA177', 'BA178'], ARRAY['2027-03-18T13:25:00Z', '2027-03-25T18:10:00Z'], ARRAY['2027-03-18T16:40:00Z', '2027-03-26T05:55:00Z'], ARRAY[435, 405], ARRAY[0, 0], '1 carry-on · 2 checked bags', 'Non-refundable · seat selection extra', 'Y', 52, 0.78, '{"demo": true, "source": "seeded"}', 'Seeded demo observation for Phase 4 preview'),
    -- DEL-BOM: below usual (domestic)
    (route_del_bom, demo_provider_id, '2027-03-14', '2027-03-21', 'round_trip', 1, 'economy', 108, 'USD', '2026-11-01T09:20:00Z', 'demo', 'completed', 'AI', 'Air India', ARRAY['AI101', 'AI102'], ARRAY['2027-03-14T06:15:00Z', '2027-03-21T09:30:00Z'], ARRAY['2027-03-14T08:30:00Z', '2027-03-21T11:45:00Z'], ARRAY[135, 135], ARRAY[0, 0], '1 carry-on · 1 checked bag', 'Refundable with a fee · changes allowed', 'Y', 47, 0.72, '{"demo": true, "source": "seeded"}', 'Seeded demo observation for Phase 4 preview'),
    -- SFO-NRT: above usual
    (route_sfo_nrt, demo_provider_id, '2027-04-05', '2027-04-12', 'round_trip', 1, 'economy', 1210, 'USD', '2026-11-01T09:20:00Z', 'demo', 'completed', 'UA', 'United Airlines', ARRAY['UA32', 'UA33'], ARRAY['2027-04-05T16:55:00Z', '2027-04-12T17:30:00Z'], ARRAY['2027-04-06T20:20:00Z', '2027-04-13T15:10:00Z'], ARRAY[625, 580], ARRAY[0, 0], '1 carry-on · 2 checked bags', 'Non-refundable · standard seat included', 'Y', 39, 0.68, '{"demo": true, "source": "seeded"}', 'Seeded demo observation for Phase 4 preview'),
    -- CDG-DUB: typical
    (route_cdg_dub, demo_provider_id, '2027-03-21', '2027-03-28', 'round_trip', 1, 'economy', 232, 'USD', '2026-11-01T09:20:00Z', 'demo', 'completed', 'AF', 'Air France', ARRAY['AF1534', 'AF1535'], ARRAY['2027-03-21T08:20:00Z', '2027-03-28T10:10:00Z'], ARRAY['2027-03-21T09:40:00Z', '2027-03-28T11:30:00Z'], ARRAY[80, 80], ARRAY[0, 0], '1 carry-on · 1 checked bag', 'Changes allowed for a fee · non-refundable', 'Y', 31, 0.62, '{"demo": true, "source": "seeded"}', 'Seeded demo observation for Phase 4 preview'),
    -- BOS-MIA: stale
    (route_bos_mia, demo_provider_id, '2027-03-15', '2027-03-22', 'round_trip', 1, 'economy', 312, 'USD', '2026-10-27T09:20:00Z', 'demo', 'completed', 'B6', 'JetBlue', ARRAY['B61117', 'B61118'], ARRAY['2027-03-15T14:00:00Z', '2027-03-22T16:30:00Z'], ARRAY['2027-03-15T17:45:00Z', '2027-03-22T20:15:00Z'], ARRAY[225, 225], ARRAY[0, 0], '1 carry-on · 1 checked bag', 'Non-refundable · seat selection extra', 'Y', 18, 0.45, '{"demo": true, "source": "seeded"}', 'Seeded demo observation for Phase 4 preview'),
    -- FRA-DUB: stale
    (route_fra_dub, demo_provider_id, '2027-03-20', '2027-03-27', 'round_trip', 1, 'economy', 289, 'USD', '2026-10-27T09:20:00Z', 'demo', 'completed', 'LH', 'Lufthansa', ARRAY['LH902', 'LH903'], ARRAY['2027-03-20T09:10:00Z', '2027-03-27T11:40:00Z'], ARRAY['2027-03-20T12:20:00Z', '2027-03-27T12:55:00Z'], ARRAY[190, 135], ARRAY[0, 0], '1 carry-on · 1 checked bag', 'Refundable with a fee · changes allowed', 'Y', 22, 0.52, '{"demo": true, "source": "seeded"}', 'Seeded demo observation for Phase 4 preview')
    ON CONFLICT DO NOTHING;
END $$;
