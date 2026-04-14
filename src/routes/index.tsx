import { createFileRoute } from '@tanstack/react-router';
import { useState } from 'react';
import StartMenu from '../components/StartMenu';
import DriftGame from '../components/DriftGame';
import type { TrackType } from '../game/environment';

export const Route = createFileRoute('/')({
  component: Index,
  head: () => ({
    meta: [
      { title: 'DRIFT — AI-Powered 3D Car Drift Simulator' },
      { name: 'description', content: 'Experience realistic 3D drifting with AI coaching, adaptive difficulty, and combo scoring. Play on desktop or mobile.' },
    ],
  }),
});

function Index() {
  const [gameState, setGameState] = useState<{ playing: boolean; color: string; track: TrackType }>({
    playing: false,
    color: '#ff2244',
    track: 'city',
  });

  if (!gameState.playing) {
    return <StartMenu onStart={(color, track) => setGameState({ playing: true, color, track })} />;
  }

  return (
    <DriftGame
      carColor={gameState.color}
      track={gameState.track}
      onQuit={() => setGameState({ playing: false, color: gameState.color, track: gameState.track })}
    />
  );
}
