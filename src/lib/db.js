import { supabase } from './supabase';
import { hashPin, generateJoinCode, DRAFT_SEQUENCE } from './constants';

// ─── Pool Operations ───

export async function createPool(poolName, commissionerName, pin) {
  const joinCode = generateJoinCode();
  
  // Create pool
  const { data: pool, error: poolErr } = await supabase
    .from('pools')
    .insert({
      join_code: joinCode,
      name: poolName || 'NFL Wins Pool',
      commissioner_name: commissionerName,
    })
    .select()
    .single();
  
  if (poolErr) throw poolErr;

  // Add commissioner as first player
  const { error: playerErr } = await supabase
    .from('players')
    .insert({
      pool_id: pool.id,
      name: commissionerName,
      pin_hash: hashPin(pin),
    });

  if (playerErr) throw playerErr;
  return pool;
}

export async function getPoolByJoinCode(joinCode) {
  const { data, error } = await supabase
    .from('pools')
    .select('*')
    .eq('join_code', joinCode.toUpperCase().trim())
    .single();
  
  if (error) return null;
  return data;
}

export async function getPoolById(poolId) {
  const { data, error } = await supabase
    .from('pools')
    .select('*')
    .eq('id', poolId)
    .single();
  
  if (error) return null;
  return data;
}

// ─── Player Operations ───

export async function getPlayers(poolId) {
  const { data, error } = await supabase
    .from('players')
    .select('*')
    .eq('pool_id', poolId)
    .order('joined_at', { ascending: true });
  
  if (error) return [];
  return data;
}

export async function joinPool(poolId, name, pin) {
  const { data, error } = await supabase
    .from('players')
    .insert({
      pool_id: poolId,
      name: name.trim(),
      pin_hash: hashPin(pin),
    })
    .select()
    .single();
  
  if (error) throw error;
  return data;
}

export async function authenticatePlayer(poolId, name, pin) {
  const { data, error } = await supabase
    .from('players')
    .select('*')
    .eq('pool_id', poolId)
    .eq('name', name.trim())
    .eq('pin_hash', hashPin(pin))
    .single();
  
  if (error || !data) return null;
  return data;
}

// ─── Draft Operations ───

export async function lockDraftOrder(poolId, playerNames) {
  // Shuffle player names randomly
  const shuffled = [...playerNames].sort(() => Math.random() - 0.5);
  
  // Update pool phase and draft order
  const { error: poolErr } = await supabase
    .from('pools')
    .update({ phase: 'drafting', draft_order: shuffled })
    .eq('id', poolId);
  
  if (poolErr) throw poolErr;

  // Assign slot numbers to players
  for (let i = 0; i < shuffled.length; i++) {
    const { error } = await supabase
      .from('players')
      .update({ slot: i + 1 })
      .eq('pool_id', poolId)
      .eq('name', shuffled[i]);
    if (error) throw error;
  }

  return shuffled;
}

export async function getDraftPicks(poolId) {
  const { data, error } = await supabase
    .from('draft_picks')
    .select('*')
    .eq('pool_id', poolId)
    .order('overall_pick', { ascending: true });
  
  if (error) return [];
  return data;
}

export async function makeDraftPick(poolId, overallPick, slot, teamAbbr, playerName) {
  const { data, error } = await supabase
    .from('draft_picks')
    .insert({
      pool_id: poolId,
      overall_pick: overallPick,
      slot: slot,
      team_abbr: teamAbbr,
      picked_by: playerName,
    })
    .select()
    .single();
  
  if (error) throw error;
  return data;
}

// ─── Wins / Season Tracking ───

export async function getTeamWins(poolId) {
  const { data, error } = await supabase
    .from('team_wins')
    .select('*')
    .eq('pool_id', poolId);
  
  if (error) return [];
  return data;
}

export async function updateTeamWins(poolId, teamAbbr, wins, losses = 0) {
  const { data, error } = await supabase
    .from('team_wins')
    .upsert({
      pool_id: poolId,
      team_abbr: teamAbbr,
      wins,
      losses,
      updated_at: new Date().toISOString(),
    }, {
      onConflict: 'pool_id,team_abbr',
    })
    .select()
    .single();
  
  if (error) throw error;
  return data;
}

export async function bulkUpdateWins(poolId, winsMap) {
  // winsMap is { "KC": 12, "BUF": 11, ... }
  const upserts = Object.entries(winsMap).map(([teamAbbr, wins]) => ({
    pool_id: poolId,
    team_abbr: teamAbbr,
    wins: wins,
    losses: 0,
    updated_at: new Date().toISOString(),
  }));

  const { error } = await supabase
    .from('team_wins')
    .upsert(upserts, { onConflict: 'pool_id,team_abbr' });

  if (error) throw error;
}

export async function setPoolPhase(poolId, phase) {
  const { error } = await supabase
    .from('pools')
    .update({ phase })
    .eq('id', poolId);
  if (error) throw error;
}

// ─── ESPN Standings Fetcher ───

export async function fetchNFLStandings() {
  try {
    const res = await fetch(
      'https://site.api.espn.com/apis/v2/sports/football/nfl/standings?season=2025'
    );
    if (!res.ok) throw new Error('ESPN API error');
    const data = await res.json();
    
    const winsMap = {};
    // ESPN returns standings grouped by conference → division
    for (const group of data.children || []) {
      for (const division of group.children || []) {
        for (const entry of division.standings?.entries || []) {
          const abbr = entry.team?.abbreviation;
          if (!abbr) continue;
          const winsStr = entry.stats?.find(s => s.name === 'wins');
          const lossStr = entry.stats?.find(s => s.name === 'losses');
          winsMap[abbr] = {
            wins: winsStr ? parseInt(winsStr.value) : 0,
            losses: lossStr ? parseInt(lossStr.value) : 0,
          };
        }
      }
    }
    return winsMap;
  } catch (err) {
    console.error('Failed to fetch ESPN standings:', err);
    return null;
  }
}

// ─── Realtime Subscriptions ───

export function subscribeToPool(poolId, onUpdate) {
  const channel = supabase
    .channel(`pool-${poolId}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'pools', filter: `id=eq.${poolId}` }, onUpdate)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'players', filter: `pool_id=eq.${poolId}` }, onUpdate)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'draft_picks', filter: `pool_id=eq.${poolId}` }, onUpdate)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'team_wins', filter: `pool_id=eq.${poolId}` }, onUpdate)
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}
