import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import Lobby from './components/lobby/Lobby';
import GameRoom from './components/lobby/GameRoom';
import GameBoard from './components/board/GameBoard';
import AuthScreen from './components/ui/AuthScreen';
import { useGameStore } from './store/useGameStore';
import { connectSocket } from './utils/socket';

function App() {
  const user = useGameStore((s) => s.user);

  useEffect(() => {
    const token = localStorage.getItem('token');
    const username = localStorage.getItem('username');
    const userId = localStorage.getItem('userId');
    if (token && username && userId) {
      useGameStore.getState().setUser({ id: userId, username, token });
    }
  }, []);

  useEffect(() => {
    if (user) {
      const socket = connectSocket();
      socket.emit('join-lobby', { userId: user.id, username: user.username });
    }
  }, [user]);

  return (
    <BrowserRouter>
      <div className="min-h-screen bg-surface-950 text-white">
        <AnimatePresence mode="wait">
          <Routes>
            <Route path="/" element={user ? <Lobby /> : <AuthScreen />} />
            <Route path="/room/:code" element={user ? <GameRoom /> : <Navigate to="/" />} />
            <Route path="/game/:code" element={user ? <GameBoard /> : <Navigate to="/" />} />
          </Routes>
        </AnimatePresence>
      </div>
    </BrowserRouter>
  );
}

export default App;
