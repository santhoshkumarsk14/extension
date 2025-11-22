-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create profiles table
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  display_name TEXT,
  timezone TEXT DEFAULT 'UTC',
  plan TEXT DEFAULT 'free' CHECK (plan IN ('free', 'pro')),
  stripe_customer_id TEXT,
  stripe_subscription_id TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS on profiles
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Policy: Users can only access their own profile
CREATE POLICY "Users can view own profile" ON profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON profiles
  FOR UPDATE USING (auth.uid() = id);

-- Create devices table
CREATE TABLE devices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  device_name TEXT NOT NULL,
  browser TEXT NOT NULL,
  last_sync_at TIMESTAMPTZ,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS on devices
ALTER TABLE devices ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own devices" ON devices
  FOR ALL USING (auth.uid() = user_id);

-- Create activity_logs table
CREATE TABLE activity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  device_id UUID REFERENCES devices(id) ON DELETE SET NULL,

  -- Core tracking data
  url TEXT NOT NULL,
  domain TEXT NOT NULL,
  page_title TEXT,

  -- Time tracking
  started_at TIMESTAMPTZ NOT NULL,
  ended_at TIMESTAMPTZ NOT NULL,
  duration_seconds INTEGER NOT NULL,
  active_seconds INTEGER NOT NULL,
  idle_seconds INTEGER DEFAULT 0,

  -- Engagement metrics
  scroll_depth_percent INTEGER DEFAULT 0,
  tab_switches_during INTEGER DEFAULT 0,

  -- Classification
  category TEXT,
  usefulness_score INTEGER CHECK (usefulness_score >= 0 AND usefulness_score <= 100),

  -- Metadata
  date DATE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_activity_user_date ON activity_logs(user_id, date);
CREATE INDEX idx_activity_domain ON activity_logs(domain);

-- Enable RLS on activity_logs
ALTER TABLE activity_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own activities" ON activity_logs
  FOR ALL USING (auth.uid() = user_id);

-- Create daily_reports table
CREATE TABLE daily_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  report_date DATE NOT NULL,

  -- Scores
  usefulness_score INTEGER CHECK (usefulness_score >= 0 AND usefulness_score <= 100),
  focus_score INTEGER CHECK (focus_score >= 0 AND focus_score <= 100),
  context_switch_score INTEGER CHECK (context_switch_score >= 0 AND context_switch_score <= 100),
  burnout_risk_score INTEGER CHECK (burnout_risk_score >= 0 AND burnout_risk_score <= 100),

  -- Stats
  total_tracked_seconds INTEGER DEFAULT 0,
  productive_seconds INTEGER DEFAULT 0,
  distracted_seconds INTEGER DEFAULT 0,
  deep_work_sessions INTEGER DEFAULT 0,
  total_tab_switches INTEGER DEFAULT 0,

  -- AI Generated Content
  ai_summary TEXT,
  ai_top_useful JSONB,        -- [{domain, duration, category}]
  ai_top_wasted JSONB,        -- [{domain, duration, category}]
  ai_deep_work_periods JSONB, -- [{start, end, duration, domain}]
  ai_distraction_timeline JSONB, -- [{time, domain, duration, reason}]
  ai_tomorrow_plan JSONB,     -- [string, string, string]
  ai_optimal_focus_window TEXT,

  -- Metadata
  generated_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),

  UNIQUE(user_id, report_date)
);

-- Enable RLS on daily_reports
ALTER TABLE daily_reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own reports" ON daily_reports
  FOR SELECT USING (auth.uid() = user_id);

-- Create domain_categories table
CREATE TABLE domain_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  domain TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL,
  default_usefulness INTEGER DEFAULT 50,
  is_user_override BOOLEAN DEFAULT false,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Seed with common domains
INSERT INTO domain_categories (domain, category, default_usefulness) VALUES
  ('github.com', 'development', 90),
  ('stackoverflow.com', 'development', 85),
  ('docs.google.com', 'productivity', 80),
  ('notion.so', 'productivity', 80),
  ('youtube.com', 'entertainment', 30),
  ('twitter.com', 'social', 20),
  ('x.com', 'social', 20),
  ('reddit.com', 'social', 25),
  ('facebook.com', 'social', 15),
  ('instagram.com', 'social', 15),
  ('netflix.com', 'entertainment', 10),
  ('linkedin.com', 'professional', 60),
  ('medium.com', 'learning', 70),
  ('udemy.com', 'learning', 85),
  ('coursera.org', 'learning', 85);

-- Create user_settings table
CREATE TABLE user_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE UNIQUE,

  -- Privacy
  local_only_mode BOOLEAN DEFAULT false,
  sync_enabled BOOLEAN DEFAULT true,

  -- Tracking
  track_incognito BOOLEAN DEFAULT false,
  idle_timeout_seconds INTEGER DEFAULT 120,

  -- Work hours
  work_hours_enabled BOOLEAN DEFAULT false,
  work_start_time TIME DEFAULT '09:00',
  work_end_time TIME DEFAULT '17:00',
  work_days INTEGER[] DEFAULT '{1,2,3,4,5}', -- Mon-Fri

  -- Notifications
  daily_report_notification BOOLEAN DEFAULT true,
  focus_nudges_enabled BOOLEAN DEFAULT false,

  -- Data
  data_retention_days INTEGER DEFAULT 90,
  ignored_domains TEXT[] DEFAULT '{}',
  sync_frequency_minutes INTEGER DEFAULT 5,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS on user_settings
ALTER TABLE user_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own settings" ON user_settings
  FOR ALL USING (auth.uid() = user_id);

-- Function to handle new user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email)
  VALUES (NEW.id, NEW.email);

  INSERT INTO public.user_settings (user_id)
  VALUES (NEW.id);

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to automatically create profile and settings on signup
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();