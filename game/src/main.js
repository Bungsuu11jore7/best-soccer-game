// Game loop + match state machine: title -> kickoff -> playing -> goal -> full-time.
import { CFG } from './config.js';
import { Input } from './input.js';
import { updateBall, bounceBall, checkGoal, goalCentre, dist, clamp } from './physics.js';
import { nearestTo, choosePassTarget, updateCpu, updateTeammates, updateKeeper, seek } from './ai.js';
import { draw } from './render.js';
import { buildShotScene } from './shots.js';

const P = CFG.PITCH;
const CY = P.y + P.h / 2;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = new Input(canvas);

const params = new URLSearchParams(location.search);
const shotParam = params.get('shot');
const seedParam = parseInt(params.get('seed') || '1', 10) || 1;
const SHOT_MODE = !!shotParam;

// Same kickoff formation as shots.js (kept in sync by construction).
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
    face: left ? 0 : Math.PI, stamina: 100, controlled: false, celebrate: false, saveCd: 0,
  }));
}

function makeCrowd() {
  const colors = ['#ffd43b', '#ff8787', '#74c0fc', '#b2f2bb', '#e599f7', '#ffffff', '#ffa94d'];
  const crowd = [];
  let s = 1234567;
  const rnd = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
  for (let i = 0; i < 300; i++) {
    const top = i % 2 === 0;
    crowd.push({
      x: 14 + rnd() * (CFG.W - 28),
      y: top ? 52 + rnd() * 26 : CFG.H - 38 + rnd() * 26,
      color: colors[Math.floor(rnd() * colors.length)],
      phase: rnd() * Math.PI * 2,
    });
  }
  return crowd;
}

function createMatch() {
  const players = [...formation('you'), ...formation('cpu')];
  const state = {
    players,
    ball: { x: P.x + P.w / 2, y: CY, z: 0, vx: 0, vy: 0 },
    ballOwner: null,
    passTarget: null,
    score: { you: 0, cpu: 0 },
    timeLeft: CFG.MATCH_SECONDS,
    halfLabel: '1ST HALF',
    screen: 'title',
    excitement: 0,
    goalFlash: 0,
    lastScorer: null,
    crowd: makeCrowd(),
    celebrateT: 0,
    tackleCd: 0,
    shieldT: 0,
    actionCd: 0,
    pendingShot: null,
    frame: 0,
  };
  kickoff(state, 'you');
  return state;
}

// Reset positions for a kickoff; `team` kicks off.
function kickoff(state, team) {
  const fresh = [...formation('you'), ...formation('cpu')];
  for (let i = 0; i < state.players.length; i++) {
    const p = state.players[i], f = fresh[i];
    p.x = f.x; p.y = f.y; p.vx = 0; p.vy = 0; p.face = f.face;
    p.celebrate = false; p.controlled = false;
  }
  const fw = state.players.find((p) => p.team === team && p.role === 'fw');
  state.ball = { x: P.x + P.w / 2, y: CY, z: 0, vx: 0, vy: 0 };
  state.ballOwner = fw;
  state.passTarget = null;
  state.pendingShot = null;
  state.shieldT = 1.2; // kickoff grace period so the user can move/pass first
  if (team === 'you') setControlled(state, fw);
}

function setControlled(state, player) {
  for (const p of state.players) p.controlled = false;
  if (player) player.controlled = true;
}

function gainPossession(state, player) {
  state.ballOwner = player;
  state.ball.vx = 0; state.ball.vy = 0; state.ball.z = 0;
  state.passTarget = null;
  state.shieldT = 0.6; // brief grace period before the carrier can be tackled
  if (player.team === 'you') setControlled(state, player);
}

function doPass(state, dirX, dirY) {
  const from = state.ballOwner;
  if (!from || state.actionCd > 0) return;
  const target = choosePassTarget(state.players, from, dirX, dirY);
  if (!target) return;
  const dx = target.x - from.x, dy = target.y - from.y;
  const d = Math.hypot(dx, dy) || 1;
  state.ball.vx = (dx / d) * CFG.PASS_SPEED;
  state.ball.vy = (dy / d) * CFG.PASS_SPEED;
  state.ball.z = 0; state.ball.vz = 0;
  state.passTarget = target;
  state.ballOwner = null;
  state.actionCd = 0.35;
}

function doShoot(state, tx, ty) {
  const from = state.ballOwner;
  if (!from || state.actionCd > 0) return;
  const dx = tx - from.x, dy = ty - from.y;
  const d = Math.hypot(dx, dy) || 1;
  state.ball.vx = (dx / d) * CFG.SHOT_SPEED;
  state.ball.vy = (dy / d) * CFG.SHOT_SPEED;
  state.ball.z = 0; state.ball.vz = 200; // ball rises visually
  state.passTarget = null;
  state.ballOwner = null;
  state.actionCd = 0.45;
}

