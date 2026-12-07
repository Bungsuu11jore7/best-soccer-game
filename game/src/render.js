// All canvas drawing: pitch, crowd, players, ball, HUD and screens.
import { CFG } from './config.js';

const P = CFG.PITCH;
const CY = P.y + P.h / 2;

function fmtClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export function drawCrowd(ctx, crowd, t, excitement) {
  // Stands: dark bands above and below the pitch, filled with spectator dots.
  ctx.fillStyle = '#17233d';
  ctx.fillRect(0, 44, CFG.W, 40);
  ctx.fillRect(0, CFG.H - 44, CFG.W, 44);
  for (const c of crowd) {
    const jump = excitement > 0.05 ? Math.abs(Math.sin(t * 9 + c.phase)) * 18 * excitement : 0;
    ctx.fillStyle = c.color;
    ctx.beginPath();
    ctx.arc(c.x, c.y - jump, 3.8, 0, Math.PI * 2);
    ctx.fill();
  }
  // Stand railings.
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(0, 82, CFG.W, 2);
  ctx.fillRect(0, CFG.H - 46, CFG.W, 2);
}

function drawPitch(ctx) {
  // Striped grass.
  const stripes = 10;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 ? '#2f9e44' : '#37b24d';
    ctx.fillRect(P.x + (P.w / stripes) * i, P.y, P.w / stripes + 1, P.h);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 3;
  ctx.strokeRect(P.x, P.y, P.w, P.h);
  // Halfway line + centre circle + spot.
  ctx.beginPath(); ctx.moveTo(P.x + P.w / 2, P.y); ctx.lineTo(P.x + P.w / 2, P.y + P.h); ctx.stroke();
  ctx.beginPath(); ctx.arc(P.x + P.w / 2, CY, 78, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(P.x + P.w / 2, CY, 5, 0, Math.PI * 2); ctx.fill();
  // Penalty + goal boxes, both ends.
  for (const side of [0, 1]) {
    const x0 = side === 0 ? P.x : P.x + P.w;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(Math.min(x0, x0 + dir * 150), CY - 130, 150, 260);
    ctx.strokeRect(Math.min(x0, x0 + dir * 56), CY - 70, 56, 140);
    ctx.beginPath(); ctx.arc(x0 + dir * 100, CY, 5, 0, Math.PI * 2); ctx.fill(); // penalty spot
  }
  // Corner arcs (quarter-circles inside the pitch).
  const corners = [
    { cx: P.x, cy: P.y, a0: 0, a1: Math.PI / 2 },
    { cx: P.x, cy: P.y + P.h, a0: -Math.PI / 2, a1: 0 },
    { cx: P.x + P.w, cy: P.y, a0: Math.PI / 2, a1: Math.PI },
    { cx: P.x + P.w, cy: P.y + P.h, a0: Math.PI, a1: Math.PI * 1.5 },
  ];
  for (const c of corners) {
    ctx.beginPath();
    ctx.arc(c.cx, c.cy, 18, c.a0, c.a1);
    ctx.stroke();
  }
}

function drawGoals(ctx) {
  for (const side of [0, 1]) {
    const x0 = side === 0 ? P.x - CFG.GOAL_W : P.x + P.w;
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.fillRect(x0, CY - CFG.GOAL_MOUTH / 2, CFG.GOAL_W, 6);
    ctx.fillRect(x0, CY + CFG.GOAL_MOUTH / 2 - 6, CFG.GOAL_W, 6);
    ctx.fillRect(side === 0 ? x0 : x0 + CFG.GOAL_W - 5, CY - CFG.GOAL_MOUTH / 2, 5, CFG.GOAL_MOUTH);
    // Net mesh.
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      ctx.beginPath(); ctx.moveTo(x0 + (CFG.GOAL_W / 4) * i, CY - CFG.GOAL_MOUTH / 2); ctx.lineTo(x0 + (CFG.GOAL_W / 4) * i, CY + CFG.GOAL_MOUTH / 2); ctx.stroke();
    }
    for (let i = 1; i < 6; i++) {
      ctx.beginPath(); ctx.moveTo(x0, CY - CFG.GOAL_MOUTH / 2 + (CFG.GOAL_MOUTH / 6) * i); ctx.lineTo(x0 + CFG.GOAL_W, CY - CFG.GOAL_MOUTH / 2 + (CFG.GOAL_MOUTH / 6) * i); ctx.stroke();
    }
    ctx.lineWidth = 3;
  }
}

