// The fixed pick order from the Bill Simmons wins pool system
export const PICK_ORDER = {
  1: [1,20,26], 2: [2,16,29], 3: [3,13,30], 4: [4,18,25], 5: [5,15,27],
  6: [6,19,22], 7: [7,11,28], 8: [8,17,21], 9: [9,14,23], 10: [10,12,24],
};

// All 32 NFL teams
export const NFL_TEAMS = [
  { abbr: "ARI", name: "Cardinals", city: "Arizona", conf: "NFC", div: "West" },
  { abbr: "ATL", name: "Falcons", city: "Atlanta", conf: "NFC", div: "South" },
  { abbr: "BAL", name: "Ravens", city: "Baltimore", conf: "AFC", div: "North" },
  { abbr: "BUF", name: "Bills", city: "Buffalo", conf: "AFC", div: "East" },
  { abbr: "CAR", name: "Panthers", city: "Carolina", conf: "NFC", div: "South" },
  { abbr: "CHI", name: "Bears", city: "Chicago", conf: "NFC", div: "North" },
  { abbr: "CIN", name: "Bengals", city: "Cincinnati", conf: "AFC", div: "North" },
  { abbr: "CLE", name: "Browns", city: "Cleveland", conf: "AFC", div: "North" },
  { abbr: "DAL", name: "Cowboys", city: "Dallas", conf: "NFC", div: "East" },
  { abbr: "DEN", name: "Broncos", city: "Denver", conf: "AFC", div: "West" },
  { abbr: "DET", name: "Lions", city: "Detroit", conf: "NFC", div: "North" },
  { abbr: "GB",  name: "Packers", city: "Green Bay", conf: "NFC", div: "North" },
  { abbr: "HOU", name: "Texans", city: "Houston", conf: "AFC", div: "South" },
  { abbr: "IND", name: "Colts", city: "Indianapolis", conf: "AFC", div: "South" },
  { abbr: "JAX", name: "Jaguars", city: "Jacksonville", conf: "AFC", div: "South" },
  { abbr: "KC",  name: "Chiefs", city: "Kansas City", conf: "AFC", div: "West" },
  { abbr: "LV",  name: "Raiders", city: "Las Vegas", conf: "AFC", div: "West" },
  { abbr: "LAC", name: "Chargers", city: "Los Angeles", conf: "AFC", div: "West" },
  { abbr: "LAR", name: "Rams", city: "Los Angeles", conf: "NFC", div: "West" },
  { abbr: "MIA", name: "Dolphins", city: "Miami", conf: "AFC", div: "East" },
  { abbr: "MIN", name: "Vikings", city: "Minnesota", conf: "NFC", div: "North" },
  { abbr: "NE",  name: "Patriots", city: "New England", conf: "AFC", div: "East" },
  { abbr: "NO",  name: "Saints", city: "New Orleans", conf: "NFC", div: "South" },
  { abbr: "NYG", name: "Giants", city: "New York", conf: "NFC", div: "East" },
  { abbr: "NYJ", name: "Jets", city: "New York", conf: "AFC", div: "East" },
  { abbr: "PHI", name: "Eagles", city: "Philadelphia", conf: "NFC", div: "East" },
  { abbr: "PIT", name: "Steelers", city: "Pittsburgh", conf: "AFC", div: "North" },
  { abbr: "SF",  name: "49ers", city: "San Francisco", conf: "NFC", div: "West" },
  { abbr: "SEA", name: "Seahawks", city: "Seattle", conf: "NFC", div: "West" },
  { abbr: "TB",  name: "Buccaneers", city: "Tampa Bay", conf: "NFC", div: "South" },
  { abbr: "TEN", name: "Titans", city: "Tennessee", conf: "AFC", div: "South" },
  { abbr: "WAS", name: "Commanders", city: "Washington", conf: "NFC", div: "East" },
];

// Build the flat draft sequence: for each of the 30 overall picks, which slot picks?
export function buildDraftSequence() {
  const seq = new Array(31).fill(null);
  for (const [slot, picks] of Object.entries(PICK_ORDER)) {
    for (const p of picks) seq[p] = parseInt(slot);
  }
  return seq.slice(1); // 0-indexed array of length 30
}

export const DRAFT_SEQUENCE = buildDraftSequence();

// Simple PIN hashing (not cryptographically secure — fine for a friend pool)
export function hashPin(pin) {
  let hash = 0;
  const str = `winspool_${pin}_salt2025`;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash |= 0;
  }
  return hash.toString(36);
}

// Generate a short join code like "GRIDIRON-7X3K"
export function generateJoinCode() {
  const words = ['BLITZ','HAIL','SNAP','RUSH','PUNT','SACK','GOAL','PICK','ZONE','DRIVE'];
  const word = words[Math.floor(Math.random() * words.length)];
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 4; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return `${word}-${code}`;
}
