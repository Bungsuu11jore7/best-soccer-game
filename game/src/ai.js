// Opponent AI + teammate support positioning.
import { CFG } from './config.js';
import { dist, goalCentre } from './physics.js';

const P = CFG.PITCH;

// Nearest player of a team to a point.
export function nearestTo(players, team, x, y) {
  let best = null, bd = Infinity;
  for (const p of players) {
    if (p.team !== team) continue;
    const d = dist(p.x, p.y, x, y);
    if (d < bd) { bd = d; best = p; }
  }
  return best;
}

// Best pass target: teammate most aligned with a direction, preferring forward.
export function choosePassTarget(players, from, dx, dy) {
  let best = null, bestScore = -Infinity;
  const len = Math.hypot(dx, dy) || 1;
  const nx = dx / len, ny = dy / len;
  for (const p of players) {
    if (p.team !== from.team || p === from) continue;
    const vx = p.x - from.x, vy = p.y - from.y;
    const d = Math.hypot(vx, vy);
    if (d < 1) continue;
    const align = (vx * nx + vy * ny) / d;
    const forward = from.team === 'you' ? vx : -vx; // progress toward opponent goal
    const score = align * 2 + forward / 400 - d / 900;
    if (score > bestScore) { bestScore = score; best = p; }
  }
  return best;
}

// Move a player toward a point at a given speed (sets velocity).
export function seek(p, tx, ty, speed, dt) {
  const dx = tx - p.x, dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 4) { p.vx = 0; p.vy = 0; return; }
  const s = Math.min(speed, d / Math.max(dt, 1e-4));
  p.vx = (dx / d) * s; p.vy = (dy / d) * s;
  p.face = Math.atan2(dy, dx);
}

// CPU team behaviour. `state` carries ball, ballOwner, players, time.
export function updateCpu(players, state, dt) {
  const ball = state.ball;
  const cpu = players.filter((p) => p.team === 'cpu');
  const chaser = nearestTo(players, 'cpu', ball.x, ball.y);
  const cpuHasBall = state.ballOwner && state.ballOwner.team === 'cpu';
  const carrier = cpuHasBall ? state.ballOwner : null;

  for (const p of cpu) {
    if (p.role === 'gk') {
      // Goalkeeper hugs the goal line, tracking the ball's y.
      const gx = P.x + P.w - 26;
      const gy = P.y + P.h / 2 + (ball.y - (P.y + P.h / 2)) * 0.35;
      seek(p, gx, gy, CFG.WALK_SPEED * 0.9, dt);
      continue;
    }
    if (carrier === p) {
      // Dribble toward YOU's goal, shoot when in range.
      const g = goalCentre('cpu');
      const d = dist(p.x, p.y, g.x, g.y);
      if (d < 210) {
        state.pendingShot = { by: p, tx: g.x, ty: g.y + (Math.random() - 0.5) * 90 };
      } else {
        seek(p, g.x, g.y, CFG.DRIBBLE_SPEED * 0.85, dt);
      }
      continue;
    }
    if (p === chaser && !cpuHasBall) {
      // Press the ball carrier (fast, but not faster than a sprinting player).
      const target = state.ballOwner || ball;
      seek(p, target.x, target.y, CFG.SPRINT_SPEED * 0.68, dt);
      continue;
    }
    // Support: hold a shifted home position, pushing up when CPU has the ball.
    const push = cpuHasBall ? -110 : 0;
    const hx = p.home.x + push + (ball.x - (P.x + P.w / 2)) * 0.12;
    const hy = p.home.y + (ball.y - (P.y + P.h / 2)) * 0.25;
    seek(p, hx, hy, CFG.WALK_SPEED * 0.85, dt);
  }
}

// Teammate (non-controlled YOU players) support positioning.
export function updateTeammates(players, state, dt) {
  const ball = state.ball;
  const youHaveBall = state.ballOwner && state.ballOwner.team === 'you';
  const cpuHasBall = state.ballOwner && state.ballOwner.team === 'cpu';
  // Defensive press: nearest outfield teammate closes down a CPU carrier.
  const presser = cpuHasBall
    ? players.filter((p) => p.team === 'you' && !p.controlled && p.role !== 'gk')
      .sort((a, b) => dist(a.x, a.y, ball.x, ball.y) - dist(b.x, b.y, ball.x, ball.y))[0]
    : null;
  for (const p of players) {
    if (p.team !== 'you' || p.controlled || p.role === 'gk') continue;
    if (state.ballOwner === p) continue; // handled by dribble logic in main
    if (p === presser) {
      seek(p, state.ballOwner.x, state.ballOwner.y, CFG.SPRINT_SPEED * 0.8, dt);
      continue;
    }
    const push = youHaveBall ? 130 : 0;
    const hx = p.home.x + push + (ball.x - (P.x + P.w / 2)) * 0.14;
    const hy = p.home.y + (ball.y - (P.y + P.h / 2)) * 0.3;
    // Spread out: a couple of teammates make forward runs when we attack.
    const runY = p.role === 'fw' && youHaveBall ? hy - 40 : hy;
    seek(p, hx, runY, CFG.WALK_SPEED * 0.9, dt);
  }
}

// YOU goalkeeper: stay on the goal line, track the ball.
export function updateKeeper(players, state, dt) {
  const ball = state.ball;
  const gk = players.find((p) => p.team === 'you' && p.role === 'gk');
  if (!gk || gk.controlled) return;
  const gy = P.y + P.h / 2 + (ball.y - (P.y + P.h / 2)) * 0.35;
  seek(gk, P.x + 26, gy, CFG.WALK_SPEED * 0.9, dt);
}