function drawPlayer(ctx, p, t) {
  const team = CFG.TEAMS[p.team];
  const bob = p.celebrate ? Math.abs(Math.sin(t * 10 + p.x)) * 8 : 0;
  const x = p.x, y = p.y - bob;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath(); ctx.ellipse(p.x, p.y + 13, 13, 5, 0, 0, Math.PI * 2); ctx.fill();
  // Legs (socks) + body (shirt) + head.
  ctx.fillStyle = team.shorts;
  ctx.fillRect(x - 7, y + 2, 6, 12);
  ctx.fillRect(x + 1, y + 2, 6, 12);
  ctx.fillStyle = team.shirt;
  ctx.beginPath(); ctx.arc(x, y - 2, CFG.PLAYER_R, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = team.trim; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y - 2, CFG.PLAYER_R, 0, Math.PI * 2); ctx.stroke();
  // Shirt number dot + skin head.
  ctx.fillStyle = '#ffd8a8';
  ctx.beginPath(); ctx.arc(x, y - CFG.PLAYER_R - 7, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#222';
  ctx.beginPath(); ctx.arc(x, y - CFG.PLAYER_R - 10, 7, Math.PI, Math.PI * 2); ctx.fill();
  // Facing tick.
  ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + Math.cos(p.face) * (CFG.PLAYER_R - 2), y - 2 + Math.sin(p.face) * (CFG.PLAYER_R - 2));
  ctx.lineTo(x + Math.cos(p.face) * (CFG.PLAYER_R + 5), y - 2 + Math.sin(p.face) * (CFG.PLAYER_R + 5));
  ctx.stroke();
}

