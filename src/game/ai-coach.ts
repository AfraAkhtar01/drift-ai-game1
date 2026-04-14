// AI Coach - provides real-time feedback, analyzes driving style, and adapts difficulty

import type { CarState, CarConfig } from './physics';

export type DrivingStyle = 'aggressive' | 'balanced' | 'careful';

export interface AICoachState {
  messages: { text: string; timestamp: number; type: 'praise' | 'warning' | 'tip' }[];
  drivingStyle: DrivingStyle;
  crashCount: number;
  totalDrifts: number;
  avgSpeed: number;
  speedSamples: number;
  lastMessageTime: number;
  consecutiveCrashes: number;
  lastCrashLocation: { x: number; z: number } | null;
  suggestedGrip: number;
}

export function createCoachState(): AICoachState {
  return {
    messages: [],
    drivingStyle: 'balanced',
    crashCount: 0,
    totalDrifts: 0,
    avgSpeed: 0,
    speedSamples: 0,
    lastMessageTime: 0,
    consecutiveCrashes: 0,
    lastCrashLocation: null,
    suggestedGrip: 0.7,
  };
}

function addMessage(coach: AICoachState, text: string, type: 'praise' | 'warning' | 'tip', now: number): AICoachState {
  const next = { ...coach };
  next.messages = [...coach.messages.slice(-4), { text, timestamp: now, type }];
  next.lastMessageTime = now;
  return next;
}

export function updateCoach(
  coach: AICoachState,
  car: CarState,
  collided: boolean,
  now: number
): AICoachState {
  let next = { ...coach };
  const timeSinceMsg = now - next.lastMessageTime;
  const minInterval = 3; // seconds between messages

  // Track average speed
  next.speedSamples++;
  next.avgSpeed = (next.avgSpeed * (next.speedSamples - 1) + Math.abs(car.speed)) / next.speedSamples;

  // Collision handling
  if (collided) {
    next.crashCount++;
    next.consecutiveCrashes++;
    next.lastCrashLocation = { x: car.x, z: car.z };

    if (timeSinceMsg > 1) {
      if (next.consecutiveCrashes >= 3) {
        next = addMessage(next, '⚠️ Watch out! Slow down before the walls.', 'warning', now);
        next.suggestedGrip = Math.min(1, next.suggestedGrip + 0.05);
      } else {
        const crashMsgs = ['💥 Wall hit! Try wider turns.', '🚧 Easy on the speed near edges!', '💢 Ouch! Brake earlier.'];
        next = addMessage(next, crashMsgs[next.crashCount % crashMsgs.length], 'warning', now);
      }
    }
  } else {
    next.consecutiveCrashes = 0;
  }

  // Drift praise
  if (car.isDrifting && Math.abs(car.driftAngle) > 0.3 && car.comboMultiplier >= 2 && timeSinceMsg > minInterval) {
    const driftMsgs = ['🔥 Nice drift!', '🏆 Sick angle!', '💨 Keep it sideways!', '⚡ Drift combo x' + car.comboMultiplier + '!'];
    next = addMessage(next, driftMsgs[Math.floor(Math.random() * driftMsgs.length)], 'praise', now);
    next.totalDrifts++;
  }

  // Speed warning
  if (Math.abs(car.speed) > 65 && timeSinceMsg > minInterval) {
    next = addMessage(next, '🏎️ Too fast! Control your speed.', 'warning', now);
  }

  // Driving style analysis (every 10 seconds)
  if (next.speedSamples % 600 === 0 && next.speedSamples > 0) {
    if (next.avgSpeed > 50 && next.crashCount > 5) {
      next.drivingStyle = 'aggressive';
      if (timeSinceMsg > minInterval) {
        next = addMessage(next, '🎯 Aggressive style detected. Try smoother lines!', 'tip', now);
      }
    } else if (next.avgSpeed < 20) {
      next.drivingStyle = 'careful';
      if (timeSinceMsg > minInterval) {
        next = addMessage(next, '💡 Don\'t be afraid to push harder!', 'tip', now);
      }
    } else {
      next.drivingStyle = 'balanced';
    }
  }

  // Mistake prediction - warn near previous crash location
  if (next.lastCrashLocation && next.consecutiveCrashes >= 2) {
    const dist = Math.sqrt(
      (car.x - next.lastCrashLocation.x) ** 2 +
      (car.z - next.lastCrashLocation.z) ** 2
    );
    if (dist < 15 && Math.abs(car.speed) > 30 && timeSinceMsg > minInterval) {
      next = addMessage(next, '⚠️ Careful! You crashed here before.', 'warning', now);
    }
  }

  // Adaptive difficulty
  if (next.crashCount > 10 && next.suggestedGrip < 0.9) {
    next.suggestedGrip = 0.85;
  } else if (next.crashCount < 3 && next.totalDrifts > 10) {
    next.suggestedGrip = 0.55;
  }

  // Fade old messages
  next.messages = next.messages.filter(m => now - m.timestamp < 5);

  return next;
}

export function adaptConfig(config: CarConfig, coach: AICoachState): CarConfig {
  return {
    ...config,
    gripLevel: coach.suggestedGrip,
  };
}
