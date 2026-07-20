import { useState } from 'react';
import WelcomeScreen from './components/WelcomeScreen';
import PlayerScreen from './components/PlayerScreen';
import GMScreen from './components/GMScreen';
import './firebase';

export default function App() {
  const [role, setRole] = useState<'NONE' | 'GM' | 'PLAYER'>('NONE');
  const [playerName, setPlayerName] = useState('');
  const [roomCode, setRoomCode] = useState('');

  const handleLeave = () => {
    setRole('NONE');
    setPlayerName('');
    setRoomCode('');
  };

  if (role === 'PLAYER') {
    return <PlayerScreen initialName={playerName} roomCode={roomCode} onLeave={handleLeave} />;
  }
  
  if (role === 'GM') {
    return <GMScreen roomCode={roomCode} onLeave={handleLeave} />;
  }

  return (
    <WelcomeScreen 
      onSelectRole={(r, name, room) => { 
        setRole(r); 
        if (name) setPlayerName(name); 
        if (room) setRoomCode(room);
      }} 
    />
  );
}