function drawBall(ctx, ball, t) {
  // Shadow shrinks as the ball rises; ball grows slightly as it rises.
  const lift = ball.z || 0;
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.ellipse(ball.x, ball.y + 7, Math.max(3, 9 - lift * 0.05), Math.max(2, 4 - lift * 0.02), 0, 0, Math.PI * 2); ctx.fill();
  const r = CFG.BALL_R + lift * 0.06;
  const by = ball.y - lift;
  // Motion trail when fast.
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > 260) {
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(ball.x - (ball.vx / speed) * 26, by - (ball.vy / speed) * 26);
    ctx.lineTo(ball.x, by);
    ctx.stroke();
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(ball.x, by, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#111'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(ball.x, by, r, 0, Math.PI * 2); ctx.stroke();
  // Black patches.
  ctx.fillStyle = '#111';
  ctx.beginPath(); ctx.arc(ball.x, by, r * 0.32, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(ball.x - r * 0.55, by - r * 0.4, r * 0.18, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(ball.x + r * 0.5, by + r * 0.45, r * 0.18, 0, Math.PI * 2); ctx.fill();
}

function drawHud(ctx, state) {
  const flash = state.goalFlash > 0 && Math.floor(state.goalFlash * 6) % 2 === 0;
  // Scoreboard pill, top centre — always visible.
  ctx.fillStyle = flash ? '#ffd43b' : 'rgba(10,15,30,0.88)';
  ctx.beginPath();
  ctx.roundRect(CFG.W / 2 - 230, 4, 460, 38, 10);
  ctx.fill();
  ctx.fillStyle = flash ? '#111' : '#fff';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`YOU ${state.score.you}  -  ${state.score.cpu} CPU`, CFG.W / 2 - 70, 24);
  ctx.fillStyle = flash ? '#111' : '#ffd43b';
  ctx.fillText(fmtClock(state.timeLeft), CFG.W / 2 + 165, 24);
  // Half label, left.
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(state.halfLabel, 16, 24);
  // Possession hint, right.
  ctx.textAlign = 'right';
  ctx.fillText(state.ballOwner ? (state.ballOwner.team === 'you' ? 'YOUR BALL' : 'CPU BALL') : 'LOOSE BALL', CFG.W - 16, 24);
}

function banner(ctx, text, sub, color) {
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(0, 0, CFG.W, CFG.H);
  ctx.fillStyle = color;
  ctx.font = 'bold 84px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, CFG.W / 2, CFG.H / 2 - 30);
  if (sub) {
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText(sub, CFG.W / 2, CFG.H / 2 + 44);
  }
}

export function draw(ctx, state, t) {
  ctx.clearRect(0, 0, CFG.W, CFG.H);
  ctx.fillStyle = '#0d1b2e';
  ctx.fillRect(0, 0, CFG.W, CFG.H);
  drawCrowd(ctx, state.crowd, t, state.excitement);
  drawPitch(ctx);
  drawGoals(ctx);
  // Draw players sorted by y so nearer ones overlap correctly; ball after.
  const sorted = [...state.players].sort((a, b) => a.y - b.y);
  for (const p of sorted) drawPlayer(ctx, p, t);
  drawBall(ctx, state.ball, t);
  // Controlled-player ring + stamina bar, drawn last so it is never hidden
  // behind an overlapping opponent.
  const controlled = state.players.find((p) => p.controlled);
  if (controlled) {
    const bob = controlled.celebrate ? Math.abs(Math.sin(t * 10 + controlled.x)) * 8 : 0;
    const cx = controlled.x, cy = controlled.y - bob;
    ctx.strokeStyle = '#ffd43b';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx, cy - 2, CFG.PLAYER_R + 6, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(cx - 18, cy + 20, 36, 6);
    ctx.fillStyle = controlled.stamina > CFG.LOW_STAMINA ? '#69db7c' : '#ffa94d';
    ctx.fillRect(cx - 17, cy + 21, 34 * Math.max(0, controlled.stamina) / 100, 4);
  }
  drawHud(ctx, state);

  if (state.screen === 'title') {
    ctx.fillStyle = 'rgba(0,0,0,0.8)';
    ctx.fillRect(0, 120, CFG.W, 250);
    ctx.fillStyle = '#ffd43b';
    ctx.font = 'bold 64px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SOCCER SHOWDOWN', CFG.W / 2, 190);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText('YOU (red)  vs  CPU (blue)  —  3-minute match', CFG.W / 2, 244);
    ctx.font = '22px sans-serif';
    ctx.fillText('WASD / Arrows — move    J / Space — pass    K / Shift — shoot', CFG.W / 2, 288);
    ctx.fillText('L — sprint    Click — pass / shoot toward click    R — restart', CFG.W / 2, 320);
    ctx.fillStyle = '#ffd43b';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('Press ENTER or click to kick off', CFG.W / 2, 352);
  } else if (state.screen === 'goal') {
    banner(ctx, 'GOAL!', state.lastScorer === 'you' ? 'You scored!  Crowd goes wild!' : 'CPU scored.', state.lastScorer === 'you' ? '#ffd43b' : '#74c0fc');
  } else if (state.screen === 'fulltime') {
    const verdict = state.score.you > state.score.cpu ? 'YOU WIN!' : state.score.you < state.score.cpu ? 'YOU LOSE' : 'DRAW';
    const color = state.score.you > state.score.cpu ? '#69db7c' : state.score.you < state.score.cpu ? '#ff6b6b' : '#ffd43b';
    ctx.fillStyle = 'rgba(0,0,0,0.8)';
    ctx.fillRect(0, 130, CFG.W, 260);
    ctx.fillStyle = color;
    ctx.font = 'bold 72px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('FULL TIME', CFG.W / 2, 196);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 44px sans-serif';
    ctx.fillText(`${verdict}   YOU ${state.score.you} - ${state.score.cpu} CPU`, CFG.W / 2, 268);
    ctx.font = '24px sans-serif';
    ctx.fillText('Press R to play again', CFG.W / 2, 330);
    ctx.fillText('3-minute match  •  Red = you, Blue = CPU', CFG.W / 2, 362);
  }
}
