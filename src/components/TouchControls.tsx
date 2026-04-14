// Mobile touch controls - virtual joystick and action buttons

import { useEffect, useRef, useCallback, useState } from 'react';
import type { InputState } from '../game/physics';

interface TouchControlsProps {
  inputRef: React.RefObject<InputState>;
  onPause: () => void;
  onDrift: (active: boolean) => void;
}

interface JoystickState {
  active: boolean;
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
}

export default function TouchControls({ inputRef, onPause, onDrift }: TouchControlsProps) {
  const joystickRef = useRef<JoystickState>({ active: false, startX: 0, startY: 0, currentX: 0, currentY: 0 });
  const [joystick, setJoystick] = useState<JoystickState>({ active: false, startX: 0, startY: 0, currentX: 0, currentY: 0 });
  const leftZoneRef = useRef<HTMLDivElement>(null);

  const maxRadius = 50;

  const handleJoystickStart = useCallback((e: React.TouchEvent) => {
    const touch = e.touches[0];
    const state = {
      active: true,
      startX: touch.clientX,
      startY: touch.clientY,
      currentX: touch.clientX,
      currentY: touch.clientY,
    };
    joystickRef.current = state;
    setJoystick(state);
  }, []);

  const handleJoystickMove = useCallback((e: React.TouchEvent) => {
    if (!joystickRef.current.active) return;
    e.preventDefault();
    const touch = e.touches[0];
    const dx = touch.clientX - joystickRef.current.startX;
    const dy = touch.clientY - joystickRef.current.startY;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const clampedDist = Math.min(dist, maxRadius);
    const angle = Math.atan2(dy, dx);
    
    const state = {
      ...joystickRef.current,
      currentX: joystickRef.current.startX + Math.cos(angle) * clampedDist,
      currentY: joystickRef.current.startY + Math.sin(angle) * clampedDist,
    };
    joystickRef.current = state;
    setJoystick(state);

    // Map to input
    const normX = (Math.cos(angle) * clampedDist) / maxRadius;
    const normY = (Math.sin(angle) * clampedDist) / maxRadius;
    
    if (inputRef.current) {
      inputRef.current.forward = normY < -0.3;
      inputRef.current.backward = normY > 0.3;
      inputRef.current.left = normX < -0.3;
      inputRef.current.right = normX > 0.3;
    }
  }, [inputRef]);

  const handleJoystickEnd = useCallback(() => {
    joystickRef.current = { active: false, startX: 0, startY: 0, currentX: 0, currentY: 0 };
    setJoystick({ active: false, startX: 0, startY: 0, currentX: 0, currentY: 0 });
    if (inputRef.current) {
      inputRef.current.forward = false;
      inputRef.current.backward = false;
      inputRef.current.left = false;
      inputRef.current.right = false;
    }
  }, [inputRef]);

  const handleDriftStart = useCallback((e: React.TouchEvent) => {
    e.preventDefault();
    if (inputRef.current) inputRef.current.drift = true;
    onDrift(true);
  }, [inputRef, onDrift]);

  const handleDriftEnd = useCallback((e: React.TouchEvent) => {
    e.preventDefault();
    if (inputRef.current) inputRef.current.drift = false;
    onDrift(false);
  }, [inputRef, onDrift]);

  const joyOffsetX = joystick.active ? joystick.currentX - joystick.startX : 0;
  const joyOffsetY = joystick.active ? joystick.currentY - joystick.startY : 0;

  return (
    <div className="pointer-events-auto absolute inset-0 z-20 md:hidden">
      {/* Left side - Joystick zone */}
      <div
        ref={leftZoneRef}
        className="absolute bottom-0 left-0 h-[55%] w-[45%]"
        onTouchStart={handleJoystickStart}
        onTouchMove={handleJoystickMove}
        onTouchEnd={handleJoystickEnd}
        onTouchCancel={handleJoystickEnd}
      >
        {joystick.active && (
          <>
            {/* Joystick base */}
            <div
              className="absolute rounded-full border-2 border-primary/30 bg-muted/20"
              style={{
                width: maxRadius * 2,
                height: maxRadius * 2,
                left: joystick.startX - maxRadius,
                top: joystick.startY - (window.innerHeight * 0.45) - maxRadius + window.innerHeight,
                transform: 'translateY(-100%)',
              }}
            />
            {/* Joystick knob */}
            <div
              className="absolute rounded-full border-2 border-primary bg-primary/40 shadow-lg"
              style={{
                width: 44,
                height: 44,
                left: joystick.startX + joyOffsetX - 22,
                top: joystick.startY + joyOffsetY - (window.innerHeight * 0.45) - 22 + window.innerHeight,
                transform: 'translateY(-100%)',
              }}
            />
          </>
        )}
        {!joystick.active && (
          <div className="absolute bottom-8 left-8 flex flex-col items-center gap-1 opacity-40">
            <div className="rounded-full border border-primary/30 bg-muted/10 p-5">
              <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <circle cx="12" cy="12" r="10" />
                <path d="M12 8v8M8 12h8" />
              </svg>
            </div>
            <span className="text-xs text-muted-foreground" style={{ fontFamily: 'var(--font-display)' }}>MOVE</span>
          </div>
        )}
      </div>

      {/* Right side - Action buttons */}
      <div className="absolute right-4 bottom-8 flex flex-col items-center gap-3">
        {/* Drift button */}
        <button
          className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-accent bg-accent/20 text-sm font-bold text-accent active:bg-accent/50"
          onTouchStart={handleDriftStart}
          onTouchEnd={handleDriftEnd}
          onTouchCancel={handleDriftEnd}
          style={{ fontFamily: 'var(--font-display)', touchAction: 'none' }}
        >
          DRIFT
        </button>

        {/* Brake button */}
        <button
          className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-destructive bg-destructive/20 text-xs font-bold text-destructive active:bg-destructive/50"
          onTouchStart={(e) => {
            e.preventDefault();
            if (inputRef.current) inputRef.current.backward = true;
          }}
          onTouchEnd={(e) => {
            e.preventDefault();
            if (inputRef.current) inputRef.current.backward = false;
          }}
          onTouchCancel={() => {
            if (inputRef.current) inputRef.current.backward = false;
          }}
          style={{ fontFamily: 'var(--font-display)', touchAction: 'none' }}
        >
          BRAKE
        </button>
      </div>

      {/* Top right - Pause */}
      <button
        className="absolute top-3 right-3 flex h-10 w-10 items-center justify-center rounded-full border border-border bg-muted/30 text-lg active:bg-muted/60"
        onClick={onPause}
        style={{ touchAction: 'none' }}
      >
        ⏸
      </button>

      {/* Gas pedal - right side */}
      <div className="absolute right-24 bottom-8">
        <button
          className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-primary bg-primary/20 text-xs font-bold text-primary active:bg-primary/50"
          onTouchStart={(e) => {
            e.preventDefault();
            if (inputRef.current) inputRef.current.forward = true;
          }}
          onTouchEnd={(e) => {
            e.preventDefault();
            if (inputRef.current) inputRef.current.forward = false;
          }}
          onTouchCancel={() => {
            if (inputRef.current) inputRef.current.forward = false;
          }}
          style={{ fontFamily: 'var(--font-display)', touchAction: 'none' }}
        >
          GAS
        </button>
      </div>
    </div>
  );
}
