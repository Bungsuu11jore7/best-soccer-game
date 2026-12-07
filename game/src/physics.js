// Ball physics: rolling friction, pitch-bounds bounce, goal detection.
import { CFG } from './config.js';

const P = CFG.PITCH;

// Advance the ball one step. Ball has x,y (ground) and z (height) + vz.
export function updateBall(ball, dt) {
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.z += ball.vz * dt;
  if (ball.z > 0 || ball.vz !== 0) {
    ball.vz -= 520 * dt; // gravity on the "rise"
    if (ball.z <= 0) { ball.z = 0; ball.vz = 0; }
  }
  // Rolling friction (less while airborne).
  const damp = ball.z > 1 ? 0.12 : CFG.BALL_FRICTION;
  const f = Math.max(0, 1 - damp * dt);
  ball.vx *= f; ball.vy *= f;
  if (Math.hypot(ball.vx, ball.vy) < 6) { ball.vx = 0; ball.vy = 0; }
}

// Bounce off the pitch bounds, except through the goal mouths.
export function bounceBall(ball) {
  const cy = P.y + P.h / 2;
  const inMouth = Math.abs(ball.y - cy) < CFG.GOAL_MOUTH / 2;
  const leftGoal = P.x - CFG.GOAL_W;
  const rightGoal = P.x + P.w + CFG.GOAL_W;
  if (ball.x - CFG.BALL_R < P.x && !inMouth) { ball.x = P.x + CFG.BALL_R; ball.vx = Math.abs(ball.vx) * CFG.BALL_BOUNCE; }
  if (ball.x + CFG.BALL_R > P.x + P.w && !inMouth) { ball.x = P.x + P.w - CFG.BALL_R; ball.vx = -Math.abs(ball.vx) * CFG.BALL_BOUNCE; }
  if (ball.y - CFG.BALL_R < P.y) { ball.y = P.y + CFG.BALL_R; ball.vy = Math.abs(ball.vy) * CFG.BALL_BOUNCE; }
  if (ball.y + CFG.BALL_R > P.y + P.h) { ball.y = P.y + P.h - CFG.BALL_R; ball.vy = -Math.abs(ball.vy) * CFG.BALL_BOUNCE; }
  // Keep the ball from escaping far behind the goal line.
  if (ball.x < leftGoal) { ball.x = leftGoal; ball.vx = Math.abs(ball.vx) * 0.4; }
  if (ball.x > rightGoal) { ball.x = rightGoal; ball.vx = -Math.abs(ball.vx) * 0.4; }
}

// Returns 'you' | 'cpu' | null when the ball fully crosses a goal line in the mouth.
export function checkGoal(ball) {
  const cy = P.y + P.h / 2;
  if (Math.abs(ball.y - cy) > CFG.GOAL_MOUTH / 2 - 4) return null;
  if (ball.x < P.x - 4) return 'cpu'; // ball in YOU's goal (left) -> CPU scores
  if (ball.x > P.x + P.w + 4) return 'you'; // ball in CPU's goal (right) -> YOU score
  return null;
}

export function goalCentre(team) {
  const cy = P.y + P.h / 2;
  return team === 'you'
    ? { x: P.x + P.w, y: cy }   // YOU attack the right goal
    : { x: P.x, y: cy };        // CPU attack the left goal
}

export function dist(ax, ay, bx, by) { return Math.hypot(ax - bx, ay - by); }
export function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
