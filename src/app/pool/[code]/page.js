'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  getPoolByJoinCode, getPlayers, joinPool, authenticatePlayer,
  lockDraftOrder, getDraftPicks, makeDraftPick, getTeamWins,
  bulkUpdateWins, updateTeamWins, setPoolPhase, subscribeToPool,
  fetchNFLStandings,
} from '@/lib/db';
import { NFL_TEAMS, PICK_ORDER, DRAFT_SEQUENCE, hashPin } from '@/lib/constants';

// ─── Shared UI Components ───

function Badge({ children, color = 'var(--accent)' }) {
  return (
    <span className="font-mono text-[11px] font-semibold px-2.5 py-0.5 rounded"
      style={{ background: color + '18', color }}>{children}</span>
  );
}

function Card({ children, className = '', glow = false, style = {} }) {
  return (
    <div className={`rounded-xl p-6 ${className}`}
      style={{
        background: 'var(--card)',
        border: `1px solid ${glow ? 'rgba(6,214,160,0.4)' : 'var(--border)'}`,
        boxShadow: glow ? '0 0 30px rgba(6,214,160,0.12)' : '0 4px 24px rgba(0,0,0,0.3)',
        ...style,
      }}>{children}</div>
  );
}

function Steps({ labels, current }) {
  return (
    <div className="flex items-center justify-center gap-0 my-7 flex-wrap">
      {labels.map((label, i) => (
        <div key={i} className="flex items-center">
          <div className="flex items-center gap-2" style={{ opacity: i <= current ? 1 : 0.3 }}>
            <div className="w-7 h-7 rounded-full flex items-center justify-center font-mono text-xs font-bold"
              style={{
                background: i < current ? 'var(--accent)' : i === current ? 'var(--accent-dim)' : 'transparent',
                border: `2px solid ${i <= current ? 'var(--accent)' : 'var(--text-dim)'}`,
                color: i < current ? '#000' : i === current ? 'var(--accent)' : 'var(--text-dim)',
              }}>{i < current ? '✓' : i + 1}</div>
            <span className="font-display text-sm tracking-[2px] uppercase"
              style={{ color: i <= current ? 'var(--text)' : 'var(--text-dim)' }}>{label}</span>
          </div>
          {i < labels.length - 1 && (
            <div className="w-10 h-0.5 mx-2" style={{ background: i < current ? 'var(--accent)' : 'var(--border)' }} />
          )}
        </div>
      ))}
    </div>
  );
}

