import { useEffect, useRef, useCallback, useState } from 'react';
import {
  createCarState, updateCar, checkBounds,
  DEFAULT_CONFIG, type InputState, type CarState, type CarConfig,
} from '../game/physics';
import {
  createCoachState, updateCoach, adaptConfig, type AICoachState,
} from '../game/ai-coach';
import {
  createGameScene, updateCarVisual, updateCamera,
  setWeather as setSceneWeather, setTimeOfDay as setSceneTimeOfDay, setCarColor, createAICar,
  updateAICar, disposeScene, getArenaHalf, type GameScene,
} from '../game/scene';
import type { TrackType } from '../game/environment';
import GameUI from './GameUI';
import TouchControls from './TouchControls';

interface DriftGameProps {
  carColor: string;
  track: TrackType;
  onQuit: () => void;
}

export default function DriftGame({ carColor, track, onQuit }: DriftGameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gsRef = useRef<GameScene | null>(null);
  const carRef = useRef<CarState>(createCarState());
  const coachRef = useRef<AICoachState>(createCoachState());
  const inputRef = useRef<InputState>({ forward: false, backward: false, left: false, right: false, drift: false });
  const configRef = useRef<CarConfig>({ ...DEFAULT_CONFIG });
  const timeRef = useRef(0);
  const rafRef = useRef(0);
  const lastTimeRef = useRef(0);
  const weatherRef = useRef<'dry' | 'rain'>('dry');
  const camRef = useRef<'third' | 'top'>('third');

  const [carUI, setCarUI] = useState<CarState>(createCarState());
  const [coachUI, setCoachUI] = useState<AICoachState>(createCoachState());
  const [weather, setWeatherState] = useState<'dry' | 'rain'>('dry');
  const [tod, setTod] = useState<'day' | 'night'>('day');
  const [camMode, setCamMode] = useState<'third' | 'top'>('third');
  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(false);

  const toggleWeather = useCallback(() => {
    setWeatherState(w => {
      const next = w === 'dry' ? 'rain' : 'dry';
      weatherRef.current = next;
      if (gsRef.current) setSceneWeather(gsRef.current, next === 'rain');
      return next;
    });
  }, []);

  const toggleTime = useCallback(() => {
    setTod(t => {
      const next = t === 'day' ? 'night' : 'day';
      if (gsRef.current) setSceneTimeOfDay(gsRef.current, next === 'night');
      return next;
    });
  }, []);

  const toggleCamera = useCallback(() => {
    setCamMode(m => {
      const next = m === 'third' ? 'top' : 'third';
      camRef.current = next;
      return next;
    });
  }, []);

  const togglePause = useCallback(() => {
    setPaused(p => {
      pausedRef.current = !p;
      return !p;
    });
  }, []);

  const restart = useCallback(() => {
    carRef.current = createCarState();
    coachRef.current = createCoachState();
    configRef.current = { ...DEFAULT_CONFIG };
    timeRef.current = 0;
    setCarUI(createCarState());
    setCoachUI(createCoachState());
    setPaused(false);
    pausedRef.current = false;
  }, []);

  const handleDrift = useCallback((_active: boolean) => {
    // Drift state managed via inputRef directly by TouchControls
  }, []);

  useEffect(() => {
    if (!canvasRef.current) return;
    const gs = createGameScene(canvasRef.current, track);
    gsRef.current = gs;
    setCarColor(gs, carColor);
    createAICar(gs);
    const arenaHalf = getArenaHalf(gs.trackConfig);
    const arenaSize = arenaHalf * 2;

    const onKeyDown = (e: KeyboardEvent) => {
      const inp = inputRef.current;
      if (e.key === 'ArrowUp' || e.key === 'w') inp.forward = true;
      if (e.key === 'ArrowDown' || e.key === 's') inp.backward = true;
      if (e.key === 'ArrowLeft' || e.key === 'a') inp.left = true;
      if (e.key === 'ArrowRight' || e.key === 'd') inp.right = true;
      if (e.key === ' ') { inp.drift = true; e.preventDefault(); }
      if (e.key === 'p') togglePause();
      if (e.key === 'r') restart();
      if (e.key === 'c') toggleCamera();
      if (e.key === 'q') toggleWeather();
      if (e.key === 't') toggleTime();
      if (e.key === 'Escape') onQuit();
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const inp = inputRef.current;
      if (e.key === 'ArrowUp' || e.key === 'w') inp.forward = false;
      if (e.key === 'ArrowDown' || e.key === 's') inp.backward = false;
      if (e.key === 'ArrowLeft' || e.key === 'a') inp.left = false;
      if (e.key === 'ArrowRight' || e.key === 'd') inp.right = false;
      if (e.key === ' ') inp.drift = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    const onResize = () => {
      gs.camera.aspect = window.innerWidth / window.innerHeight;
      gs.camera.updateProjectionMatrix();
      gs.renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', onResize);

    let frameCount = 0;
    const loop = (timestamp: number) => {
      rafRef.current = requestAnimationFrame(loop);

      if (lastTimeRef.current === 0) lastTimeRef.current = timestamp;
      const rawDt = (timestamp - lastTimeRef.current) / 1000;
      lastTimeRef.current = timestamp;
      const dt = Math.min(rawDt, 0.05);

      if (pausedRef.current) {
        gs.renderer.render(gs.scene, gs.camera);
        return;
      }

      timeRef.current += dt;
      const weatherGrip = weatherRef.current === 'rain' ? 0.6 : 1;

      configRef.current = adaptConfig(configRef.current, coachRef.current);
      carRef.current = updateCar(carRef.current, inputRef.current, configRef.current, dt, weatherGrip);
      const { car: boundedCar, collided } = checkBounds(carRef.current, arenaSize);
      carRef.current = boundedCar;
      coachRef.current = updateCoach(coachRef.current, carRef.current, collided, timeRef.current);

      updateCarVisual(gs, carRef.current.x, carRef.current.z, carRef.current.rotation, carRef.current.driftAngle, carRef.current.speed);
      updateCamera(gs, carRef.current.x, carRef.current.z, carRef.current.rotation, camRef.current);

      if (gs.aiCar) {
        updateAICar(gs.aiCar, timeRef.current, coachRef.current.suggestedGrip);
      }

      gs.renderer.render(gs.scene, gs.camera);

      frameCount++;
      if (frameCount % 4 === 0) {
        setCarUI({ ...carRef.current });
        setCoachUI({ ...coachRef.current });
      }
    };
    rafRef.current = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', onResize);
      disposeScene(gs);
    };
  }, [carColor, track, togglePause, restart, toggleCamera, toggleWeather, toggleTime, onQuit]);

  return (
    <div className="relative h-screen w-screen overflow-hidden" style={{ touchAction: 'none' }}>
      <canvas ref={canvasRef} className="absolute inset-0" />
      <TouchControls inputRef={inputRef} onPause={togglePause} onDrift={handleDrift} />
      <GameUI
        car={carUI}
        coach={coachUI}
        weather={weather}
        timeOfDay={tod}
        cameraMode={camMode}
        paused={paused}
        onToggleWeather={toggleWeather}
        onToggleTime={toggleTime}
        onToggleCamera={toggleCamera}
        onPause={togglePause}
        onRestart={restart}
        onQuit={onQuit}
      />
    </div>
  );
}
