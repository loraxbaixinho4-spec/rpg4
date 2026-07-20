import { useState } from 'react';
import { Shield, Sword } from 'lucide-react';

export default function WelcomeScreen({ onSelectRole }: { onSelectRole: (role: 'GM' | 'PLAYER', name?: string, room?: string) => void }) {
  const [name, setName] = useState('');
  const [room, setRoom] = useState('');
  const [mode, setMode] = useState<'SELECT' | 'PLAYER_NAME' | 'GM_SETUP'>('SELECT');

  return (
    <div className="min-h-screen bg-slate-950 bg-[radial-gradient(circle_at_center,#0f172a_0%,#020617_100%)] text-slate-200 flex items-center justify-center p-4 font-sans selection:bg-amber-500/30">
      <div className="max-w-[500px] w-full bg-slate-900 border-2 border-amber-600 rounded-2xl shadow-[0_0_40px_rgba(0,0,0,0.5),inset_0_0_20px_rgba(217,119,6,0.1)] p-12 flex flex-col items-center relative overflow-hidden">
        
        <h1 className="text-[2.5rem] font-bold text-amber-400 mb-4 text-center tracking-tight">MESA ARCANA</h1>
        <p className="mb-8 opacity-70 text-center">Inicie sua jornada no Reino Digital</p>
        
        {mode === 'SELECT' && (
          <div className="w-full grid gap-4">
            <button 
              onClick={() => setMode('PLAYER_NAME')}
              className="p-4 rounded-lg border border-amber-600 bg-transparent text-amber-400 font-bold uppercase tracking-[1px] transition-all duration-300 hover:bg-amber-600 hover:text-slate-950 w-full cursor-pointer"
            >
              Entrar como Jogador
            </button>
            <button 
              onClick={() => setMode('GM_SETUP')}
              className="p-4 rounded-lg border border-amber-600 bg-transparent text-amber-400 font-bold uppercase tracking-[1px] transition-all duration-300 hover:bg-amber-600 hover:text-slate-950 w-full cursor-pointer"
            >
              Entrar como Mestre
            </button>
          </div>
        )}
        
        {mode === 'PLAYER_NAME' && (
          <div className="w-full space-y-5 flex flex-col animate-in fade-in slide-in-from-bottom-4 duration-300">
            <div>
              <label className="text-[0.75rem] uppercase text-amber-400 opacity-80 mb-2 block font-bold">Código da Sala</label>
              <input 
                type="text" 
                value={room}
                onChange={(e) => setRoom(e.target.value.toUpperCase())}
                className="w-full bg-slate-800 border border-slate-700 rounded-[0.4rem] p-3 text-white focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 transition-all placeholder:text-slate-500 uppercase font-mono tracking-widest"
                placeholder="Ex: XF-902"
              />
            </div>
            <div>
              <label className="text-[0.75rem] uppercase text-amber-400 opacity-80 mb-2 block font-bold">Nome do Personagem</label>
              <input 
                type="text" 
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => { if(e.key === 'Enter') onSelectRole('PLAYER', name || 'Herói Anônimo', room || 'DEFAULT') }}
                className="w-full bg-slate-800 border border-slate-700 rounded-[0.4rem] p-3 text-white focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 transition-all placeholder:text-slate-500"
                placeholder="Ex: Thalric, o Bárbaro"
                autoFocus
              />
            </div>
            <div className="flex gap-3 mt-4">
              <button 
                onClick={() => setMode('SELECT')}
                className="flex-1 p-4 rounded-lg border border-amber-600 bg-transparent text-amber-400 font-bold uppercase tracking-[1px] transition-all duration-300 hover:bg-amber-600 hover:text-slate-950 cursor-pointer"
              >
                Voltar
              </button>
              <button 
                onClick={() => onSelectRole('PLAYER', name || 'Herói Anônimo', room || 'DEFAULT')}
                className="flex-[2] p-4 rounded-lg border border-amber-600 bg-transparent text-amber-400 font-bold uppercase tracking-[1px] transition-all duration-300 hover:bg-amber-600 hover:text-slate-950 cursor-pointer"
              >
                Avançar
              </button>
            </div>
          </div>
        )}

        {mode === 'GM_SETUP' && (
          <div className="w-full space-y-5 flex flex-col animate-in fade-in slide-in-from-bottom-4 duration-300">
            <div>
              <label className="text-[0.75rem] uppercase text-amber-400 opacity-80 mb-2 block font-bold">Criar Código da Sala (Opcional)</label>
              <input 
                type="text" 
                value={room}
                onChange={(e) => setRoom(e.target.value.toUpperCase())}
                onKeyDown={(e) => { if(e.key === 'Enter') onSelectRole('GM', undefined, room || 'DEFAULT') }}
                className="w-full bg-slate-800 border border-slate-700 rounded-[0.4rem] p-3 text-white focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 transition-all placeholder:text-slate-500 uppercase font-mono tracking-widest"
                placeholder="Ex: XF-902"
                autoFocus
              />
            </div>
            <div className="flex gap-3 mt-4">
              <button 
                onClick={() => setMode('SELECT')}
                className="flex-1 p-4 rounded-lg border border-amber-600 bg-transparent text-amber-400 font-bold uppercase tracking-[1px] transition-all duration-300 hover:bg-amber-600 hover:text-slate-950 cursor-pointer"
              >
                Voltar
              </button>
              <button 
                onClick={() => onSelectRole('GM', undefined, room || 'DEFAULT')}
                className="flex-[2] p-4 rounded-lg border border-amber-600 bg-transparent text-amber-400 font-bold uppercase tracking-[1px] transition-all duration-300 hover:bg-amber-600 hover:text-slate-950 cursor-pointer"
              >
                Avançar
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
