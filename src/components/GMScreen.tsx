import { useState, useEffect, useRef } from 'react';
import type { ChangeEvent } from 'react';
import { PlayerState } from '../types';
import { Users, Upload, FileText, Heart, LogOut, User } from 'lucide-react';
import { getDb } from '../firebase';
import { collection, query, where, onSnapshot, doc, setDoc } from 'firebase/firestore';

export default function GMScreen({ roomCode, onLeave }: { roomCode: string, onLeave: () => void }) {
  const [players, setPlayers] = useState<Record<string, PlayerState>>(() => {
    const saved = localStorage.getItem('rpg_gm_players');
    return saved ? JSON.parse(saved) : {};
  });
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);

  useEffect(() => {
    localStorage.setItem('rpg_gm_players', JSON.stringify(players));
  }, [players]);

  useEffect(() => {
    try {
      const db = getDb();
      const playersRef = collection(db, 'players');
      let q = playersRef as any;
      if (roomCode && roomCode !== 'DEFAULT') {
        q = query(playersRef, where('roomCode', '==', roomCode));
      }
      
      const unsubscribe = onSnapshot(q, (snapshot: any) => {
        setPlayers(prev => {
          const next = { ...prev };
          // Remove players not in snapshot (optional, maybe keep them until they explicitly leave)
          // For now let's just update based on what's active. Let's rebuild the dict to clear stale ones:
          const currentMap: Record<string, PlayerState> = {};
          
          snapshot.forEach((doc: any) => {
            const data = doc.data() as PlayerState & { lastSeen: number };
            // Optional: filter out stale players here, e.g. not seen in > 60s
            if (Date.now() - (data.lastSeen || 0) < 60000) {
                currentMap[doc.id] = data;
            }
          });
          return currentMap;
        });
      }, (error: any) => {
        console.error("Error fetching players:", error);
      });

      return () => unsubscribe();
    } catch (e) {
      console.error("Firebase subscription error:", e);
    }
  }, [roomCode]);

  const [gmAvatar, setGmAvatar] = useState<string | null>(() => {
    return localStorage.getItem('rpg_gm_avatar') || null;
  });

  useEffect(() => {
    if (gmAvatar) localStorage.setItem('rpg_gm_avatar', gmAvatar);
  }, [gmAvatar]);

  const handleFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.type === 'application/pdf') {
      const url = URL.createObjectURL(file);
      setPdfUrl(url);
    }
  };

  const addMockPlayer = async () => {
    const mockId = crypto.randomUUID();
    const isCrit = Math.random() > 0.8;
    const isFail = !isCrit && Math.random() > 0.8;
    const roll = isCrit ? 20 : isFail ? 1 : Math.floor(Math.random() * 18) + 2;
    
    try {
      const db = getDb();
      await setDoc(doc(db, 'players', mockId), {
        id: mockId,
        name: `Herói Teste ${Object.keys(players).length + 1}`,
        characterClass: 'Guerreiro',
        hp: Math.floor(Math.random() * 20) + 5,
        maxHp: 25,
        notes: '',
        lastRoll: roll,
        avatarUrl: null,
        roomCode: roomCode || 'DEFAULT',
        lastSeen: Date.now()
      });
    } catch (e) {
      console.error("Error adding mock player:", e);
    }
  };

  return (
    <div className="min-h-screen md:h-screen flex flex-col bg-slate-950 text-slate-200 font-sans md:overflow-hidden selection:bg-purple-500/30 p-4 md:p-8">
      
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center gap-4">
          <div className="w-24 h-24 shrink-0 bg-slate-800 border border-slate-700 rounded-lg overflow-hidden flex items-center justify-center relative group cursor-pointer shadow-lg">
            {gmAvatar ? (
              <img src={gmAvatar} alt="Mestre" className="w-full h-full object-contain" />
            ) : (
              <User size={32} className="text-slate-500" />
            )}
            <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
              <span className="text-[0.6rem] text-white font-bold uppercase tracking-wider text-center px-1">Mudar Imagem</span>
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
                    setGmAvatar(compressed);
                  } catch (err) {
                    console.error('Failed to compress image:', err);
                  }
                }
              }}
            />
          </div>
          <div>
            <h1 className="text-purple-400 text-[1.5rem] font-bold tracking-tight">Dashboard do Mestre</h1>
            <p className="text-[0.8rem] opacity-60 text-slate-400">Sala: {roomCode !== 'DEFAULT' ? `#${roomCode}` : 'Principal'} (Ativa)</p>
          </div>
        </div>
        <button onClick={onLeave} className="p-2 px-4 rounded-lg border border-purple-600 bg-transparent text-purple-400 font-bold uppercase tracking-[1px] transition-all duration-300 hover:bg-purple-600 hover:text-slate-950 cursor-pointer w-auto m-0">
          Encerrar
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[320px_1fr] gap-6 flex-1 min-h-0">
        
        {/* Coluna Esquerda - Monitoramento de Jogadores */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col border-t-[3px] border-purple-400 overflow-hidden min-h-[400px] md:min-h-0">
          <span className="text-[0.75rem] uppercase text-purple-400 opacity-80 mb-4 block font-bold flex justify-between items-center">
            Monitor de Jogadores
            <span className="text-xs font-mono text-purple-500 bg-purple-500/10 px-2 py-0.5 rounded">
              {Object.keys(players).length}
            </span>
          </span>
          
          <div className="flex-1 overflow-y-auto pr-2">
            {Object.values(players).length === 0 ? (
              <div className="text-center p-4">
                <p className="text-slate-400 text-sm mb-4">Nenhum jogador conectado na sessão ainda.</p>
                <button 
                  onClick={addMockPlayer}
                  className="w-full text-xs font-bold uppercase tracking-wide border border-slate-700 hover:border-amber-500 text-slate-400 hover:text-amber-400 py-3 rounded-lg transition-colors cursor-pointer"
                >
                  + Inserir Simulado
                </button>
              </div>
            ) : (
              (Object.values(players) as PlayerState[]).map(player => (
                <div key={player.id} className="bg-slate-800 p-4 rounded-xl mb-4 border-t-[3px] border-purple-600 flex flex-col gap-4 shadow-lg">
                  <div className="w-full h-48 sm:h-64 rounded-lg bg-slate-900 flex items-center justify-center overflow-hidden shrink-0 border border-slate-700">
                    {player.avatarUrl ? (
                      <img src={player.avatarUrl} alt={player.name} className="w-full h-full object-contain" />
                    ) : (
                      <User size={48} className="text-slate-600" />
                    )}
                  </div>
                  <div className="flex justify-between items-start gap-2">
                    <div className="flex-1 overflow-hidden">
                      <p className="font-bold text-white text-lg truncate">{player.name}</p>
                      <p className="text-sm opacity-60 text-slate-300 truncate">{player.characterClass}</p>
                      <div className="mt-2 w-full h-1.5 bg-slate-700 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-gradient-to-r from-red-600 to-red-500 transition-all duration-300"
                          style={{ width: `${Math.max(0, Math.min(100, (player.hp / player.maxHp) * 100))}%` }}
                        ></div>
                      </div>
                      <p className="text-xs mt-1 text-slate-400">HP: {player.hp}/{player.maxHp}</p>
                    </div>
                    <div className={`py-2 px-4 rounded-lg min-w-[50px] text-center font-mono text-xl shadow-md ${
                      player.lastRoll === 20 ? 'bg-emerald-500 text-white' : 
                      player.lastRoll === 1 ? 'bg-red-500 text-white' : 
                      player.lastRoll === null ? 'bg-slate-900 text-slate-500 border border-slate-700' :
                      'bg-slate-900 text-purple-400 border border-purple-600 shadow-[0_0_10px_rgba(147,51,234,0.2)]'
                    }`}>
                      {player.lastRoll ?? '-'}
                    </div>
                  </div>
                  {player.notes && (
                    <div className="mt-1 p-3 bg-slate-900 border border-slate-700 rounded-lg text-sm text-slate-300 max-h-32 overflow-y-auto whitespace-pre-wrap">
                      <span className="text-[0.65rem] uppercase text-slate-500 font-bold block mb-1">Anotações / Inventário</span>
                      {player.notes}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        {/* Coluna Direita - Central da História / Leitor de PDF */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col overflow-hidden min-h-[500px] md:min-h-0">
          <div className="flex justify-between items-center mb-4">
            <span className="text-[0.75rem] uppercase text-purple-400 opacity-80 font-bold">Biblioteca da Aventura</span>
            <input 
              type="file" 
              accept="application/pdf" 
              onChange={handleFileUpload}
              className="text-[0.7rem] text-slate-400 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-purple-500/10 file:text-purple-500 hover:file:bg-purple-500/20 cursor-pointer"
            />
          </div>
          
          <div className="flex-1 bg-slate-700 rounded-lg flex items-center justify-center relative overflow-hidden">
            {!pdfUrl ? (
              <div className="text-center text-slate-400 flex flex-col items-center">
                <FileText size={48} className="mb-4 opacity-50" />
                <p className="font-medium text-slate-300">Nenhum PDF carregado</p>
                <p className="text-[0.8rem]">O mestre pode visualizar o PDF da aventura aqui</p>
              </div>
            ) : (
              <iframe 
                src={`${pdfUrl}#toolbar=0&navpanes=0`}
                className="w-full h-full border-none"
                title="Visualizador de PDF da Campanha"
              ></iframe>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