// ─── Auth Gate ───
function AuthGate({ pool, players, onAuthenticated }) {
  const [mode, setMode] = useState('choose'); // choose | join | signin
  const [name, setName] = useState('');
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const isFull = players.length >= 10;

  const handleJoin = async () => {
    setError('');
    if (!name.trim() || pin.length !== 4) { setError('Enter a name and 4-digit PIN.'); return; }
    if (players.some(p => p.name.toLowerCase() === name.trim().toLowerCase())) {
      setError('That name is taken. Try signing in.'); return;
    }
    if (isFull) { setError('Pool is full!'); return; }
    setLoading(true);
    try {
      await joinPool(pool.id, name.trim(), pin);
      onAuthenticated(name.trim());
    } catch (err) {
      setError(err.message || 'Failed to join.');
    }
    setLoading(false);
  };

  const handleSignIn = async () => {
    setError('');
    if (!name.trim() || pin.length !== 4) { setError('Enter your name and PIN.'); return; }
    setLoading(true);
    const player = await authenticatePlayer(pool.id, name.trim(), pin);
    if (!player) { setError('Name + PIN don\'t match.'); setLoading(false); return; }
    onAuthenticated(player.name);
    setLoading(false);
  };

  return (
    <div className="max-w-md mx-auto mt-10 animate-in">
      <h2 className="font-display text-4xl tracking-[4px] uppercase text-center text-[--text] mb-1">{pool.name}</h2>
      <p className="font-body text-[--text-mid] text-center mb-8">{players.length}/10 players joined</p>

      {mode === 'choose' && (
        <div className="flex flex-col gap-4">
          {!isFull && (
            <button onClick={() => setMode('join')}
              className="w-full py-4 rounded-lg font-display text-lg tracking-[2px] uppercase text-black transition hover:scale-[1.02] active:scale-[0.98]"
              style={{ background: 'linear-gradient(135deg, var(--accent), #059669)' }}>
              Join as New Player
            </button>
          )}
          <button onClick={() => setMode('signin')}
            className="w-full py-4 rounded-lg font-display text-lg tracking-[2px] uppercase text-[--accent] border border-[--accent] hover:bg-[--accent-dim] transition active:scale-[0.98]">
            Sign In (Returning Player)
          </button>
        </div>
      )}

      {(mode === 'join' || mode === 'signin') && (
        <Card>
          <div className="flex flex-col gap-5">
            <div>
              <label className="font-body text-sm text-[--text-mid] block mb-2">Your Name</label>
              <input value={name} onChange={e => setName(e.target.value)} placeholder="Display name"
                className="w-full px-4 py-3 rounded-lg bg-[--bg] border border-[--border] text-[--text] font-body outline-none focus:border-[--accent] transition" />
            </div>
            <div>
              <label className="font-body text-sm text-[--text-mid] block mb-2">4-Digit PIN</label>
              <input value={pin} onChange={e => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                placeholder="••••" type="text" inputMode="numeric"
                className="w-full px-4 py-3 rounded-lg bg-[--bg] border border-[--border] text-[--text] font-mono text-center text-2xl tracking-[8px] outline-none focus:border-[--accent] transition" />
            </div>
            {error && <p className="font-body text-sm text-[--red]">{error}</p>}
            <button onClick={mode === 'join' ? handleJoin : handleSignIn} disabled={loading}
              className="w-full py-3.5 rounded-lg font-display text-base tracking-[2px] uppercase text-black disabled:opacity-40 transition hover:scale-[1.02] active:scale-[0.98]"
              style={{ background: 'linear-gradient(135deg, var(--accent), #059669)' }}>
              {loading ? 'Please wait…' : mode === 'join' ? 'Join Pool' : 'Sign In'}
            </button>
            <button onClick={() => { setMode('choose'); setError(''); }}
              className="font-body text-sm text-[--text-dim] hover:text-[--text-mid] transition mx-auto">
              ← Back
            </button>
          </div>
        </Card>
      )}
    </div>
  );
}

// ─── Lobby Phase ───
function LobbyView({ pool, players, currentUser, onRefresh }) {
  const isCommissioner = currentUser === pool.commissioner_name;
  const isFull = players.length >= 10;
  const [copied, setCopied] = useState(false);
  const [locking, setLocking] = useState(false);

  const copyCode = () => {
    const text = `Join my NFL Wins Pool "${pool.name}"!\n\nGo to: ${window.location.origin}/pool/${pool.join_code}\nJoin code: ${pool.join_code}\n\n${players.length}/10 spots filled`;
    navigator.clipboard?.writeText(text).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); });
  };

  const handleLock = async () => {
    if (!isFull) return;
    setLocking(true);
    try {
      await lockDraftOrder(pool.id, players.map(p => p.name));
      onRefresh();
    } catch (err) {
      alert('Failed to lock draft: ' + err.message);
    }
    setLocking(false);
  };

  return (
    <div className="max-w-lg mx-auto">
      <h2 className="font-display text-4xl tracking-[4px] uppercase text-center text-[--text] mb-1">{pool.name}</h2>
      <p className="font-body text-[--text-mid] text-center mb-8">Waiting for players — {players.length}/10</p>

      <Card glow className="text-center mb-6">
        <div className="font-display text-sm tracking-[2px] text-[--accent] uppercase mb-2">Join Code</div>
        <div className="font-mono text-3xl font-bold text-[--text] tracking-[6px] mb-4">{pool.join_code}</div>
        <p className="font-body text-sm text-[--text-mid] mb-4">
          Share this code or the direct link:<br/>
          <span className="font-mono text-xs text-[--accent]">{typeof window !== 'undefined' ? window.location.href : ''}</span>
        </p>
        <button onClick={copyCode}
          className="px-5 py-2 rounded-lg font-display text-sm tracking-[2px] uppercase text-[--accent] border border-[--accent] hover:bg-[--accent-dim] transition">
          {copied ? '✓ Copied!' : 'Copy Invite'}
        </button>
      </Card>

      <Card>
        <div className="font-display text-sm tracking-[2px] text-[--text-dim] uppercase mb-4">
          Players ({players.length}/10)
        </div>
        <div className="flex flex-col gap-2">
          {players.map((p, i) => (
            <div key={p.id} className="flex items-center gap-3 px-3.5 py-3 rounded-lg bg-[--bg] border border-[--border]">
              <div className="w-8 h-8 rounded-full flex items-center justify-center font-display text-sm text-white"
                style={{ background: `hsl(${i * 36}, 55%, 35%)` }}>
                {p.name[0].toUpperCase()}
              </div>
              <span className="font-body text-[15px] text-[--text] font-medium flex-1">{p.name}</span>
              {p.name === pool.commissioner_name && <Badge color="var(--gold)">Commissioner</Badge>}
              {p.name === currentUser && <Badge color="var(--blue)">You</Badge>}
            </div>
          ))}
          {Array.from({ length: Math.max(0, 10 - players.length) }).map((_, i) => (
            <div key={`e${i}`} className="px-3.5 py-3 rounded-lg border border-dashed border-[--border] font-body text-sm text-[--text-dim] opacity-40">
              Waiting for player…
            </div>
          ))}
        </div>
      </Card>

      <div className="flex gap-3 justify-center mt-6 flex-wrap">
        {isCommissioner && (
          <button onClick={handleLock} disabled={!isFull || locking}
            className="px-6 py-3 rounded-lg font-display text-base tracking-[2px] uppercase text-black disabled:opacity-30 transition hover:scale-[1.02] active:scale-[0.98]"
            style={{ background: isFull ? 'linear-gradient(135deg, var(--gold), var(--orange))' : 'var(--border)' }}>
            {locking ? 'Randomizing…' : isFull ? 'Lock & Randomize Draft' : `Need ${10 - players.length} more`}
          </button>
        )}
        {!isCommissioner && (
          <p className="font-body text-sm text-[--text-dim] text-center">
            {isFull ? 'Waiting for commissioner to start the draft…' : 'Waiting for more players to join…'}
          </p>
        )}
      </div>
    </div>
  );
}

