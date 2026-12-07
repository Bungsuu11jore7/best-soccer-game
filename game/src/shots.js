// Deterministic staged scenes for screenshots (?shot=start|play|goal|end&seed=N).
// Each scene is fully determined by the shot name + seed: fixed formations,
// fixed ball/player positions, fixed clock and score.
import { CFG } from './config.js';
import { rngFromSeed, range } from './random.js';

const P = CFG.PITCH;
const CY = P.y + P.h / 2;

const CROWD_COLORS = ['#ffd43b', '#ff8787', '#74c0fc', '#b2f2bb', '#e599f7', '#ffffff', '#ffa94d'];

// Kickoff formation: GK + 2 DF + 2 MF + 1 FW per team. YOU attack right.
function formation(team) {
  const left = team === 'you';
  const gx = left ? P.x + 46 : P.x + P.w - 46;
  const xs = left
    ? [gx, P.x + 240, P.x + 240, P.x + 470, P.x + 470, P.x + 560]
    : [gx, P.x + P.w - 240, P.x + P.w - 240, P.x + P.w - 470, P.x + P.w - 470, P.x + P.w - 560];
  const ys = [CY, CY - 150, CY + 150, CY - 190, CY + 190, CY];
  const roles = ['gk', 'df', 'df', 'mf', 'mf', 'fw'];
  return xs.map((x, i) => ({
    team, role: roles[i], x, y: ys[i], vx: 0, vy: 0,
    home: { x, y: ys[i] },
    face: left ? 0 : Math.PI, stamina: 100, controlled: false, celebrate: false,
  }));
}

export function makeCrowd(rng) {
  const crowd = [];
  for (let i = 0; i < 300; i++) {
    const top = i % 2 === 0;
    crowd.push({
      x: 14 + rng() * (CFG.W - 28),
      y: top ? 52 + rng() * 26 : CFG.H - 38 + rng() * 26,
      color: CROWD_COLORS[Math.floor(rng() * CROWD_COLORS.length)],
      phase: rng() * Math.PI * 2,
    });
  }
  return crowd;
}

function baseState(rng, score, timeLeft, screen) {
  const players = [...formation('you'), ...formation('cpu')];
  return {
    players,
    ball: { x: P.x + P.w / 2, y: CY, z: 0, vx: 0, vy: 0 },
    ballOwner: null,
    passTarget: null,
    score: { ...score },
    timeLeft,
    halfLabel: '2ND HALF',
    screen,
    excitement: 0,
    goalFlash: 0,
    lastScorer: null,
    crowd: makeCrowd(rng),
  };
}

// Build one staged scene. `seed` is a number (default 1).
export function buildShotScene(shot, seed = 1) {
  const rng = rngFromSeed(seed * 7919 + 13);
  if (shot === 'play') {
    const s = baseState(rng, { you: 1, cpu: 0 }, 83, 'playing');
    s.halfLabel = '2ND HALF';
    // Mid-match action: players spread around their homes, ball moving right.
    for (const p of s.players) {
      p.x = p.home.x + range(rng, -90, 170);
      p.y = p.home.y + range(rng, -80, 80);
      p.x = Math.max(P.x + 20, Math.min(P.x + P.w - 20, p.x));
      p.y = Math.max(P.y + 20, Math.min(P.y + P.h - 20, p.y));
    }
    const fw = s.players.find((p) => p.team === 'you' && p.role === 'fw');
    fw.x = P.x + P.w * 0.68; fw.y = CY - 60; fw.controlled = true; fw.face = 0.3;
    s.ballOwner = fw;
    s.ball = { x: fw.x + 20, y: fw.y + 6, z: 0, vx: 320, vy: 60 };
    // A CPU chaser closing in, a teammate making a run.
    const chaser = s.players.find((p) => p.team === 'cpu' && p.role === 'mf');
    chaser.x = fw.x - 70; chaser.y = fw.y + 40;
    const mate = s.players.find((p) => p.team === 'you' && p.role === 'mf');
    mate.x = fw.x + 150; mate.y = CY + 120;
    s.excitement = 0.25;
    return s;
  }
  if (shot === 'goal') {
    const s = baseState(rng, { you: 2, cpu: 0 }, 47, 'goal');
    const scorer = s.players.find((p) => p.team === 'you' && p.role === 'fw');
    scorer.x = P.x + P.w - 130; scorer.y = CY - 40; scorer.celebrate = true; scorer.controlled = true;
    const mate = s.players.find((p) => p.team === 'you' && p.role === 'mf');
    mate.x = scorer.x - 90; mate.y = CY + 70; mate.celebrate = true;
    s.ball = { x: P.x + P.w + 14, y: CY + 10, z: 0, vx: 0, vy: 0 }; // ball in the net
    s.ballOwner = null;
    s.lastScorer = 'you';
    s.excitement = 1;
    s.goalFlash = 1;
    return s;
  }
  if (shot === 'end') {
    const s = baseState(rng, { you: 2 + (seed % 2), cpu: 1 }, 0, 'fulltime');
    s.halfLabel = 'FULL TIME';
    s.lastScorer = 'you';
    s.excitement = 0.4;
    return s;
  }
  // Default: 'start' — title / kickoff screen, teams lined up, ball at centre.
  const s = baseState(rng, { you: 0, cpu: 0 }, CFG.MATCH_SECONDS, 'title');
  s.halfLabel = '1ST HALF';
  const fw = s.players.find((p) => p.team === 'you' && p.role === 'fw');
  fw.controlled = true;
  s.ballOwner = fw;
  return s;
}
