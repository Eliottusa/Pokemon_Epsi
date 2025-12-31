
// types.ts

export enum PokemonRarity {
  F = 'F',
  E = 'E',
  D = 'D',
  C = 'C',
  B = 'B',
  A = 'A',
  S = 'S',
  S_PLUS = 'S+',
}

export enum PokemonStatus {
  OWNED = 'OWNED',
  RESOLD = 'RESOLD',
}

export enum ItemRarity {
  COMMON = 'COMMON',
  RARE = 'RARE',
  EPIC = 'EPIC',
  LEGENDARY = 'LEGENDARY',
}

export enum BattleDifficulty {
  EASY = 'EASY',
  NORMAL = 'NORMAL',
  HARD = 'HARD',
  ELITE = 'ELITE',
  BOSS = 'BOSS',
}

export type PokemonTrait = 'Brave' | 'Calm' | 'Timid' | 'Aggressive' | 'Defensive' | 'Reckless';

export interface Item {
  id: string;
  name: string;
  description: string;
  rarity: ItemRarity;
  category: 'consumable' | 'equipment';
  effectValue: number;
  statType?: 'hp' | 'attack' | 'defense' | 'speed';
}

export interface Move {
  name: string;
  type: string;
  power: number;
  accuracy: number;
  effect?: 'poison' | 'burn' | 'confuse' | 'none';
}

export interface PokemonStats {
  hp: number;
  maxHp: number;
  attack: number;
  defense: number;
  speed: number;
  accuracy: number;
}

export interface Pokemon {
  id: string;
  name: string;
  rarity: PokemonRarity;
  trait: PokemonTrait;
  affinity: number; // 0 to 100
  types: string[];
  stats: PokemonStats;
  moves: Move[];
  level: number;
  exp: number;
  imageBase64: string;
  generatedAt: string;
  status: PokemonStatus;
  isAI?: boolean;
  equippedItemId?: string;
}

export interface Merchant {
  id: string;
  name: string;
  avatar: string;
  specialty?: string;
  description: string;
}

export interface MarketOffer {
  id: string;
  merchantId: string;
  type: 'buy' | 'trade';
  costTokens?: number;
  costStardust?: number;
  requiredType?: string;
  reward: Pokemon;
  expiresAt: number;
}

export interface Transaction {
  id: string;
  type: 'purchase' | 'sale' | 'trade' | 'battle_reward' | 'daily_reward' | 'quest_reward' | 'pvp_reward';
  amount: number;
  currency: 'tokens' | 'stardust';
  description: string;
  timestamp: string;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  requirement: number;
  currentValue: number;
  completed: boolean;
}

export interface Quest {
  id: string;
  title: string;
  description: string;
  xpReward: number;
  tokenReward: number;
  stardustReward: number;
  type: 'capture' | 'battle' | 'market';
  goal: number;
  progress: number;
  isDaily: boolean;
  completed: boolean;
}

export interface Guild {
  id: string;
  name: string;
  description: string;
  memberCount: number;
  requiredLevel: number;
  perks: string;
}

export interface UserSettings {
  id: 'userSettings';
  tokens: number;
  stardust: number;
  xp: number;
  level: number;
  lastLogin?: string;
  lastQuestRefresh?: string;
  achievements: Achievement[];
  activeQuests: Quest[];
  seasonalScore: number;
  currentSeason: number;
  guildId?: string;
  volume: number;
  inventory: Item[];
}

export enum StoreNames {
  Pokemons = 'pokemons',
  Settings = 'settings',
  Transactions = 'transactions',
}

export const DB_NAME = 'PokemonGeneratorDB';
export const DB_VERSION = 10; // Bump for difficulty system

export interface AppMessage {
  type: 'success' | 'error' | 'warning';
  text: string;
}
