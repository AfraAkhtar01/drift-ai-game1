// Car physics engine for drift simulator

export interface CarState {
  x: number;
  z: number;
  rotation: number; // heading in radians
  speed: number;
  driftAngle: number;
  steerAngle: number;
  isDrifting: boolean;
  driftScore: number;
  comboMultiplier: number;
  comboDuration: number;
  totalScore: number;
  xp: number;
  level: number;
  topSpeed: number;
}

export interface CarConfig {
  maxSpeed: number;
  acceleration: number;
  brakeForce: number;
  friction: number;
  steerSpeed: number;
  maxSteer: number;
  driftFriction: number;
  gripLevel: number; // 0-1, lower = more drift
}

export interface InputState {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  drift: boolean;
}

export const DEFAULT_CONFIG: CarConfig = {
  maxSpeed: 80,
  acceleration: 25,
  brakeForce: 40,
  friction: 0.98,
  steerSpeed: 3.0,
  maxSteer: 0.04,
  driftFriction: 0.96,
  gripLevel: 0.7,
};

export function createCarState(): CarState {
  return {
    x: 0, z: 0,
    rotation: 0,
    speed: 0,
    driftAngle: 0,
    steerAngle: 0,
    isDrifting: false,
    driftScore: 0,
    comboMultiplier: 1,
    comboDuration: 0,
    totalScore: 0,
    xp: 0,
    level: 1,
    topSpeed: 0,
  };
}

export function updateCar(
  car: CarState,
  input: InputState,
  config: CarConfig,
  dt: number,
  weatherGrip: number = 1
): CarState {
  const next = { ...car };
  const effectiveGrip = config.gripLevel * weatherGrip;

  // Acceleration / braking
  if (input.forward) {
    next.speed += config.acceleration * dt;
  }
  if (input.backward) {
    next.speed -= config.brakeForce * dt;
  }

  // Clamp speed
  next.speed = Math.max(-config.maxSpeed * 0.3, Math.min(config.maxSpeed, next.speed));

  // Friction
  if (!input.forward && !input.backward) {
    next.speed *= config.friction;
  }

  // Steering
  if (Math.abs(next.speed) > 0.5) {
    const steerFactor = input.drift ? 1.5 : 1;
    if (input.left) {
      next.steerAngle = Math.min(next.steerAngle + config.steerSpeed * dt * steerFactor, config.maxSteer * steerFactor);
    } else if (input.right) {
      next.steerAngle = Math.max(next.steerAngle - config.steerSpeed * dt * steerFactor, -config.maxSteer * steerFactor);
    } else {
      next.steerAngle *= 0.85;
    }

    const turnRate = next.steerAngle * (next.speed / config.maxSpeed);
    next.rotation += turnRate;
  } else {
    next.steerAngle *= 0.9;
  }

  // Drift mechanics
  const wasDrifting = next.isDrifting;
  if (input.drift && Math.abs(next.speed) > 15) {
    next.isDrifting = true;
    next.driftAngle += next.steerAngle * 2.5;
    next.driftAngle *= 0.95;
    next.speed *= config.driftFriction;
  } else {
    next.isDrifting = false;
    next.driftAngle *= 0.85 * effectiveGrip;
  }

  // Limit drift angle
  next.driftAngle = Math.max(-1.2, Math.min(1.2, next.driftAngle));

  // Movement
  const moveAngle = next.rotation + next.driftAngle * 0.3;
  next.x += Math.sin(moveAngle) * next.speed * dt;
  next.z += Math.cos(moveAngle) * next.speed * dt;

  // Drift scoring
  const absDrift = Math.abs(next.driftAngle);
  if (next.isDrifting && absDrift > 0.1 && Math.abs(next.speed) > 10) {
    const driftPoints = absDrift * Math.abs(next.speed) * next.comboMultiplier * dt * 10;
    next.driftScore += driftPoints;
    next.comboDuration += dt;
    if (next.comboDuration > 2) next.comboMultiplier = Math.min(5, 1 + Math.floor(next.comboDuration / 2));
  } else if (wasDrifting && !next.isDrifting) {
    // End combo, add to total
    next.totalScore += Math.floor(next.driftScore);
    next.xp += Math.floor(next.driftScore * 0.1);
    next.driftScore = 0;
    next.comboMultiplier = 1;
    next.comboDuration = 0;
  }

  // Level up
  const xpNeeded = next.level * 500;
  if (next.xp >= xpNeeded) {
    next.xp -= xpNeeded;
    next.level += 1;
  }

  // Track top speed
  if (Math.abs(next.speed) > next.topSpeed) next.topSpeed = Math.abs(next.speed);

  // Near-zero stop
  if (Math.abs(next.speed) < 0.1 && !input.forward && !input.backward) {
    next.speed = 0;
  }

  return next;
}

// Wall collision (arena bounds)
export function checkBounds(car: CarState, arenaSize: number): { car: CarState; collided: boolean } {
  const half = arenaSize / 2;
  let collided = false;
  const next = { ...car };

  if (Math.abs(next.x) > half) {
    next.x = Math.sign(next.x) * half;
    next.speed *= -0.3;
    collided = true;
  }
  if (Math.abs(next.z) > half) {
    next.z = Math.sign(next.z) * half;
    next.speed *= -0.3;
    collided = true;
  }

  return { car: next, collided };
}
