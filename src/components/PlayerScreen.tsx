import { useState, useEffect, useRef } from 'react';
import { Dices, User, Heart, ScrollText, LogOut } from 'lucide-react';
import { PlayerState } from '../types';
import { getDb } from '../firebase';
import { doc, setDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';

export default function PlayerScreen({ initialName, roomCode, onLeave }: { initialName: string, roomCode: string, onLeave: () => void }) {
  const [state, setState] = useState<PlayerState>(() => {
    // Tenta recuperar estado local ou cria um novo
    const saved = localStorage.getItem('rpg_player_state');
    if (saved) {
      const parsed = JSON.parse(saved);
      return { ...parsed, name: initialName || parsed.name, roomCode: roomCode || parsed.roomCode };
    }
    return {
      id: crypto.randomUUID(),
      name: initialName || 'Herói Anônimo',
      characterClass: 'Aventureiro',
      hp: 20,
      maxHp: 20,
      notes: '',
      lastRoll: null,
      roomCode: roomCode
    };
  });
  
  const [isRolling, setIsRolling] = useState(false);
  const [rollDisplay, setRollDisplay] = useState<number | string>(state.lastRoll ?? '-');

  useEffect(() => {
    localStorage.setItem('rpg_player_state', JSON.stringify(state));
    
    // Sync state with Firebase
    const syncToFirebase = async () => {
      try {
        const db = getDb();
        const playerRef = doc(db, 'players', state.id);
        await setDoc(playerRef, {
          ...state,
          lastSeen: Date.now()
        });
      } catch (e) {
        console.error("Error syncing to Firebase:", e);
      }
    };

    syncToFirebase();
  }, [state]);

  // Keep alive polling to update lastSeen
  useEffect(() => {
    const interval = setInterval(() => {
      try {
        const db = getDb();
        const playerRef = doc(db, 'players', state.id);
        setDoc(playerRef, {
          ...state,
          lastSeen: Date.now()
        }, { merge: true });
      } catch (e) {
        console.error("Error in keep alive:", e);
      }
    }, 15000); // 15 seconds
    return () => clearInterval(interval);
  }, [state]);

  const rollD20 = () => {
    if (isRolling) return;
    setIsRolling(true);
    
    let ticks = 0;
    const maxTicks = 20;
    const interval = setInterval(() => {
      setRollDisplay(Math.floor(Math.random() * 20) + 1);
      ticks++;
      if (ticks >= maxTicks) {
        clearInterval(interval);
        const finalResult = Math.floor(Math.random() * 20) + 1;
        setRollDisplay(finalResult);
        setIsRolling(false);
        setState(s => ({ ...s, lastRoll: finalResult }));
      }
    }, 40);
  };

  const handleLeave = async () => {
    try {
      const db = getDb();
      await deleteDoc(doc(db, 'players', state.id));
    } catch (e) {
      console.error("Error leaving room:", e);
    }
    onLeave();
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 p-4 md:p-8 font-sans selection:bg-amber-500/30 flex flex-col">
      <div className="max-w-5xl mx-auto w-full flex-1 flex flex-col">
        
        <div className="flex items-center gap-4 mb-4">
          <button onClick={handleLeave} className="text-amber-400 bg-transparent border-none cursor-pointer hover:text-amber-300 transition-colors">
            ← Sair da Sessão
          </button>
          <div className="flex-1 text-center font-bold text-amber-400 tracking-wide">
            VISÃO DO AVENTUREIRO {roomCode && roomCode !== 'DEFAULT' ? `- SALA: ${roomCode}` : ''}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-[320px_1fr] gap-6 flex-1">
          {/* Ficha Básica */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col border-t-[3px] border-amber-400">
            <span className="text-[0.75rem] uppercase text-amber-400 opacity-80 mb-4 block font-bold">Ficha Básica</span>
            
            <div className="flex flex-col gap-4 mb-4">
              <div className="w-full h-64 sm:h-96 shrink-0 bg-slate-800 border border-slate-700 rounded-lg overflow-hidden flex items-center justify-center relative group cursor-pointer">
                {state.avatarUrl ? (
                  <img src={state.avatarUrl} alt="Avatar" className="w-full h-full object-contain" />
                ) : (
                  <User size={64} className="text-slate-600" />
                )}
                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <span className="text-sm text-white font-bold uppercase tracking-wider">Mudar Imagem</span>
                </div>
                <input 
                  type="file" 
                  accept="image/*" 
                  className="absolute inset-0 opacity-0 cursor-pointer"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      try {
                        const { compressImage } = await import('../utils');
                        const compressed = await compressImage(file);
                        setState(s => ({...s, avatarUrl: compressed}));
                      } catch (err) {
                        console.error('Failed to compress image:', err);
                      }
                    }
                  }}
                />
              </div>
              
              <div className="flex-1 flex flex-col gap-2">
                <input 
                  value={state.name} 
                  onChange={e => setState(s => ({...s, name: e.target.value}))}
                  className="bg-slate-800 border border-slate-700 text-white p-2 w-full rounded-[0.4rem] focus:outline-none focus:border-amber-500 transition-colors"
                  placeholder="Nome do Personagem"
                />
                <input 
                  value={state.characterClass} 
                  onChange={e => setState(s => ({...s, characterClass: e.target.value}))}
                  className="bg-slate-800 border border-slate-700 text-white p-2 w-full rounded-[0.4rem] focus:outline-none focus:border-amber-500 transition-colors"
                  placeholder="Classe/Nível"
                />
              </div>
            </div>
            
            <span className="text-[0.75rem] uppercase text-amber-400 opacity-80 mb-2 block font-bold mt-2">Pontos de Vida (HP)</span>
            <div className="h-[20px] bg-slate-700 rounded-[10px] relative overflow-hidden mb-2">
              <div 
                className="h-full bg-gradient-to-r from-red-600 to-red-500 transition-all duration-300"
                style={{ width: `${Math.max(0, Math.min(100, (state.hp / state.maxHp) * 100))}%` }}
              ></div>
            </div>
            
            <div className="flex justify-between mt-2 text-[0.8rem]">
              <span className="font-mono text-slate-300">{state.hp} / {state.maxHp}</span>
              <div className="flex items-center gap-2 w-[60%]">
                <input 
                  type="range" 
                  min="0" 
                  max={state.maxHp} 
                  value={state.hp}
                  onChange={e => setState(s => ({...s, hp: Number(e.target.value)}))}
                  className="w-full accent-amber-500"
                />
              </div>
            </div>

            <div className="mt-8 flex-1 flex flex-col">
              <span className="text-[0.75rem] uppercase text-amber-400 opacity-80 mb-2 block font-bold">Notas Rápidas</span>
              <textarea 
                value={state.notes}
                onChange={e => setState(s => ({...s, notes: e.target.value}))}
                className="bg-slate-800 border border-slate-700 text-white p-3 w-full rounded-[0.4rem] focus:outline-none focus:border-amber-500 transition-colors flex-1 resize-none h-48 md:h-auto"
                placeholder="Anotações importantes..."
              ></textarea>
            </div>
          </div>

          {/* D20 Panel */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col">
            <span className="text-[0.75rem] uppercase text-amber-400 opacity-80 mb-2 block font-bold">Rolagem de Dados</span>
            <div className="flex flex-col items-center justify-center flex-1 border-2 border-dashed border-slate-800 rounded-2xl mt-4 bg-slate-900/50 p-6 min-h-[300px]">
              <div className="w-[120px] h-[120px] bg-amber-600 text-slate-950 flex items-center justify-center text-[3rem] font-black shadow-[0_10px_20px_rgba(0,0,0,0.4)] mb-4 [clip-path:polygon(50%_0%,100%_25%,100%_75%,50%_100%,0%_75%,0%_25%)] transition-transform duration-300">
                {isRolling ? '...' : rollDisplay}
              </div>
              <p className="mb-8 opacity-70 text-center">Clique no dado para rolar um D20</p>
              <button 
                onClick={rollD20}
                disabled={isRolling}
                className="p-4 rounded-lg border border-amber-600 bg-transparent text-amber-400 font-bold uppercase tracking-[1px] transition-all duration-300 hover:bg-amber-600 hover:text-slate-950 w-full max-w-[200px] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                ROLAR D20
              </button>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
