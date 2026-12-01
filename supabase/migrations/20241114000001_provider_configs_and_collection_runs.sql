-- Phase 5: Provider configurations, collection runs, and monitoring tables

-- ============================================================
-- PROVIDER CONFIGURATIONS
-- ============================================================

CREATE TABLE public.provider_configs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT UNIQUE NOT NULL,
    display_name TEXT NOT NULL,
    base_url TEXT NOT NULL,
    access_method TEXT NOT NULL, -- 'api', 'feed', 'manual'
    auth_config JSONB,
    headers JSONB,
    rate_limit JSONB, -- { requestsPerMinute, requestsPerDay }
    enabled BOOLEAN NOT NULL DEFAULT TRUE,
    supported_types TEXT[] NOT NULL,
    supported_cabins TEXT[],
    supported_trip_types TEXT[],
    supported_currencies TEXT[],
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER update_provider_configs_updated_at
    BEFORE UPDATE ON public.provider_configs
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================================
-- COLLECTION RUNS
-- ============================================================

CREATE TABLE public.collection_runs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    provider_name TEXT NOT NULL,
    provider_type TEXT NOT NULL,
    started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ,
    status TEXT NOT NULL DEFAULT 'pending', -- 'pending', 'running', 'completed', 'failed', 'partial'
    records_collected INTEGER NOT NULL DEFAULT 0,
    records_rejected INTEGER NOT NULL DEFAULT 0,
    records_skipped INTEGER NOT NULL DEFAULT 0,
    error TEXT,
    metadata JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_collection_runs_provider ON public.collection_runs(provider_name, provider_type);
CREATE INDEX idx_collection_runs_status ON public.collection_runs(status);
CREATE INDEX idx_collection_runs_started ON public.collection_runs(started_at);

-- ============================================================
-- SOURCE MONITORING
-- ============================================================

CREATE TABLE public.source_monitoring (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    provider_name TEXT NOT NULL,
    provider_type TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'unknown', -- 'healthy', 'degraded', 'down', 'unknown', 'mock', 'unverified'
    last_successful_collection TIMESTAMPTZ,
    last_attempted_collection TIMESTAMPTZ,
    records_collected_last_run INTEGER DEFAULT 0,
    records_rejected_last_run INTEGER DEFAULT 0,
    records_skipped_last_run INTEGER DEFAULT 0,
    recent_errors JSONB, -- Array of recent errors
    avg_latency_ms NUMERIC,
    uptime_percentage NUMERIC(5,2), -- percentage over last 7 days
    data_freshness_hours NUMERIC, -- hours since last successful observation
    coverage_routes INTEGER DEFAULT 0,
    coverage_airports INTEGER DEFAULT 0,
    is_live BOOLEAN DEFAULT FALSE,
    is_configured BOOLEAN DEFAULT FALSE,
    last_checked TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX idx_source_monitoring_provider ON public.source_monitoring(provider_name, provider_type);

CREATE TRIGGER update_source_monitoring_updated_at
    BEFORE UPDATE ON public.source_monitoring
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================================
-- RLS POLICIES
-- ============================================================

ALTER TABLE public.provider_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.collection_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.source_monitoring ENABLE ROW LEVEL SECURITY;

-- Public read for active provider configs
CREATE POLICY "Public read active providers" ON public.provider_configs 
    FOR SELECT USING (enabled = TRUE);

-- Authenticated users can read collection runs
CREATE POLICY "Authenticated read collection runs" ON public.collection_runs 
    FOR SELECT USING (auth.uid() IS NOT NULL);

-- System can insert/update collection runs
CREATE POLICY "System write collection runs" ON public.collection_runs 
    FOR INSERT WITH CHECK (TRUE);
CREATE POLICY "System update collection runs" ON public.collection_runs 
    FOR UPDATE USING (TRUE);

-- Authenticated users can read source monitoring
CREATE POLICY "Authenticated read source monitoring" ON public.source_monitoring 
    FOR SELECT USING (auth.uid() IS NOT NULL);

-- System can write source monitoring
CREATE POLICY "System write source monitoring" ON public.source_monitoring 
    FOR INSERT WITH CHECK (TRUE);
CREATE POLICY "System update source monitoring" ON public.source_monitoring 
    FOR UPDATE USING (TRUE);

-- ============================================================
-- SEED DATA
-- ============================================================

INSERT INTO public.provider_configs (name, display_name, base_url, access_method, auth_config, headers, rate_limit, enabled, supported_types, supported_cabins, supported_trip_types, supported_currencies) VALUES
('skyscanner', 'Skyscanner', 'https://www.skyscanner.co.in', 'api', '{}', '{"Accept": "application/json", "User-Agent": "AIRDEX/1.0 (+https://airdex.app)"}', '{"requestsPerMinute": 30, "requestsPerDay": 1000}', TRUE, ARRAY['autosuggest'], ARRAY['economy', 'premium_economy', 'business', 'first'], ARRAY['round_trip', 'one_way'], ARRAY['USD', 'INR', 'EUR', 'GBP']),
('easemytrip', 'EaseMyTrip', 'https://flightservice-node.easemytrip.com', 'api', '{}', '{"Accept": "application/json", "Content-Type": "application/json", "User-Agent": "AIRDEX/1.0 (+https://airdex.app)"}', '{"requestsPerMinute": 20, "requestsPerDay": 500}', TRUE, ARRAY['flight_availability', 'fare_calendar'], ARRAY['economy', 'premium_economy', 'business', 'first'], ARRAY['round_trip', 'one_way'], ARRAY['INR', 'USD']),
('ixigo', 'ixigo', 'https://www.ixigo.com', 'api', '{}', '{"Accept": "application/json", "Content-Type": "application/json", "User-Agent": "AIRDEX/1.0 (+https://airdex.app)"}', '{"requestsPerMinute": 15, "requestsPerDay": 300}', TRUE, ARRAY['route_graph'], ARRAY['economy', 'premium_economy', 'business', 'first'], ARRAY['round_trip', 'one_way'], ARRAY['INR', 'USD'])
ON CONFLICT (name) DO NOTHING;

-- Initialize source monitoring
INSERT INTO public.source_monitoring (provider_name, provider_type, status, is_configured, is_live, last_checked)
SELECT name, supported_types[1], 'unverified', TRUE, FALSE, NOW()
FROM public.provider_configs
WHERE enabled = TRUE
ON CONFLICT (provider_name, provider_type) DO NOTHING;