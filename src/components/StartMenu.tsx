import { useState } from 'react';
import type { TrackType } from '../game/environment';
import { TRACKS } from '../game/environment';

interface StartMenuProps {
  onStart: (color: string, track: TrackType) => void;
}

const CAR_COLORS = [
  { name: 'Crimson', hex: '#ff2244' },
  { name: 'Electric Blue', hex: '#2244ff' },
  { name: 'Neon Green', hex: '#00ff88' },
  { name: 'Sunset Orange', hex: '#ff6600' },
  { name: 'Purple Haze', hex: '#8833ff' },
  { name: 'Arctic White', hex: '#eeeeff' },
  { name: 'Midnight', hex: '#111133' },
  { name: 'Gold Rush', hex: '#ffaa00' },
];

const TRACK_INFO: { type: TrackType; emoji: string; difficulty: string; desc: string }[] = [
  { type: 'city', emoji: '🏙️', difficulty: 'Medium', desc: 'Downtown streets with buildings & traffic cones' },
  { type: 'desert', emoji: '🏜️', difficulty: 'Easy', desc: 'Wide open desert with sand dunes & palm trees' },
  { type: 'mountain', emoji: '⛰️', difficulty: 'Hard', desc: 'Tight mountain roads with rocks & pine trees' },
];

export default function StartMenu({ onStart }: StartMenuProps) {
  const [selectedColor, setSelectedColor] = useState('#ff2244');
  const [selectedTrack, setSelectedTrack] = useState<TrackType>('city');

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-8">
      <div className="w-full max-w-lg text-center">
        {/* Title */}
        <h1
          className="neon-text text-5xl font-black tracking-wider sm:text-7xl md:text-8xl"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          DRIFT
        </h1>
        <p className="mt-2 text-sm text-muted-foreground md:text-lg" style={{ fontFamily: 'var(--font-display)' }}>
          AI-Powered 3D Car Drift Simulator
        </p>

        {/* Track Selection */}
        <div className="mt-8">
          <p className="mb-3 text-xs text-muted-foreground md:text-sm" style={{ fontFamily: 'var(--font-display)' }}>
            SELECT TRACK
          </p>
          <div className="flex flex-col gap-2 sm:flex-row sm:justify-center sm:gap-3">
            {TRACK_INFO.map(t => (
              <button
                key={t.type}
                onClick={() => setSelectedTrack(t.type)}
                className={`group flex items-center gap-3 rounded-lg border p-3 text-left transition-all sm:flex-col sm:items-center sm:p-4 sm:text-center ${
                  selectedTrack === t.type
                    ? 'border-primary bg-primary/10 shadow-[0_0_15px_var(--neon-glow)]'
                    : 'border-border bg-card hover:border-muted-foreground'
                }`}
              >
                <span className="text-2xl sm:text-3xl">{t.emoji}</span>
                <div>
                  <div className="text-sm font-bold" style={{ fontFamily: 'var(--font-display)' }}>
                    {TRACKS[t.type].name}
                  </div>
                  <div className="text-[10px] text-muted-foreground md:text-xs">
                    {t.difficulty} • {t.desc}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Car Color */}
        <div className="mt-8">
          <p className="mb-3 text-xs text-muted-foreground md:text-sm" style={{ fontFamily: 'var(--font-display)' }}>
            CAR COLOR
          </p>
          <div className="flex flex-wrap justify-center gap-2 md:gap-3">
            {CAR_COLORS.map(c => (
              <button
                key={c.hex}
                onClick={() => setSelectedColor(c.hex)}
                className={`group flex flex-col items-center gap-1.5 rounded-lg border p-2.5 transition-all md:p-3 ${
                  selectedColor === c.hex
                    ? 'border-primary shadow-[0_0_12px_var(--neon-glow)]'
                    : 'border-border bg-card hover:border-primary/50'
                }`}
              >
                <div
                  className="h-7 w-7 rounded-md shadow-lg md:h-9 md:w-9"
                  style={{ backgroundColor: c.hex }}
                />
                <span className="text-[10px] text-muted-foreground group-hover:text-foreground md:text-xs" style={{ fontFamily: 'var(--font-display)' }}>
                  {c.name}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Start Button */}
        <div className="mt-8">
          <button
            onClick={() => onStart(selectedColor, selectedTrack)}
            className="game-button w-full max-w-xs text-lg md:text-xl"
          >
            🏁 START RACE
          </button>
        </div>

        {/* Controls info */}
        <div className="mt-6 text-[10px] text-muted-foreground/60 md:text-xs" style={{ fontFamily: 'var(--font-mono-game)' }}>
          <p className="hidden md:block">↑ Accelerate · ↓ Brake · ← → Steer · SPACE Drift</p>
          <p className="hidden md:block">P Pause · R Reset · Q Weather · T Time · C Camera</p>
          <p className="md:hidden">Touch controls on mobile • Joystick + buttons</p>
        </div>
      </div>
    </div>
  );
}
