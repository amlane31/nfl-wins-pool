-- ============================================================
-- NFL Wins Pool — Supabase Schema
-- Run this in Supabase SQL Editor (Dashboard → SQL Editor → New Query)
-- ============================================================

-- Pools table
CREATE TABLE pools (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  join_code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL DEFAULT 'NFL Wins Pool',
  phase TEXT NOT NULL DEFAULT 'lobby' CHECK (phase IN ('lobby', 'drafting', 'tracking')),
  commissioner_name TEXT NOT NULL,
  draft_order TEXT[] DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Players in a pool
CREATE TABLE players (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  pool_id UUID REFERENCES pools(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  pin_hash TEXT NOT NULL, -- we store a simple hash of the 4-digit PIN
  slot INTEGER, -- assigned after draft order randomization (1-10)
  joined_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(pool_id, name)
);

-- Draft picks
CREATE TABLE draft_picks (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  pool_id UUID REFERENCES pools(id) ON DELETE CASCADE NOT NULL,
  overall_pick INTEGER NOT NULL, -- 1–30
  slot INTEGER NOT NULL, -- which draft slot (1–10)
  team_abbr TEXT NOT NULL,
  picked_by TEXT NOT NULL, -- player name
  picked_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(pool_id, overall_pick),
  UNIQUE(pool_id, team_abbr)
);

-- Team wins (updated throughout the season)
CREATE TABLE team_wins (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  pool_id UUID REFERENCES pools(id) ON DELETE CASCADE NOT NULL,
  team_abbr TEXT NOT NULL,
  wins INTEGER NOT NULL DEFAULT 0,
  losses INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(pool_id, team_abbr)
);

-- Indexes for performance
CREATE INDEX idx_players_pool ON players(pool_id);
CREATE INDEX idx_draft_picks_pool ON draft_picks(pool_id);
CREATE INDEX idx_team_wins_pool ON team_wins(pool_id);
CREATE INDEX idx_pools_join_code ON pools(join_code);

-- Enable Row Level Security
ALTER TABLE pools ENABLE ROW LEVEL SECURITY;
ALTER TABLE players ENABLE ROW LEVEL SECURITY;
ALTER TABLE draft_picks ENABLE ROW LEVEL SECURITY;
ALTER TABLE team_wins ENABLE ROW LEVEL SECURITY;

-- RLS Policies: Allow all operations via anon key (simple auth via PIN)
-- In a production app you'd use Supabase Auth, but for a friend group
-- the PIN system is simpler. These policies allow public access.
CREATE POLICY "Allow all on pools" ON pools FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all on players" ON players FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all on draft_picks" ON draft_picks FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all on team_wins" ON team_wins FOR ALL USING (true) WITH CHECK (true);

-- Enable realtime for live updates
ALTER PUBLICATION supabase_realtime ADD TABLE pools;
ALTER PUBLICATION supabase_realtime ADD TABLE players;
ALTER PUBLICATION supabase_realtime ADD TABLE draft_picks;
ALTER PUBLICATION supabase_realtime ADD TABLE team_wins;
