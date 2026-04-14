import { type CarState } from '../game/physics';
import type { AICoachState } from '../game/ai-coach';

interface GameUIProps {
  car: CarState;
  coach: AICoachState;
  weather: 'dry' | 'rain';
  timeOfDay: 'day' | 'night';
  cameraMode: 'third' | 'top';
  paused: boolean;
  onToggleWeather: () => void;
  onToggleTime: () => void;
  onToggleCamera: () => void;
  onPause: () => void;
  onRestart: () => void;
  onQuit: () => void;
}

export default function GameUI({
  car, coach, weather, timeOfDay, cameraMode, paused,
  onToggleWeather, onToggleTime, onToggleCamera, onPause, onRestart, onQuit,
}: GameUIProps) {
  const speedKmh = Math.abs(Math.round(car.speed * 3.6));
  const driftDeg = Math.abs(Math.round((car.driftAngle * 180) / Math.PI));
  const speedPercent = Math.min(100, (speedKmh / 280) * 100);
  const xpPercent = Math.min(100, (car.xp / (car.level * 500)) * 100);

  return (
    <div className="pointer-events-none absolute inset-0 z-10">
      {/* Top bar - responsive */}
      <div className="flex items-start justify-between p-2 md:p-4">
        {/* Settings buttons - hidden on mobile (touch controls handle pause) */}
        <div className="game-panel pointer-events-auto hidden gap-1.5 px-2 py-1.5 md:flex">
          <button onClick={onToggleWeather} className="rounded px-2 py-1 text-xs transition-colors hover:bg-muted" style={{ fontFamily: 'var(--font-display)' }}>
            {weather === 'dry' ? '☀️' : '🌧️'}
          </button>
          <button onClick={onToggleTime} className="rounded px-2 py-1 text-xs transition-colors hover:bg-muted" style={{ fontFamily: 'var(--font-display)' }}>
            {timeOfDay === 'day' ? '🌅' : '🌙'}
          </button>
          <button onClick={onToggleCamera} className="rounded px-2 py-1 text-xs transition-colors hover:bg-muted" style={{ fontFamily: 'var(--font-display)' }}>
            {cameraMode === 'third' ? '🎥' : '🔝'}
          </button>
        </div>

        {/* Score - center top */}
        <div className="game-panel px-4 py-2 text-center md:px-6 md:py-3">
          <div className="drift-score-text text-xl font-black md:text-3xl" style={{ fontFamily: 'var(--font-display)' }}>
            {car.totalScore.toLocaleString()}
          </div>
          <div className="text-[10px] text-muted-foreground md:text-xs">SCORE</div>
          {/* XP bar */}
          <div className="mt-1 flex items-center gap-2">
            <span className="neon-text text-[10px] md:text-xs">LV{car.level}</span>
            <div className="h-1 w-16 overflow-hidden rounded-full bg-muted md:w-24">
              <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${xpPercent}%` }} />
            </div>
          </div>
        </div>

        {/* Pause/Quit - desktop */}
        <div className="game-panel pointer-events-auto hidden gap-1.5 px-2 py-1.5 md:flex">
          <button onClick={onPause} className="rounded px-2 py-1 text-xs transition-colors hover:bg-muted" style={{ fontFamily: 'var(--font-display)' }}>
            {paused ? '▶' : '⏸'}
          </button>
          <button onClick={onRestart} className="rounded px-2 py-1 text-xs transition-colors hover:bg-muted" style={{ fontFamily: 'var(--font-display)' }}>
            🔄
          </button>
          <button onClick={onQuit} className="rounded px-2 py-1 text-xs transition-colors hover:bg-muted" style={{ fontFamily: 'var(--font-display)' }}>
            ✕
          </button>
        </div>
      </div>

      {/* Speedometer - bottom left */}
      <div className="absolute bottom-14 left-2 md:bottom-6 md:left-6">
        <div className="game-panel px-3 py-2 md:px-5 md:py-4">
          {/* Circular speed gauge */}
          <div className="relative flex items-center justify-center">
            <svg width="80" height="50" viewBox="0 0 80 50" className="md:hidden">
              <path d="M 10 45 A 35 35 0 0 1 70 45" fill="none" stroke="var(--muted)" strokeWidth="4" strokeLinecap="round" />
              <path d="M 10 45 A 35 35 0 0 1 70 45" fill="none"
                stroke={speedKmh > 200 ? 'var(--destructive)' : 'var(--speed-gauge)'}
                strokeWidth="4" strokeLinecap="round"
                strokeDasharray={`${speedPercent * 1.1} 200`}
              />
            </svg>
            <svg width="120" height="70" viewBox="0 0 120 70" className="hidden md:block">
              <path d="M 15 65 A 50 50 0 0 1 105 65" fill="none" stroke="var(--muted)" strokeWidth="5" strokeLinecap="round" />
              <path d="M 15 65 A 50 50 0 0 1 105 65" fill="none"
                stroke={speedKmh > 200 ? 'var(--destructive)' : 'var(--speed-gauge)'}
                strokeWidth="5" strokeLinecap="round"
                strokeDasharray={`${speedPercent * 1.5} 300`}
              />
            </svg>
            <div className="absolute bottom-0 text-center">
              <div className="speed-text text-2xl font-black md:text-4xl" style={{ fontFamily: 'var(--font-display)' }}>
                {speedKmh}
              </div>
              <div className="text-[8px] text-muted-foreground md:text-[10px]">KM/H</div>
            </div>
          </div>
        </div>
      </div>

      {/* Drift meter - bottom center */}
      {car.isDrifting && (
        <div className="absolute bottom-20 left-1/2 -translate-x-1/2 md:bottom-6">
          <div className="game-panel animate-pulse px-4 py-2 text-center md:px-6 md:py-3">
            <div className="drift-score-text text-lg font-black md:text-2xl" style={{ fontFamily: 'var(--font-display)' }}>
              🔥 DRIFT {driftDeg}°
            </div>
            <div className="neon-text text-base font-bold md:text-lg" style={{ fontFamily: 'var(--font-display)' }}>
              +{Math.floor(car.driftScore)} ×{car.comboMultiplier}
            </div>
            {/* Combo bar */}
            <div className="mx-auto mt-1 h-1 w-20 overflow-hidden rounded-full bg-muted md:w-28">
              <div 
                className="h-full rounded-full bg-accent transition-all" 
                style={{ width: `${Math.min(100, car.comboDuration * 20)}%` }} 
              />
            </div>
          </div>
        </div>
      )}

      {/* Driving style - bottom right (hidden on mobile to avoid overlap with touch controls) */}
      <div className="absolute right-2 bottom-14 hidden md:right-6 md:bottom-6 md:block">
        <div className="game-panel px-3 py-2 text-right md:px-4 md:py-3">
          <div className="text-[10px] text-muted-foreground md:text-xs">STYLE</div>
          <div className="neon-text text-sm font-bold capitalize" style={{ fontFamily: 'var(--font-display)' }}>
            {coach.drivingStyle}
          </div>
          <div className="mt-0.5 text-[10px] text-muted-foreground">
            💥{coach.crashCount} 🌀{coach.totalDrifts}
          </div>
          <div className="mt-0.5 text-[10px] text-muted-foreground">
            🏆 Top: {Math.round(car.topSpeed * 3.6)} km/h
          </div>
        </div>
      </div>

      {/* AI Coach messages - top right */}
      <div className="absolute right-2 top-14 flex w-52 flex-col gap-1.5 md:right-6 md:top-20 md:w-72 md:gap-2">
        {coach.messages.map((msg, i) => (
          <div
            key={i}
            className={`game-panel px-3 py-1.5 text-xs font-medium transition-all md:px-4 md:py-2 md:text-sm ${
              msg.type === 'praise' ? 'neon-text' :
              msg.type === 'warning' ? 'warning-text' : 'text-foreground'
            }`}
            style={{ fontFamily: 'var(--font-mono-game)' }}
          >
            {msg.text}
          </div>
        ))}
      </div>

      {/* Controls hint - desktop only */}
      <div className="absolute bottom-1 left-1/2 hidden -translate-x-1/2 md:block">
        <div className="text-center text-[10px] text-muted-foreground/60" style={{ fontFamily: 'var(--font-mono-game)' }}>
          WASD/Arrows · SPACE drift · P pause · C camera · Q weather · T time
        </div>
      </div>

      {/* Pause overlay */}
      {paused && (
        <div className="pointer-events-auto absolute inset-0 flex items-center justify-center bg-background/70 backdrop-blur-md">
          <div className="text-center">
            <h2 className="neon-text text-4xl font-black md:text-6xl" style={{ fontFamily: 'var(--font-display)' }}>
              PAUSED
            </h2>
            <div className="mt-6 flex flex-col gap-3 md:flex-row md:gap-4">
              <button onClick={onPause} className="game-button">Resume</button>
              <button onClick={onRestart} className="game-button-secondary">Restart</button>
              <button onClick={onQuit} className="game-button-secondary">Quit</button>
            </div>
            {/* Mobile settings in pause */}
            <div className="mt-6 flex justify-center gap-3 md:hidden">
              <button onClick={onToggleWeather} className="game-button-secondary !px-3 !py-2 text-sm">
                {weather === 'dry' ? '☀️ Dry' : '🌧️ Rain'}
              </button>
              <button onClick={onToggleTime} className="game-button-secondary !px-3 !py-2 text-sm">
                {timeOfDay === 'day' ? '🌅 Day' : '🌙 Night'}
              </button>
              <button onClick={onToggleCamera} className="game-button-secondary !px-3 !py-2 text-sm">
                {cameraMode === 'third' ? '🎥 3rd' : '🔝 Top'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
