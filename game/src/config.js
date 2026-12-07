// Pitch, teams, match and tuning constants for the soccer game.
export const CFG = {
  W: 1280,
  H: 720,
  // Pitch rectangle (inside the crowd stands).
  PITCH: { x: 40, y: 84, w: 1200, h: 592 },
  GOAL_W: 26,          // goal depth drawn outside the pitch
  GOAL_MOUTH: 150,     // goal mouth height
  MATCH_SECONDS: 180,  // single 3-minute match
  GOAL_CELEBRATE_S: 3.0,
  PLAYER_R: 13,
  BALL_R: 9,
  WALK_SPEED: 205,
  SPRINT_SPEED: 300,
  DRIBBLE_SPEED: 185,
  PASS_SPEED: 520,
  SHOT_SPEED: 780,
  BALL_FRICTION: 0.55,   // per-second velocity damping while rolling
  BALL_BOUNCE: 0.62,
  TACKLE_DIST: 20,
  POSSESS_DIST: 22,
  STAMINA_DRAIN: 34,     // per second while sprinting
  STAMINA_REGEN: 16,     // per second while not sprinting
  LOW_STAMINA: 25,       // below this the player is slowed
  TEAMS: {
    you: { shirt: '#e8202a', shorts: '#ffffff', socks: '#e8202a', trim: '#7d0d14', name: 'YOU', label: 'YOU' },
    cpu: { shirt: '#1e6ff2', shorts: '#0b2f6b', socks: '#1e6ff2', trim: '#0b2f6b', name: 'CPU', label: 'CPU' },
  },
};
