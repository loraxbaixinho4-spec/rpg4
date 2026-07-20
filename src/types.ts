export interface PlayerState {
  id: string;
  name: string;
  characterClass: string;
  hp: number;
  maxHp: number;
  notes: string;
  lastRoll: number | null;
  avatarUrl: string | null;
  roomCode?: string;
}