// ─── Draft Phase ───
function DraftView({ pool, currentUser, draftPicks, onRefresh }) {
  const [filterConf, setFilterConf] = useState('ALL');
  const [picking, setPicking] = useState(false);

  const totalPicked = draftPicks.length;
  const isDraftComplete = totalPicked >= 30;
  const activeSlot = !isDraftComplete ? DRAFT_SEQUENCE[totalPicked] : null;
  const activePlayer = activeSlot ? pool.draft_order[activeSlot - 1] : null;
  const isMyTurn = activePlayer === currentUser;

  const pickedAbbrs = new Set(draftPicks.map(p => p.team_abbr));
  const available = NFL_TEAMS.filter(t => !pickedAbbrs.has(t.abbr));
  const filtered = filterConf === 'ALL' ? available : available.filter(t => t.conf === filterConf);

  const playerPicks = {};
  pool.draft_order.forEach((name, i) => { playerPicks[i + 1] = []; });
  draftPicks.forEach(dp => {
    if (playerPicks[dp.slot]) playerPicks[dp.slot].push(dp.team_abbr);
  });

  const undrafted = isDraftComplete ? NFL_TEAMS.filter(t => !pickedAbbrs.has(t.abbr)) : [];

  const handlePick = async (teamAbbr) => {
    if (!isMyTurn || picking) return;
    setPicking(true);
    try {
      await makeDraftPick(pool.id, totalPicked + 1, activeSlot, teamAbbr, currentUser);
      // Realtime will trigger refresh
    } catch (err) {
      alert('Pick failed: ' + err.message);
    }
    setPicking(false);
  };

  const isCommissioner = currentUser === pool.commissioner_name;

  return (
    <div className="max-w-[940px] mx-auto">
      <h2 className="font-display text-4xl tracking-[4px] uppercase text-center text-[--text] mb-1">
        {isDraftComplete ? 'Draft Complete!' : 'The Draft'}
      </h2>
      {!isDraftComplete && (
        <p className="font-body text-[--text-mid] text-center mb-6">Pick {totalPicked + 1} of 30</p>
      )}

      {/* Active pick banner */}
      {!isDraftComplete && (
        <Card glow={isMyTurn} className={`text-center mb-6 ${isMyTurn ? 'glow-pulse' : ''}`} style={{ padding: '20px 24px' }}>
          {isMyTurn ? (
            <>
              <div className="font-display text-3xl text-[--accent] tracking-[3px]">IT'S YOUR PICK!</div>
              <p className="font-body text-[--text-mid] mt-1">
                Overall pick #{totalPicked + 1} — Select a team below
              </p>
            </>
          ) : (
            <>
              <div className="font-display text-2xl text-[--gold] tracking-[2px]">
                WAITING FOR {activePlayer?.toUpperCase()}
              </div>
              <p className="font-body text-sm text-[--text-mid] mt-1">
                Overall pick #{totalPicked + 1} — Slot {activeSlot}
              </p>
            </>
          )}
        </Card>
      )}

      {isDraftComplete && undrafted.length > 0 && (
        <Card className="text-center mb-6" style={{ borderColor: 'rgba(239,68,68,0.3)' }}>
          <div className="font-display text-base tracking-[2px] text-[--red] uppercase">🏈 Turd in the Punchbowl 🏈</div>
          <div className="font-body text-[--text-mid] mt-1">
            Undrafted: {undrafted.map(t => `${t.city} ${t.name}`).join(' & ')}
          </div>
        </Card>
      )}

      <div className={`grid gap-6 ${isMyTurn && !isDraftComplete ? 'grid-cols-1 lg:grid-cols-[1fr_280px]' : 'grid-cols-1'}`}>
        {/* Team grid — only on your turn */}
        {isMyTurn && !isDraftComplete && (
          <Card>
            <div className="flex gap-2 mb-4 flex-wrap">
              {['ALL', 'AFC', 'NFC'].map(cf => (
                <button key={cf} onClick={() => setFilterConf(cf)}
                  className="px-4 py-1.5 rounded-full font-display text-xs tracking-[2px] uppercase transition"
                  style={{
                    border: `1.5px solid ${filterConf === cf ? 'var(--accent)' : 'var(--border)'}`,
                    background: filterConf === cf ? 'var(--accent-dim)' : 'transparent',
                    color: filterConf === cf ? 'var(--accent)' : 'var(--text-dim)',
                  }}>{cf}</button>
              ))}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 max-h-[420px] overflow-y-auto">
              {filtered.map(team => (
                <button key={team.abbr} onClick={() => handlePick(team.abbr)}
                  disabled={picking}
                  className="p-3 rounded-lg border border-[--border] bg-[--bg] text-left transition hover:border-[--accent] hover:bg-[--accent-dim] disabled:opacity-50">
                  <span className="font-display text-xl text-[--text] tracking-wide">{team.abbr}</span>
                  <div className="font-body text-xs text-[--text-mid]">{team.city} {team.name}</div>
                  <div className="font-mono text-[10px] text-[--text-dim]">{team.conf} {team.div}</div>
                </button>
              ))}
            </div>
          </Card>
        )}

        {/* Draft board */}
        <Card style={{ padding: '18px' }}>
          <div className="font-display text-sm tracking-[2px] text-[--text-dim] uppercase mb-3">Draft Board</div>
          <div className={`flex flex-col gap-2 ${isMyTurn && !isDraftComplete ? 'max-h-[460px] overflow-y-auto' : ''}`}
            style={!isMyTurn || isDraftComplete ? { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '8px' } : {}}>
            {pool.draft_order.map((name, i) => {
              const slot = i + 1;
              const picks = playerPicks[slot] || [];
              const isActive = slot === activeSlot;
              const isMe = name === currentUser;
              return (
                <div key={slot} className="px-3.5 py-2.5 rounded-lg transition"
                  style={{
                    background: isActive ? 'var(--accent-dim)' : isMe ? 'rgba(59,130,246,0.06)' : 'rgba(255,255,255,0.015)',
                    border: `1px solid ${isActive ? 'rgba(6,214,160,0.4)' : isMe ? 'rgba(59,130,246,0.2)' : 'transparent'}`,
                  }}>
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-2">
                      <span className="font-display text-sm" style={{ color: isActive ? 'var(--accent)' : isMe ? 'var(--blue)' : 'var(--text)' }}>
                        {name}
                      </span>
                      {isMe && <Badge color="var(--blue)">You</Badge>}
                    </div>
                    <span className="font-mono text-[10px] text-[--text-dim]">
                      Slot {slot} · {PICK_ORDER[slot].join(',')}
                    </span>
                  </div>
                  {picks.length > 0 && (
                    <div className="flex gap-1.5 mt-2 flex-wrap">
                      {picks.map(abbr => <Badge key={abbr}>{abbr}</Badge>)}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      {isDraftComplete && isCommissioner && (
        <div className="text-center mt-8">
          <button onClick={async () => { await setPoolPhase(pool.id, 'tracking'); onRefresh(); }}
            className="px-8 py-3.5 rounded-lg font-display text-lg tracking-[2px] uppercase text-black transition hover:scale-[1.02] active:scale-[0.98]"
            style={{ background: 'linear-gradient(135deg, var(--accent), #059669)' }}>
            Start Tracking Season →
          </button>
        </div>
      )}
      {isDraftComplete && !isCommissioner && (
        <p className="font-body text-sm text-[--text-dim] text-center mt-6">
          Waiting for commissioner to start season tracking…
        </p>
      )}
    </div>
  );
}

// ─── Tracker Phase ───
function TrackerView({ pool, currentUser, draftPicks, teamWins, onRefresh }) {
  const [editMode, setEditMode] = useState(false);
  const [fetchStatus, setFetchStatus] = useState('idle');
  const isCommissioner = currentUser === pool.commissioner_name;

  // Build wins map
  const winsMap = {};
  teamWins.forEach(tw => { winsMap[tw.team_abbr] = tw.wins; });

  // Build per-player picks
  const playerPicks = {};
  pool.draft_order.forEach((name, i) => { playerPicks[i + 1] = []; });
  draftPicks.forEach(dp => {
    if (playerPicks[dp.slot]) playerPicks[dp.slot].push(dp.team_abbr);
  });

  const leaderboard = pool.draft_order.map((name, i) => {
    const slot = i + 1;
    const picks = playerPicks[slot] || [];
    const totalWins = picks.reduce((sum, abbr) => sum + (winsMap[abbr] || 0), 0);
    return { name, slot, picks, totalWins };
  }).sort((a, b) => b.totalWins - a.totalWins);

  const maxWins = Math.max(leaderboard[0]?.totalWins || 1, 1);

  const handleFetchESPN = async () => {
    setFetchStatus('loading');
    try {
      const standings = await fetchNFLStandings();
      if (!standings || Object.keys(standings).length === 0) {
        setFetchStatus('error');
        return;
      }
      const flat = {};
      for (const [abbr, data] of Object.entries(standings)) {
        flat[abbr] = data.wins;
      }
      await bulkUpdateWins(pool.id, flat);
      setFetchStatus('success');
      setTimeout(() => setFetchStatus('idle'), 3000);
    } catch {
      setFetchStatus('error');
    }
  };

  const handleSetWins = async (abbr, val) => {
    const w = Math.max(0, Math.min(17, val));
    await updateTeamWins(pool.id, abbr, w);
  };

  const draftedAbbrs = new Set(draftPicks.map(p => p.team_abbr));

  return (
    <div className="max-w-[900px] mx-auto">
      <div className="flex justify-between items-start mb-7 flex-wrap gap-4">
        <div>
          <h2 className="font-display text-4xl tracking-[4px] uppercase text-[--text] m-0">{pool.name}</h2>
          <p className="font-body text-sm text-[--text-mid] mt-1">Season Leaderboard</p>
        </div>
        <div className="flex gap-2.5 flex-wrap">
          <button onClick={handleFetchESPN}
            className="px-5 py-2.5 rounded-lg font-display text-sm tracking-[2px] uppercase text-black transition hover:scale-[1.02] active:scale-[0.98]"
            style={{ background: 'linear-gradient(135deg, var(--accent), #059669)' }}>
            {fetchStatus === 'loading' ? 'Fetching…' : '⟳ Fetch Wins'}
          </button>
          {isCommissioner && (
            <button onClick={() => setEditMode(!editMode)}
              className="px-5 py-2.5 rounded-lg font-display text-sm tracking-[2px] uppercase text-[--accent] border border-[--accent] hover:bg-[--accent-dim] transition">
              {editMode ? 'Done' : '✎ Edit'}
            </button>
          )}
        </div>
      </div>

      {fetchStatus === 'success' && (
        <Card className="mb-5" style={{ padding: '14px 18px', borderColor: 'rgba(6,214,160,0.3)' }}>
          <p className="font-body text-sm text-[--accent] m-0">✓ Wins updated from ESPN</p>
        </Card>
      )}
      {fetchStatus === 'error' && (
        <Card className="mb-5" style={{ padding: '14px 18px', borderColor: 'rgba(239,68,68,0.3)' }}>
          <p className="font-body text-sm text-[--red] m-0">
            Couldn't fetch ESPN data — season may not have started yet, or the API is unavailable. Use manual edit.
          </p>
        </Card>
      )}

      <Card className="mb-6">
        {leaderboard.map((entry, rank) => (
          <div key={entry.slot}
            className="grid items-center gap-3 py-3.5"
            style={{
              gridTemplateColumns: '40px 130px 1fr 56px',
              borderBottom: rank < leaderboard.length - 1 ? '1px solid var(--border)' : 'none',
            }}>
            <div className="font-display text-center"
              style={{ fontSize: rank === 0 ? 26 : 20, color: rank === 0 ? 'var(--gold)' : rank <= 2 ? 'var(--accent)' : 'var(--text-dim)' }}>
              {rank === 0 ? '👑' : `#${rank + 1}`}
            </div>
            <div>
              <div className="font-display text-[15px]"
                style={{ color: entry.name === currentUser ? 'var(--blue)' : 'var(--text)' }}>
                {entry.name} {entry.name === currentUser && <span className="text-[11px]" style={{ color: 'var(--blue)' }}>★</span>}
              </div>
              <div className="font-mono text-[11px] text-[--text-dim]">{entry.picks.join(' · ')}</div>
            </div>
            <div className="relative h-[30px] rounded-md overflow-hidden" style={{ background: 'rgba(255,255,255,0.03)' }}>
              <div className="absolute left-0 top-0 bottom-0 rounded-md transition-all duration-500"
                style={{
                  width: `${(entry.totalWins / maxWins) * 100}%`,
                  background: rank === 0
                    ? 'linear-gradient(90deg, rgba(251,191,36,0.4), var(--gold))'
                    : 'linear-gradient(90deg, rgba(6,214,160,0.2), rgba(6,214,160,0.55))',
                }} />
              <div className="relative flex gap-1 items-center h-full px-2">
                {entry.picks.map(abbr => (
                  <span key={abbr} className="font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded"
                    style={{ background: 'rgba(0,0,0,0.5)', color: 'var(--text)' }}>
                    {abbr} {winsMap[abbr] || 0}W
                  </span>
                ))}
              </div>
            </div>
            <div className="font-mono text-2xl font-bold text-right"
              style={{ color: rank === 0 ? 'var(--gold)' : 'var(--text)' }}>
              {entry.totalWins}
            </div>
          </div>
        ))}
      </Card>

      {editMode && isCommissioner && (
        <Card>
          <div className="font-display text-sm tracking-[2px] text-[--text-dim] uppercase mb-4">Edit Team Wins</div>
          <div className="grid gap-2" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(185px, 1fr))' }}>
            {NFL_TEAMS.filter(t => draftedAbbrs.has(t.abbr)).map(team => (
              <div key={team.abbr} className="flex items-center gap-2.5 px-3 py-2 rounded-md"
                style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border)' }}>
                <span className="font-display text-[15px] text-[--text] flex-1">{team.abbr}</span>
                <button onClick={() => handleSetWins(team.abbr, (winsMap[team.abbr] || 0) - 1)}
                  className="w-7 h-7 rounded flex items-center justify-center border border-[--border] bg-[--bg] text-[--text] cursor-pointer text-base">−</button>
                <span className="font-mono text-lg font-bold text-[--accent] min-w-[24px] text-center">
                  {winsMap[team.abbr] || 0}
                </span>
                <button onClick={() => handleSetWins(team.abbr, (winsMap[team.abbr] || 0) + 1)}
                  className="w-7 h-7 rounded flex items-center justify-center border border-[--border] bg-[--bg] text-[--text] cursor-pointer text-base">+</button>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}

// ─── Main Pool Page ───
export default function PoolPage() {
  const params = useParams();
  const router = useRouter();
  const code = params.code;

  const [pool, setPool] = useState(null);
  const [players, setPlayers] = useState([]);
  const [draftPicks, setDraftPicks] = useState([]);
  const [teamWins, setTeamWins] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const unsubRef = useRef(null);

  const loadAll = useCallback(async (poolData) => {
    const p = poolData || await getPoolByJoinCode(code);
    if (!p) { setNotFound(true); setLoading(false); return; }
    setPool(p);
    const [pl, dp, tw] = await Promise.all([
      getPlayers(p.id),
      getDraftPicks(p.id),
      getTeamWins(p.id),
    ]);
    setPlayers(pl);
    setDraftPicks(dp);
    setTeamWins(tw);
    setLoading(false);
  }, [code]);

  // Initial load + restore session
  useEffect(() => {
    (async () => {
      const p = await getPoolByJoinCode(code);
      if (!p) { setNotFound(true); setLoading(false); return; }

      // Check for stored session
      try {
        const session = JSON.parse(localStorage.getItem('wp_session') || '{}');
        if (session.poolId === p.id && session.playerName) {
          setCurrentUser(session.playerName);
        }
      } catch {}

      await loadAll(p);

      // Subscribe to realtime updates
      if (unsubRef.current) unsubRef.current();
      unsubRef.current = subscribeToPool(p.id, () => loadAll(p));
    })();

    return () => { if (unsubRef.current) unsubRef.current(); };
  }, [code, loadAll]);

  const handleAuthenticated = (playerName) => {
    setCurrentUser(playerName);
    if (pool) {
      localStorage.setItem('wp_session', JSON.stringify({
        poolId: pool.id,
        joinCode: pool.join_code,
        playerName,
      }));
    }
    loadAll();
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="font-display text-xl text-[--text-dim] tracking-[4px] uppercase">Loading pool…</div>
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-4">
        <div className="font-display text-3xl text-[--text] tracking-[4px] uppercase mb-4">Pool Not Found</div>
        <p className="font-body text-[--text-mid] mb-6">No pool exists with code "{code}". Double-check the link.</p>
        <button onClick={() => router.push('/')}
          className="px-6 py-3 rounded-lg font-display text-base tracking-[2px] uppercase text-black"
          style={{ background: 'linear-gradient(135deg, var(--accent), #059669)' }}>
          ← Home
        </button>
      </div>
    );
  }

  const phaseIndex = pool.phase === 'lobby' ? 0 : pool.phase === 'drafting' ? 1 : 2;

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="border-b border-[--border] px-6 py-3.5 flex justify-between items-center"
        style={{ background: 'rgba(0,0,0,0.3)' }}>
        <div className="flex items-center gap-3 cursor-pointer" onClick={() => router.push('/')}>
          <div className="w-8 h-8 rounded-full flex items-center justify-center font-display text-lg text-black"
            style={{ background: 'linear-gradient(135deg, var(--accent), #059669)' }}>W</div>
          <span className="font-display text-lg tracking-[3px] uppercase text-[--text]">{pool.name}</span>
        </div>
        {currentUser && (
          <div className="flex items-center gap-3">
            <span className="font-body text-sm text-[--text-mid] hidden sm:inline">Signed in as</span>
            <Badge color="var(--blue)">{currentUser}</Badge>
          </div>
        )}
      </header>

      <main className="flex-1 px-4 md:px-8 py-6 max-w-[1000px] mx-auto w-full">
        {currentUser && <Steps labels={['Lobby', 'Draft', 'Season']} current={phaseIndex} />}

        {/* Auth gate — show if not signed in */}
        {!currentUser && (
          <AuthGate pool={pool} players={players} onAuthenticated={handleAuthenticated} />
        )}

        {/* Lobby */}
        {currentUser && pool.phase === 'lobby' && (
          <LobbyView pool={pool} players={players} currentUser={currentUser} onRefresh={() => loadAll()} />
        )}

        {/* Draft */}
        {currentUser && pool.phase === 'drafting' && (
          <DraftView pool={pool} currentUser={currentUser} draftPicks={draftPicks} onRefresh={() => loadAll()} />
        )}

        {/* Tracker */}
        {currentUser && pool.phase === 'tracking' && (
          <TrackerView pool={pool} currentUser={currentUser} draftPicks={draftPicks} teamWins={teamWins} onRefresh={() => loadAll()} />
        )}
      </main>

      <footer className="border-t border-[--border] py-5 text-center font-body text-xs text-[--text-dim]">
        NFL Wins Pool — Inspired by Bill Simmons' Grantland column
      </footer>
    </div>
  );
}
