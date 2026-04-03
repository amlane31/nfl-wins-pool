'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createPool, getPoolByJoinCode } from '@/lib/db';
import { PICK_ORDER } from '@/lib/constants';

export default function HomePage() {
  const router = useRouter();
  const [mode, setMode] = useState('home'); // home | create | join
  const [poolName, setPoolName] = useState('');
  const [name, setName] = useState('');
  const [pin, setPin] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleCreate = async () => {
    if (!name.trim() || pin.length !== 4) {
      setError('Enter your name and a 4-digit PIN.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const pool = await createPool(poolName, name.trim(), pin);
      // Store session in localStorage
      localStorage.setItem('wp_session', JSON.stringify({
        poolId: pool.id,
        joinCode: pool.join_code,
        playerName: name.trim(),
      }));
      router.push(`/pool/${pool.join_code}`);
    } catch (err) {
      setError(err.message || 'Failed to create pool.');
    }
    setLoading(false);
  };

  const handleJoin = async () => {
    if (!joinCode.trim()) {
      setError('Enter a join code.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const pool = await getPoolByJoinCode(joinCode);
      if (!pool) {
        setError('No pool found with that code. Double-check and try again.');
        setLoading(false);
        return;
      }
      router.push(`/pool/${pool.join_code}`);
    } catch (err) {
      setError('Something went wrong. Try again.');
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="border-b border-[--border] px-6 py-4" style={{ background: 'rgba(0,0,0,0.3)' }}>
        <div className="max-w-4xl mx-auto flex items-center gap-3">
          <div className="w-8 h-8 rounded-full flex items-center justify-center font-display text-lg text-black"
            style={{ background: 'linear-gradient(135deg, var(--accent), #059669)' }}>W</div>
          <span className="font-display text-xl tracking-[3px] uppercase text-[--text]">Wins Pool</span>
        </div>
      </header>

      <main className="flex-1 flex items-start justify-center px-4 pt-16 pb-20">
        {mode === 'home' && (
          <div className="max-w-md w-full text-center animate-in">
            <div className="w-20 h-20 rounded-full mx-auto mb-6 flex items-center justify-center font-display text-4xl text-black glow-pulse"
              style={{ background: 'linear-gradient(135deg, var(--accent), #059669)' }}>W</div>
            <h1 className="font-display text-5xl md:text-6xl tracking-[6px] uppercase text-[--text] mb-2">
              WINS POOL
            </h1>
            <p className="font-body text-[--text-mid] mb-12 leading-relaxed">
              The Bill Simmons NFL wins pool. 10 friends, 3 teams each,<br />
              most combined wins takes the pot.
            </p>

            <div className="flex flex-col gap-4">
              <button onClick={() => setMode('create')}
                className="w-full py-4 rounded-lg font-display text-lg tracking-[2px] uppercase text-black transition-transform hover:scale-[1.02] active:scale-[0.98]"
                style={{ background: 'linear-gradient(135deg, var(--accent), #059669)' }}>
                Create a New Pool
              </button>
              <button onClick={() => setMode('join')}
                className="w-full py-4 rounded-lg font-display text-lg tracking-[2px] uppercase text-[--accent] border border-[--accent] hover:bg-[--accent-dim] transition active:scale-[0.98]">
                Join with Code
              </button>
            </div>

            <div className="mt-14 text-left rounded-xl p-5" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
              <div className="font-display text-sm tracking-[2px] text-[--accent] uppercase mb-3">How It Works</div>
              <div className="font-body text-sm text-[--text-mid] leading-7">
                <strong className="text-[--text]">1.</strong> Commissioner creates a pool & shares the join code<br/>
                <strong className="text-[--text]">2.</strong> 10 friends join with a name + 4-digit PIN<br/>
                <strong className="text-[--text]">3.</strong> Draft order is randomized — each person picks 3 NFL teams<br/>
                <strong className="text-[--text]">4.</strong> Track combined wins all season — highest total wins the pool
              </div>
            </div>
          </div>
        )}

        {mode === 'create' && (
          <div className="max-w-md w-full animate-in">
            <h2 className="font-display text-4xl tracking-[4px] uppercase text-center text-[--text] mb-2">Create Pool</h2>
            <p className="font-body text-[--text-mid] text-center mb-8">You'll be the commissioner.</p>

            <div className="rounded-xl p-6" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
              <div className="flex flex-col gap-5">
                <div>
                  <label className="font-body text-sm text-[--text-mid] block mb-2">Pool Name</label>
                  <input value={poolName} onChange={e => setPoolName(e.target.value)}
                    placeholder="e.g. The Boys 2025"
                    className="w-full px-4 py-3 rounded-lg bg-[--bg] border border-[--border] text-[--text] font-body outline-none focus:border-[--accent] transition" />
                </div>
                <div>
                  <label className="font-body text-sm text-[--text-mid] block mb-2">Your Name</label>
                  <input value={name} onChange={e => setName(e.target.value)}
                    placeholder="Display name"
                    className="w-full px-4 py-3 rounded-lg bg-[--bg] border border-[--border] text-[--text] font-body outline-none focus:border-[--accent] transition" />
                </div>
                <div>
                  <label className="font-body text-sm text-[--text-mid] block mb-2">4-Digit PIN</label>
                  <input value={pin} onChange={e => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    placeholder="••••" type="text" inputMode="numeric"
                    className="w-full px-4 py-3 rounded-lg bg-[--bg] border border-[--border] text-[--text] font-mono text-center text-2xl tracking-[8px] outline-none focus:border-[--accent] transition" />
                  <p className="font-body text-xs text-[--text-dim] mt-2">You'll use this to sign back in and make picks.</p>
                </div>
                {error && <p className="font-body text-sm text-[--red]">{error}</p>}
                <button onClick={handleCreate} disabled={loading}
                  className="w-full py-3.5 rounded-lg font-display text-base tracking-[2px] uppercase text-black disabled:opacity-40 transition hover:scale-[1.02] active:scale-[0.98]"
                  style={{ background: 'linear-gradient(135deg, var(--accent), #059669)' }}>
                  {loading ? 'Creating…' : 'Create Pool'}
                </button>
              </div>
            </div>

            <button onClick={() => { setMode('home'); setError(''); }}
              className="mt-6 block mx-auto font-body text-sm text-[--text-dim] hover:text-[--text-mid] transition">
              ← Back
            </button>
          </div>
        )}

        {mode === 'join' && (
          <div className="max-w-md w-full animate-in">
            <h2 className="font-display text-4xl tracking-[4px] uppercase text-center text-[--text] mb-2">Join Pool</h2>
            <p className="font-body text-[--text-mid] text-center mb-8">Enter the code your commissioner shared.</p>

            <div className="rounded-xl p-6" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
              <div className="flex flex-col gap-5">
                <div>
                  <label className="font-body text-sm text-[--text-mid] block mb-2">Join Code</label>
                  <input value={joinCode} onChange={e => setJoinCode(e.target.value.toUpperCase())}
                    placeholder="e.g. BLITZ-7X3K"
                    className="w-full px-4 py-3 rounded-lg bg-[--bg] border border-[--border] text-[--text] font-mono text-center text-xl tracking-[4px] uppercase outline-none focus:border-[--accent] transition" />
                </div>
                {error && <p className="font-body text-sm text-[--red]">{error}</p>}
                <button onClick={handleJoin} disabled={loading}
                  className="w-full py-3.5 rounded-lg font-display text-base tracking-[2px] uppercase text-black disabled:opacity-40 transition hover:scale-[1.02] active:scale-[0.98]"
                  style={{ background: 'linear-gradient(135deg, var(--accent), #059669)' }}>
                  {loading ? 'Looking up…' : 'Find Pool'}
                </button>
              </div>
            </div>

            <button onClick={() => { setMode('home'); setError(''); }}
              className="mt-6 block mx-auto font-body text-sm text-[--text-dim] hover:text-[--text-mid] transition">
              ← Back
            </button>
          </div>
        )}
      </main>

      <footer className="border-t border-[--border] py-5 text-center font-body text-xs text-[--text-dim]">
        NFL Wins Pool — Inspired by Bill Simmons' Grantland column
      </footer>
    </div>
  );
}