function onGoal(state, scorerTeam) {
  state.score[scorerTeam]++;
  state.lastScorer = scorerTeam;
  state.screen = 'goal';
  state.celebrateT = CFG.GOAL_CELEBRATE_S;
  state.excitement = 1;
  state.goalFlash = 1.4;
  state.ballOwner = null;
  const scorer = nearestTo(state.players, scorerTeam, state.ball.x, state.ball.y);
  if (scorer) scorer.celebrate = true;
}

// ---- live state (or deterministic shot scene) ----
let state = SHOT_MODE ? buildShotScene(shotParam, seedParam) : createMatch();
if (SHOT_MODE) {
  state.celebrateT = 0; state.tackleCd = 0; state.actionCd = 0;
  state.pendingShot = null; state.frame = 0;
}

function pressed(name) { return input.wasPressed(name); }

function step(dt) {
  state.frame++;
  const t = state.frame / 60;
  if (state.goalFlash > 0) state.goalFlash -= dt;
  state.excitement = Math.max(0, state.excitement - dt * 0.25);

  if (SHOT_MODE) { draw(ctx, state, t); return; }

  // Restart.
  if (pressed('r')) { state = createMatch(); return; }

  if (state.screen === 'title') {
    if (pressed('Enter') || input.takeClicks().length > 0) state.screen = 'playing';
    draw(ctx, state, t);
    
    return;
  }

  if (state.screen === 'goal') {
    state.celebrateT -= dt;
    if (state.celebrateT <= 0) {
      const conceder = state.lastScorer === 'you' ? 'cpu' : 'you';
      kickoff(state, conceder);
      state.screen = 'playing';
    }
    draw(ctx, state, t);
    
    return;
  }

  if (state.screen === 'fulltime') { draw(ctx, state, t); return; }

  // ---- playing ----
  state.timeLeft -= dt;
  if (state.timeLeft <= 0) {
    state.timeLeft = 0;
    state.screen = 'fulltime';
    state.halfLabel = 'FULL TIME';
    draw(ctx, state, t);
    
    return;
  }
  state.halfLabel = state.timeLeft > CFG.MATCH_SECONDS / 2 ? '1ST HALF' : '2ND HALF';
  if (state.tackleCd > 0) state.tackleCd -= dt;
  if (state.shieldT > 0) state.shieldT -= dt;
  if (state.actionCd > 0) state.actionCd -= dt;

  const controlled = state.players.find((p) => p.controlled);
  const owner = state.ballOwner;

  // Controlled player movement + stamina.
  if (controlled) {
    const mv = input.moveVector();
    const sprinting = input.down('l') && (mv.x !== 0 || mv.y !== 0) && controlled.stamina > 0;
    if (sprinting) controlled.stamina = Math.max(0, controlled.stamina - CFG.STAMINA_DRAIN * dt);
    else controlled.stamina = Math.min(100, controlled.stamina + CFG.STAMINA_REGEN * dt);
    let speed = owner === controlled ? CFG.DRIBBLE_SPEED : CFG.WALK_SPEED;
    if (sprinting) speed = CFG.SPRINT_SPEED;
    if (controlled.stamina < CFG.LOW_STAMINA) speed *= 0.72;
    controlled.vx = mv.x * speed;
    controlled.vy = mv.y * speed;
    if (mv.x !== 0 || mv.y !== 0) controlled.face = Math.atan2(mv.y, mv.x);
  }

  // AI.
  updateCpu(state.players, state, dt);
  updateTeammates(state.players, state, dt);
  updateKeeper(state.players, state, dt);

  // Integrate players, clamp to the pitch (allow the goal mouth strip).
  for (const p of state.players) {
    p.x = clamp(p.x + p.vx * dt, P.x - 10, P.x + P.w + 10);
    p.y = clamp(p.y + p.vy * dt, P.y + 10, P.y + P.h - 10);
  }

  // Pass / shoot from keyboard (edge-triggered).
  if (owner && owner.team === 'you') {
    if (pressed('j') || pressed(' ')) {
      doPass(state, Math.cos(owner.face), Math.sin(owner.face));
    } else if (pressed('k') || pressed('Shift')) {
      const g = goalCentre('you');
      doShoot(state, g.x, g.y + (owner.y - CY) * 0.25);
    }
    // Mouse click: shoot if clicking near the opponent goal, else pass that way.
    for (const c of input.takeClicks()) {
      const g = goalCentre('you');
      if (dist(c.x, c.y, g.x, g.y) < 230) doShoot(state, c.x, c.y);
      else doPass(state, c.x - owner.x, c.y - owner.y);
    }
  } else {
    input.takeClicks();
  }

  // AI pending shot (CPU carrier in range).
  if (state.pendingShot) {
    const s = state.pendingShot;
    state.pendingShot = null;
    if (state.ballOwner === s.by) doShoot(state, s.tx, s.ty);
  }

  // Ball: dribble with owner, or free physics.
  if (state.ballOwner) {
    const o = state.ballOwner;
    state.ball.x = o.x + Math.cos(o.face) * 20;
    state.ball.y = o.y + Math.sin(o.face) * 20;
    state.ball.z = 0;
  } else {
    updateBall(state.ball, dt);
    bounceBall(state.ball);
    // Goalkeeper save: a fast ball heading for goal near a GK gets parried out.
    for (const gk of state.players.filter((p) => p.role === 'gk')) {
      if (gk.saveCd > 0) { gk.saveCd -= dt; continue; }
      const towardGoal = gk.team === 'you' ? state.ball.vx < -150 : state.ball.vx > 150;
      const nearGoal = gk.team === 'you' ? state.ball.x < P.x + 130 : state.ball.x > P.x + P.w - 130;
      if (towardGoal && nearGoal && dist(state.ball.x, state.ball.y, gk.x, gk.y) < 50) {
        state.ball.vx = (gk.team === 'you' ? 1 : -1) * Math.abs(state.ball.vx) * 0.6;
        state.ball.vy += (state.ball.y - gk.y) * 3;
        state.ball.vz = 140;
        state.passTarget = null;
        gk.saveCd = 1.0;
      }
    }
    // Pickup: intended receiver, or anyone close to a slow ball.
    const speed = Math.hypot(state.ball.vx, state.ball.vy);
    let taker = null;
    if (state.passTarget) {
      // Pass in flight: only the receiver, or a very tight interception, can take it.
      if (dist(state.ball.x, state.ball.y, state.passTarget.x, state.passTarget.y) < 26) {
        taker = state.passTarget;
      } else {
        const foeTeam = state.passTarget.team === 'you' ? 'cpu' : 'you';
        const foe = nearestTo(state.players, foeTeam, state.ball.x, state.ball.y);
        if (foe && dist(foe.x, foe.y, state.ball.x, state.ball.y) < 14) taker = foe;
      }
    } else if (speed < 300) {
      const youNear = nearestTo(state.players, 'you', state.ball.x, state.ball.y);
      const cpuNear = nearestTo(state.players, 'cpu', state.ball.x, state.ball.y);
      const dYou = youNear ? dist(youNear.x, youNear.y, state.ball.x, state.ball.y) : Infinity;
      const dCpu = cpuNear ? dist(cpuNear.x, cpuNear.y, state.ball.x, state.ball.y) : Infinity;
      if (dYou < CFG.POSSESS_DIST && dYou <= dCpu) taker = youNear;
      else if (dCpu < CFG.POSSESS_DIST) taker = cpuNear;
    }
    if (taker) gainPossession(state, taker);
  }

  // Tackle: nearest opponent to the carrier steals on contact.
  if (state.ballOwner && state.tackleCd <= 0 && state.shieldT <= 0) {
    const carrier = state.ballOwner;
    const foeTeam = carrier.team === 'you' ? 'cpu' : 'you';
    const foe = nearestTo(state.players, foeTeam, carrier.x, carrier.y);
    if (foe && dist(foe.x, foe.y, carrier.x, carrier.y) < CFG.TACKLE_DIST) {
      gainPossession(state, foe);
      state.tackleCd = 0.8;
    }
  }

  // Goal?
  const scorer = checkGoal(state.ball);
  if (scorer) { onGoal(state, scorer); draw(ctx, state, t); return; }

  draw(ctx, state, t);
  
}

let last = performance.now();
// Debug hook (read-only state snapshot for automated smoke tests).
window.__dbg = () => ({
  screen: state.screen,
  score: { ...state.score },
  timeLeft: Math.round(state.timeLeft),
  ballOwner: state.ballOwner ? `${state.ballOwner.team}:${state.ballOwner.role}` : null,
  controlled: state.players.filter((p) => p.controlled).map((p) => `${p.team}:${p.role}`),
  ball: { x: Math.round(state.ball.x), y: Math.round(state.ball.y) },
});
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
  last = now;
  step(dt);
  input.clearPressed();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
