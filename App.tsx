
// App.tsx

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { indexedDbService } from './services/indexedDbService';
import { pokemonApiService } from './services/pokemonApiService';
import { Pokemon, AppMessage, PokemonStatus, PokemonRarity, MarketOffer, Move, Merchant, Transaction, UserSettings, Quest, Achievement, Guild, Item, ItemRarity, PokemonTrait, BattleDifficulty } from './types';
import Button from './components/Button';
import Modal from './components/Modal';
import { 
  Coins, Sparkles, XCircle, Gem, Loader2, BookOpen, Filter, Zap, 
  Wand2, Shield, Heart, Swords, LayoutGrid, Sword, ShoppingBag, Settings, Download, RotateCcw,
  Trophy, User, ArrowUpCircle, Target, History, Clock, Star, BadgePercent, Store,
  Sun, Moon, Search, SlidersHorizontal, ChevronRight, Award, ListChecks, Users, Flag,
  Radio, Send, ShieldCheck, ZapOff, Upload, BarChart3, PieChart, Activity, Volume2, VolumeX,
  FlaskConical, Zap as ZapIcon, Info, Briefcase, Boxes, Package, ShieldAlert
} from 'lucide-react';

const GENERATION_COST = 10;
const AI_GENERATION_COST = 25;
const BATTLE_REWARDS: Record<BattleDifficulty, { tokens: number; stardust: number; xp: number }> = {
  [BattleDifficulty.EASY]: { tokens: 5, stardust: 1, xp: 50 },
  [BattleDifficulty.NORMAL]: { tokens: 15, stardust: 2, xp: 150 },
  [BattleDifficulty.HARD]: { tokens: 35, stardust: 5, xp: 400 },
  [BattleDifficulty.ELITE]: { tokens: 70, stardust: 12, xp: 1000 },
  [BattleDifficulty.BOSS]: { tokens: 250, stardust: 50, xp: 5000 },
};

const MERCHANTS: Merchant[] = [
  { id: 'm1', name: 'Pierre d\'Argent', avatar: 'User', specialty: 'Normal', description: 'Pokémon classiques à prix réduit.' },
  { id: 'm2', name: 'Misty Moon', avatar: 'Droplets', specialty: 'Water', description: 'Spécialiste des spécimens aquatiques.' },
  { id: 'm3', name: 'Shadow Jack', avatar: 'Zap', specialty: 'Dark', description: 'Vendeur de spécimens rares et IA.' }
];

const TYPE_COLORS: { [key: string]: string } = {
  fire: 'bg-red-500 text-white',
  water: 'bg-blue-500 text-white',
  grass: 'bg-green-500 text-white',
  electric: 'bg-yellow-400 text-gray-900',
  psychic: 'bg-pink-500 text-white',
  ice: 'bg-cyan-300 text-gray-900',
  dragon: 'bg-indigo-700 text-white',
  dark: 'bg-gray-800 text-white',
  fairy: 'bg-pink-300 text-gray-900',
  normal: 'bg-gray-400 text-white',
  fighting: 'bg-orange-700 text-white',
  flying: 'bg-sky-300 text-gray-900',
  poison: 'bg-purple-500 text-white',
  ground: 'bg-yellow-700 text-white',
  rock: 'bg-stone-500 text-white',
  bug: 'bg-lime-500 text-white',
  ghost: 'bg-violet-800 text-white',
  steel: 'bg-slate-400 text-white',
};

const RARITY_COLORS = {
  [ItemRarity.COMMON]: 'bg-slate-400',
  [ItemRarity.RARE]: 'bg-blue-500',
  [ItemRarity.EPIC]: 'bg-purple-500',
  [ItemRarity.LEGENDARY]: 'bg-amber-500 animate-pulse',
};

const playSound = (type: 'hit' | 'victory' | 'click' | 'capture', volume: number = 0.5) => {
  if (volume === 0) return;
  try {
    const AudioContextClass = (window.AudioContext || (window as any).webkitAudioContext);
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    gain.gain.setValueAtTime(volume * 0.1, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);
    if (type === 'hit') { osc.type = 'sawtooth'; osc.frequency.setValueAtTime(120, ctx.currentTime); }
    else if (type === 'victory') { osc.type = 'triangle'; osc.frequency.setValueAtTime(523, ctx.currentTime); gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 1); }
    else if (type === 'capture') { osc.type = 'sine'; osc.frequency.setValueAtTime(600, ctx.currentTime); osc.frequency.exponentialRampToValueAtTime(900, ctx.currentTime + 0.2); }
    else { osc.type = 'sine'; osc.frequency.setValueAtTime(800, ctx.currentTime); }
    osc.start();
    osc.stop(ctx.currentTime + (type === 'victory' ? 1.0 : 0.3));
  } catch (e) {}
};

const StatBar: React.FC<{ label: string; value: number; max: number; color: string }> = ({ label, value, max, color }) => (
    <div className="w-full">
        <div className="flex justify-between text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">
            <span>{label}</span>
            <span>{value}</span>
        </div>
        <div className="h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
            <div className={`h-full ${color} transition-all duration-1000`} style={{ width: `${Math.min(100, (value / max) * 100)}%` }}></div>
        </div>
    </div>
);

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'collection' | 'lab' | 'battle' | 'market' | 'profile' | 'settings'>('collection');
  const [profileSubTab, setProfileSubTab] = useState<'stats' | 'inventory'>('stats');
  
  const [pokemons, setPokemons] = useState<Pokemon[]>([]);
  const [userSettings, setUserSettings] = useState<UserSettings | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [aiPrompt, setAiPrompt] = useState<string>('');
  const [message, setMessage] = useState<AppMessage | null>(null);
  const [theme, setTheme] = useState<'light' | 'dark'>(localStorage.getItem('theme') as any || 'light');

  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [marketOffers, setMarketOffers] = useState<MarketOffer[]>([]);

  // Battle State
  const [battleDifficulty, setBattleDifficulty] = useState<BattleDifficulty>(BattleDifficulty.NORMAL);
  const [playerHp, setPlayerHp] = useState<number>(0);
  const [enemyHp, setEnemyHp] = useState<number>(0);
  const [battleOpponent, setBattleOpponent] = useState<Pokemon | null>(null);
  const [selectedFighter, setSelectedFighter] = useState<Pokemon | null>(null);
  const [isBattling, setIsBattling] = useState<boolean>(false);
  const [battleLog, setBattleLog] = useState<string[]>([]);
  const [battleTurn, setBattleTurn] = useState<'player' | 'enemy'>('player');
  const [hitAnimation, setHitAnimation] = useState<'none' | 'player' | 'enemy'>('none');

  useEffect(() => {
    if (theme === 'dark') document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
    localStorage.setItem('theme', theme);
  }, [theme]);

  const showMsg = (type: 'success' | 'error' | 'warning', text: string) => {
    setMessage({ type, text });
    setTimeout(() => setMessage(null), 5000);
  };

  const logTransaction = async (type: Transaction['type'], amount: number, currency: Transaction['currency'], description: string) => {
    const tx: Transaction = { id: `tx-${Date.now()}`, type, amount, currency, description, timestamp: new Date().toISOString() };
    await indexedDbService.addTransaction(tx);
    setTransactions(prev => [tx, ...prev]);
  };

  // Improved Marketplace Generation
  const generateMarketOffers = useCallback(async (force: boolean = false) => {
    if (!force && marketOffers.length > 0) return;
    setIsLoading(true);
    const newOffers: MarketOffer[] = [];
    for (const merchant of MERCHANTS) {
      try {
        const isAI = merchant.id === 'm3' && Math.random() > 0.4;
        const pkm = isAI 
          ? await pokemonApiService.generateAIPokemon("Special Mystery Monster") 
          : await pokemonApiService.generatePokemon(merchant.id === 'm3' ? BattleDifficulty.HARD : BattleDifficulty.NORMAL);
        
        let costTokens = 0;
        let costStardust = 0;

        if (merchant.id === 'm1') costTokens = 25 + Math.floor(Math.random() * 15);
        else if (merchant.id === 'm2') costTokens = 45 + Math.floor(Math.random() * 30);
        else { // Shadow Jack
          costStardust = 15 + Math.floor(Math.random() * 25);
        }

        newOffers.push({
          id: `offer-${merchant.id}-${Date.now()}`,
          merchantId: merchant.id,
          type: 'buy',
          reward: pkm,
          costTokens: costTokens || undefined,
          costStardust: costStardust || undefined,
          expiresAt: Date.now() + 3600000 // 1 hour
        });
      } catch (e) { console.error(e); }
    }
    setMarketOffers(newOffers);
    setIsLoading(false);
  }, [marketOffers.length]);

  const fetchAppData = useCallback(async () => {
    setIsLoading(true);
    try {
      const fetchedPokemons = await indexedDbService.getPokemons();
      setPokemons(fetchedPokemons);
      const settings = await indexedDbService.getUserSettings();
      setUserSettings(settings);
      const txs = await indexedDbService.getTransactions();
      setTransactions(txs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()));
      await generateMarketOffers();
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  }, [generateMarketOffers]);

  useEffect(() => { fetchAppData(); }, [fetchAppData]);

  const handleHardReset = async () => {
    if (window.confirm("Voulez-vous vraiment effacer toutes vos données ?")) {
      await indexedDbService.clearDatabase();
      window.location.reload();
    }
  };

  const handleMarketPurchase = async (offer: MarketOffer) => {
    if (!userSettings) return;
    const tokensCost = offer.costTokens || 0;
    const stardustCost = offer.costStardust || 0;

    if (userSettings.tokens < tokensCost) return showMsg('error', 'Pas assez de jetons.');
    if (userSettings.stardust < stardustCost) return showMsg('error', 'Pas assez de poussière.');

    const newTokens = userSettings.tokens - tokensCost;
    const newStardust = userSettings.stardust - stardustCost;

    const updatedSettings = { ...userSettings, tokens: newTokens, stardust: newStardust };
    await indexedDbService.updateUserSettings(updatedSettings);
    await indexedDbService.addPokemon(offer.reward);
    
    setUserSettings(updatedSettings);
    setPokemons(prev => [...prev, offer.reward]);
    setMarketOffers(prev => prev.filter(o => o.id !== offer.id));
    
    logTransaction('purchase', -(tokensCost || stardustCost), tokensCost ? 'tokens' : 'stardust', `Achat au marché: ${offer.reward.name}`);
    showMsg('success', `${offer.reward.name} a été ajouté à votre collection !`);
    playSound('capture', userSettings.volume);
  };

  const getFinalStats = (pkm: Pokemon) => {
    const equipBonus = pkm.equippedItemId ? 1.15 : 1;
    const bondBonus = 1 + (pkm.affinity / 500); // Max +20%
    return {
        attack: Math.floor(pkm.stats.attack * equipBonus * bondBonus),
        defense: Math.floor(pkm.stats.defense * equipBonus),
        speed: Math.floor(pkm.stats.speed * bondBonus),
        accuracy: pkm.stats.accuracy
    };
  };

  const startBattle = async () => {
    if (!selectedFighter) return;
    setIsBattling(true);
    setBattleLog([`Génération de l'adversaire (${battleDifficulty})...`]);
    try {
      const opponent = await pokemonApiService.generatePokemon(battleDifficulty);
      setBattleOpponent(opponent);
      setEnemyHp(opponent.stats.maxHp);
      setPlayerHp(selectedFighter.stats.maxHp);
      
      const pStats = getFinalStats(selectedFighter);
      const oStats = getFinalStats(opponent);

      setBattleTurn(pStats.speed >= oStats.speed ? 'player' : 'enemy');
      setBattleLog(prev => [...prev, `${opponent.name} Niv.${opponent.level} vous défie !`]);
      
      if (pStats.speed < oStats.speed) setTimeout(() => enemyTurn(opponent.stats.maxHp, opponent), 1200);
    } catch (e) {
      setIsBattling(false);
      showMsg('error', "Échec de l'initialisation du combat.");
    }
  };

  const handleMove = (move: Move) => {
    if (battleTurn !== 'player' || !battleOpponent || !selectedFighter) return;
    
    const pStats = getFinalStats(selectedFighter);
    const oStats = getFinalStats(battleOpponent);
    
    let log = `${selectedFighter.name} utilise ${move.name} !`;
    const hit = (Math.random() * 100) <= (move.accuracy * (pStats.accuracy / 100));
    
    if (hit) {
      const isCrit = Math.random() < 0.1;
      let damage = Math.max(8, Math.floor((move.power * (pStats.attack / oStats.defense)) / 2));
      if (isCrit) { damage *= 1.5; log += " COUP CRITIQUE !"; }
      
      const newEnemyHp = Math.max(0, enemyHp - damage);
      setEnemyHp(newEnemyHp);
      playSound('hit', userSettings?.volume);
      setHitAnimation('enemy');
      setBattleLog(prev => [...prev, log, `L'ennemi subit ${Math.floor(damage)} dégâts.`]);
      
      if (newEnemyHp <= 0) { endBattle(true); return; }
    } else {
      setBattleLog(prev => [...prev, log, "L'attaque a échoué !"]);
    }
    
    setBattleTurn('enemy');
    setTimeout(() => enemyTurn(enemyHp, battleOpponent), 1200);
  };

  const enemyTurn = (currentEnemyHp: number, opponent: Pokemon) => {
    if (!opponent || !selectedFighter || currentEnemyHp <= 0) return;
    
    const oStats = getFinalStats(opponent);
    const pStats = getFinalStats(selectedFighter);
    
    const moves = opponent.moves;
    const move = moves[Math.floor(Math.random() * moves.length)];
    
    let log = `${opponent.name} riposte avec ${move.name} !`;
    const hit = (Math.random() * 100) <= (move.accuracy * (oStats.accuracy / 100));
    
    if (hit) {
      const damage = Math.max(8, Math.floor((move.power * (oStats.attack / pStats.defense)) / 2));
      const newPlayerHp = Math.max(0, playerHp - damage);
      setPlayerHp(newPlayerHp);
      playSound('hit', userSettings?.volume);
      setHitAnimation('player');
      setBattleLog(prev => [...prev, log, `Votre Pokémon subit ${Math.floor(damage)} dégâts.`]);
      
      if (newPlayerHp <= 0) { endBattle(false); return; }
    } else {
      setBattleLog(prev => [...prev, log, "L'ennemi a raté son coup !"]);
    }
    setBattleTurn('player');
  };

  const endBattle = async (victory: boolean) => {
    if (victory && userSettings && selectedFighter) {
      const rewards = BATTLE_REWARDS[battleDifficulty];
      const updatedAffinity = Math.min(100, selectedFighter.affinity + (battleDifficulty === BattleDifficulty.BOSS ? 10 : 2));
      const updatedPkm = { ...selectedFighter, affinity: updatedAffinity };
      
      await indexedDbService.updatePokemon(updatedPkm);
      setPokemons(prev => prev.map(p => p.id === updatedPkm.id ? updatedPkm : p));
      
      const newTokens = userSettings.tokens + rewards.tokens;
      const newStardust = userSettings.stardust + rewards.stardust;
      const newXP = userSettings.xp + rewards.xp;
      
      setUserSettings({ ...userSettings, tokens: newTokens, stardust: newStardust, xp: newXP });
      await indexedDbService.updateUserSettings({ tokens: newTokens, stardust: newStardust, xp: newXP });
      
      logTransaction('battle_reward', rewards.tokens, 'tokens', `Victoire Arène (${battleDifficulty})`);
      showMsg('success', `VICTOIRE ! +${rewards.tokens} Jetons & +${rewards.stardust} Poussière.`);
      playSound('victory', userSettings.volume);
    } else {
      setBattleLog(prev => [...prev, "Défaite... Retentez votre chance !"]);
    }
    setTimeout(() => { setIsBattling(false); setBattleOpponent(null); }, 3000);
  };

  const equipItem = async (pkmId: string, itemId: string) => {
      const pkm = pokemons.find(p => p.id === pkmId);
      if (!pkm) return;
      const updated = { ...pkm, equippedItemId: itemId };
      await indexedDbService.updatePokemon(updated);
      setPokemons(prev => prev.map(p => p.id === pkmId ? updated : p));
      showMsg('success', "Relique équipée !");
  };

  const filteredPokemons = useMemo(() => {
    let list = pokemons.filter(p => p.status === PokemonStatus.OWNED);
    if (typeFilter !== 'all') list = list.filter(p => p.types.includes(typeFilter));
    if (searchTerm.trim() !== '') list = list.filter(p => p.name.toLowerCase().includes(searchTerm.toLowerCase()));
    return list;
  }, [pokemons, typeFilter, searchTerm]);

  const typeDistribution = useMemo(() => {
    const counts: Record<string, number> = {};
    const owned = pokemons.filter(p => p.status === PokemonStatus.OWNED);
    if (owned.length === 0) return [];
    
    owned.forEach(p => {
        p.types.forEach(t => {
            counts[t] = (counts[t] || 0) + 1;
        });
    });

    return Object.entries(counts)
        .map(([type, count]) => ({ type, count, percentage: Math.round((count / owned.length) * 100) }))
        .sort((a, b) => b.count - a.count);
  }, [pokemons]);

  const winProbability = useMemo(() => {
    if (!selectedFighter) return 0;
    const pStats = getFinalStats(selectedFighter);
    const pPower = pStats.attack + pStats.defense + pStats.speed + (selectedFighter.level * 5);
    
    const difficultyPowers: Record<BattleDifficulty, number> = {
        [BattleDifficulty.EASY]: 150,
        [BattleDifficulty.NORMAL]: 300,
        [BattleDifficulty.HARD]: 500,
        [BattleDifficulty.ELITE]: 800,
        [BattleDifficulty.BOSS]: 1500,
    };
    
    const oPower = difficultyPowers[battleDifficulty];
    return Math.min(99, Math.max(1, Math.floor((pPower / (pPower + oPower)) * 100)));
  }, [selectedFighter, battleDifficulty]);

  if (!userSettings) return <div className="h-screen flex items-center justify-center dark:bg-slate-950"><Loader2 className="animate-spin text-indigo-600" size={64}/></div>;

  return (
    <div className="min-h-screen pb-24 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 transition-colors duration-300">
      <div className="container mx-auto p-4 max-w-7xl">
        <header className="flex flex-col lg:flex-row items-center justify-between mb-8 p-6 bg-white dark:bg-slate-900 rounded-[2rem] shadow-sm border border-slate-200 dark:border-slate-800 gap-6">
          <div className="flex items-center gap-4">
             <div className="p-3 bg-indigo-600 rounded-2xl shadow-indigo-200 dark:shadow-indigo-900 shadow-lg"><ZapIcon className="h-8 w-8 text-white" /></div>
             <div>
               <h1 className="text-3xl font-black text-slate-900 dark:text-white leading-none">PokeLab AI</h1>
               <p className="text-slate-400 font-bold text-[10px] uppercase tracking-widest mt-1">Dresseur Niv.{userSettings.level} • {userSettings.inventory.length} objets</p>
             </div>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4">
             <div className="bg-amber-50 dark:bg-amber-950/30 px-5 py-2.5 rounded-2xl border border-amber-100 dark:border-amber-900 flex items-center gap-3"><Gem className="text-amber-500 w-4 h-4" /><span className="font-black text-amber-900 dark:text-amber-400 text-xl">{userSettings.tokens}</span></div>
             <div className="bg-purple-50 dark:bg-purple-950/30 px-5 py-2.5 rounded-2xl border border-purple-100 dark:border-purple-900 flex items-center gap-3"><Star className="text-purple-500 w-4 h-4 fill-purple-500" /><span className="font-black text-purple-900 dark:text-purple-400 text-xl">{userSettings.stardust}</span></div>
             <button onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')} className="p-3 bg-slate-100 dark:bg-slate-800 rounded-2xl text-slate-600 dark:text-slate-300 hover:scale-110 active:scale-90 transition-all"><Sun size={20} className="hidden dark:block"/><Moon size={20} className="block dark:hidden"/></button>
          </div>
        </header>

        <main role="main" className="animate-in fade-in slide-in-from-bottom-2 duration-700">
          {activeTab === 'collection' && (
            <section className="space-y-8">
              <div className="bg-white dark:bg-slate-900 p-6 rounded-[2rem] shadow-sm border border-slate-200 dark:border-slate-800 flex flex-col md:flex-row gap-4">
                  <div className="relative flex-grow">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                    <input type="text" placeholder="Chercher un Pokémon..." className="w-full pl-12 pr-4 py-3 rounded-2xl bg-slate-50 dark:bg-slate-800 border-none text-slate-700 dark:text-slate-200 focus:ring-2 focus:ring-indigo-500" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)}/>
                  </div>
                  <div className="flex gap-2">
                    <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-800 px-4 py-2 rounded-2xl"><Filter size={16} className="text-slate-400"/><select className="bg-transparent border-none font-bold text-sm text-slate-700 dark:text-slate-200 outline-none" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}><option value="all">Tous Types</option>{Object.keys(TYPE_COLORS).map(t => <option key={t} value={t}>{t.toUpperCase()}</option>)}</select></div>
                  </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
                {filteredPokemons.map((pkm, idx) => (
                  <div key={pkm.id} className="group bg-white dark:bg-slate-900 rounded-[2.5rem] shadow-sm hover:shadow-2xl border border-slate-100 dark:border-slate-800 overflow-hidden transition-all duration-500 flex flex-col scale-in" style={{ animationDelay: `${idx * 50}ms` }}>
                    <div className="relative aspect-square bg-slate-50 dark:bg-slate-800/50 flex items-center justify-center p-10 overflow-hidden">
                      <img src={`data:image/png;base64,${pkm.imageBase64}`} alt={pkm.name} className="w-full h-full object-contain group-hover:scale-125 transition-transform duration-700 z-10" />
                      <div className="absolute top-6 right-6 flex flex-col items-end gap-2 z-20">
                          <div className="px-4 py-1.5 rounded-full text-[10px] font-black tracking-widest shadow-sm bg-slate-900 dark:bg-white dark:text-slate-900 text-white">{pkm.rarity}</div>
                          <div className="px-2 py-0.5 rounded-lg text-[8px] font-black uppercase tracking-wider bg-indigo-500 text-white">Bond: {pkm.affinity}%</div>
                      </div>
                    </div>
                    <div className="p-8 space-y-4">
                      <div className="flex justify-between items-center"><h4 className="text-2xl font-black text-slate-800 dark:text-white leading-none">{pkm.name}</h4><span className="text-indigo-600 dark:text-indigo-400 font-black text-sm">LV.{pkm.level}</span></div>
                      <div className="flex items-center gap-2 text-xs font-bold text-slate-400"><ShieldAlert size={14}/> {pkm.trait}</div>
                      <div className="space-y-2 pt-2 border-t dark:border-slate-800">
                          <StatBar label="Attaque" value={pkm.stats.attack} max={250} color="bg-red-500" />
                          <StatBar label="Défense" value={pkm.stats.defense} max={250} color="bg-blue-500" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {activeTab === 'battle' && (
             <section className="max-w-5xl mx-auto space-y-8">
                {!isBattling && (
                    <div className="bg-white dark:bg-slate-900 p-12 rounded-[4rem] shadow-2xl border border-slate-200 dark:border-slate-800 animate-in fade-in duration-500">
                        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-4">
                            <h3 className="text-4xl font-black flex items-center gap-4 text-red-500"><Sword size={48}/> Arène de Choc</h3>
                            <div className="flex flex-wrap gap-2 bg-slate-100 dark:bg-slate-800 p-2 rounded-3xl">
                                {Object.values(BattleDifficulty).map(d => (
                                    <button 
                                        key={d} 
                                        onClick={() => setBattleDifficulty(d)}
                                        className={`px-4 py-2 rounded-2xl text-[10px] font-black uppercase transition-all ${battleDifficulty === d ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-400 hover:text-slate-600'}`}
                                    >
                                        {d}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
                            <div className="bg-slate-50 dark:bg-slate-800/30 p-12 rounded-[3rem] border-4 border-dashed border-slate-200 dark:border-slate-800 text-center relative">
                                {selectedFighter ? (
                                    <div className="animate-in zoom-in duration-500">
                                        <img src={`data:image/png;base64,${selectedFighter.imageBase64}`} className="h-64 w-64 mx-auto object-contain mb-6 drop-shadow-2xl" />
                                        <h4 className="text-3xl font-black">{selectedFighter.name}</h4>
                                        <div className="flex flex-col gap-2 mt-4 items-center">
                                            <div className="px-4 py-1.5 bg-white dark:bg-slate-800 rounded-2xl text-xs font-black border dark:border-slate-700 flex items-center gap-2">
                                                <Target size={14} className="text-indigo-500"/> Chance de Victoire: {winProbability}%
                                            </div>
                                            <div className="px-4 py-1.5 bg-amber-50 dark:bg-amber-900/20 rounded-2xl text-xs font-black text-amber-600 flex items-center gap-2">
                                                <Gem size={14}/> Butin: {BATTLE_REWARDS[battleDifficulty].tokens} Jetons
                                            </div>
                                        </div>
                                    </div>
                                ) : <div className="py-20 flex flex-col items-center gap-4"><Info className="text-slate-300" size={48}/><p className="italic text-slate-300 font-black text-xl">Choisissez un combattant</p></div>}
                            </div>
                            <div className="space-y-8">
                                <p className="text-xs font-black text-slate-400 uppercase tracking-widest">Vos Pokémon prêts</p>
                                <div className="grid grid-cols-4 gap-4 max-h-64 overflow-y-auto pr-2 custom-scrollbar">
                                    {filteredPokemons.map(p => (
                                        <button 
                                            key={p.id} 
                                            onClick={() => setSelectedFighter(p)} 
                                            className={`aspect-square p-3 rounded-3xl border-4 transition-all ${selectedFighter?.id === p.id ? 'border-indigo-600 bg-white shadow-xl scale-110' : 'border-slate-100 dark:border-slate-800 bg-slate-50 hover:border-slate-300'}`}
                                        >
                                            <img src={`data:image/png;base64,${p.imageBase64}`} className="w-full h-full object-contain" />
                                        </button>
                                    ))}
                                </div>
                                <Button className="w-full py-8 text-3xl font-black rounded-[2rem] bg-red-600 hover:bg-red-700 shadow-xl shadow-red-200 dark:shadow-red-900/20" onClick={() => startBattle()} disabled={!selectedFighter}>LANCER LE COMBAT</Button>
                            </div>
                        </div>
                    </div>
                )}

                {isBattling && (
                    <div className="bg-white dark:bg-slate-900 p-12 rounded-[4rem] shadow-2xl border border-slate-200 dark:border-slate-800 relative overflow-hidden animate-in zoom-in duration-300">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-16 relative z-10">
                            <div className="flex flex-col items-center space-y-6">
                                <div className="w-full max-w-sm bg-white dark:bg-slate-800 p-6 rounded-3xl shadow-xl border border-slate-100 dark:border-slate-700 transition-transform duration-150" style={{ transform: hitAnimation === 'enemy' ? 'translateX(10px) scale(0.95)' : 'none' }}>
                                    <div className="flex justify-between font-black text-sm mb-2 uppercase">
                                        <span>{battleOpponent?.name} <span className="text-[10px] text-slate-400">NIV.{battleOpponent?.level}</span></span>
                                        <span className="text-red-500">{enemyHp} HP</span>
                                    </div>
                                    <div className="h-4 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden"><div className="h-full bg-red-500 transition-all duration-500" style={{ width: `${(enemyHp / (battleOpponent?.stats.maxHp || 1)) * 100}%` }}></div></div>
                                </div>
                                <img src={`data:image/png;base64,${battleOpponent?.imageBase64}`} className={`h-64 w-64 object-contain transition-all duration-300 ${hitAnimation === 'enemy' ? 'brightness-150 scale-110 blur-sm' : ''}`} />
                            </div>
                            <div className="flex flex-col items-center space-y-6">
                                <div className="w-full max-w-sm bg-white dark:bg-slate-800 p-6 rounded-3xl shadow-xl border border-slate-100 dark:border-slate-700 transition-transform duration-150" style={{ transform: hitAnimation === 'player' ? 'translateX(-10px) scale(0.95)' : 'none' }}>
                                    <div className="flex justify-between font-black text-sm mb-2 uppercase">
                                        <span>{selectedFighter?.name} <span className="text-[10px] text-slate-400">NIV.{selectedFighter?.level}</span></span>
                                        <span className="text-green-600">{playerHp} HP</span>
                                    </div>
                                    <div className="h-4 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden"><div className="h-full bg-green-500 transition-all duration-500" style={{ width: `${(playerHp / (selectedFighter?.stats.maxHp || 1)) * 100}%` }}></div></div>
                                </div>
                                <img src={`data:image/png;base64,${selectedFighter?.imageBase64}`} className={`h-64 w-64 object-contain transition-all duration-300 ${hitAnimation === 'player' ? 'brightness-150 scale-110 blur-sm' : ''}`} />
                            </div>
                        </div>
                        <div className="bg-slate-900 text-slate-300 p-8 rounded-[2.5rem] font-mono text-sm h-48 overflow-y-auto mt-10 border-4 border-slate-800 shadow-inner">
                            {battleLog.map((l, i) => <p key={i} className={i === battleLog.length - 1 ? 'text-green-400 font-bold' : ''}>&gt; {l}</p>)}
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mt-8">
                            {selectedFighter?.moves.map((move, i) => (
                                <button 
                                    key={i} 
                                    disabled={battleTurn !== 'player' || !battleOpponent} 
                                    onClick={() => handleMove(move)} 
                                    className="bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 p-8 rounded-[2rem] text-left transition-all border border-slate-200 dark:border-slate-700 active:scale-95 disabled:opacity-50 group"
                                >
                                    <div className="flex justify-between items-center mb-1">
                                        <span className="font-black text-xl group-hover:text-indigo-600 transition-colors">{move.name}</span>
                                        <span className={`text-[10px] font-black px-3 py-1 rounded-full uppercase ${TYPE_COLORS[move.type] || 'bg-slate-400'}`}>{move.type}</span>
                                    </div>
                                    <div className="flex gap-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                                        <span>PUISSANCE: {move.power}</span>
                                        <span>PRÉCISION: {move.accuracy}%</span>
                                    </div>
                                </button>
                            ))}
                        </div>
                    </div>
                )}
             </section>
          )}

          {activeTab === 'market' && (
             <section className="space-y-8 animate-in zoom-in-95 duration-500">
                <div className="bg-indigo-900 dark:bg-indigo-950 text-white p-12 rounded-[3.5rem] shadow-2xl relative overflow-hidden flex flex-col md:flex-row items-center gap-8">
                   <div className="p-6 bg-white/10 backdrop-blur-md rounded-3xl border border-white/20"><Store size={64}/></div>
                   <div className="flex-grow">
                      <h2 className="text-5xl font-black mb-2 tracking-tighter">Marché du Lab</h2>
                      <p className="text-indigo-200 text-lg font-medium">Offres exclusives des marchands itinérants.</p>
                   </div>
                   <Button variant="secondary" className="bg-white text-indigo-900 font-black px-8 py-4 rounded-2xl flex items-center gap-3 active:scale-95" onClick={() => generateMarketOffers(true)}>
                      <RotateCcw size={20}/> RAFRAÎCHIR
                   </Button>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8">
                   {isLoading && marketOffers.length === 0 ? (
                      <div className="col-span-full py-20 text-center"><Loader2 className="animate-spin mx-auto text-indigo-600 mb-4" size={48}/><p className="font-black text-slate-400 uppercase tracking-widest">Arrivage en cours...</p></div>
                   ) : marketOffers.map(offer => {
                      const merchant = MERCHANTS.find(m => m.id === offer.merchantId);
                      return (
                        <div key={offer.id} className="bg-white dark:bg-slate-900 p-8 rounded-[3rem] shadow-xl border border-slate-100 dark:border-slate-800 flex flex-col group relative">
                             <div className="flex items-center gap-3 mb-6">
                                <div className="w-10 h-10 bg-indigo-100 dark:bg-indigo-900 rounded-full flex items-center justify-center text-indigo-600 dark:text-indigo-400"><User size={20}/></div>
                                <div><p className="font-black text-sm">{merchant?.name}</p><p className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">Spécialité: {merchant?.specialty}</p></div>
                             </div>
                             <div className="bg-slate-50 dark:bg-slate-800/50 rounded-[2rem] p-8 mb-6 flex-grow flex flex-col items-center">
                                <img src={`data:image/png;base64,${offer.reward.imageBase64}`} className="w-48 h-48 object-contain mb-4 group-hover:scale-110 transition-transform duration-500" />
                                <h4 className="text-2xl font-black mb-4">{offer.reward.name}</h4>
                                <div className="w-full space-y-3">
                                    <StatBar label="Attaque" value={offer.reward.stats.attack} max={250} color="bg-red-500" />
                                    <StatBar label="Défense" value={offer.reward.stats.defense} max={250} color="bg-blue-500" />
                                </div>
                             </div>
                             <Button className="w-full py-5 text-xl font-black rounded-[1.5rem] flex items-center justify-center gap-3 shadow-lg active:scale-95" onClick={() => handleMarketPurchase(offer)}>
                                {offer.costTokens ? <><Gem size={24}/> {offer.costTokens}</> : <><Star size={24} fill="currentColor"/> {offer.costStardust}</>}
                             </Button>
                        </div>
                      );
                   })}
                </div>
             </section>
          )}

          {activeTab === 'profile' && (
            <section className="space-y-8 animate-in slide-in-from-right-4 duration-500">
                <div className="flex justify-center gap-4 bg-white dark:bg-slate-900 p-2 rounded-3xl border dark:border-slate-800">
                    <button onClick={() => setProfileSubTab('stats')} className={`px-8 py-2 rounded-2xl font-black text-sm transition-all ${profileSubTab === 'stats' ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-400'}`}>STATISTIQUES</button>
                    <button onClick={() => setProfileSubTab('inventory')} className={`px-8 py-2 rounded-2xl font-black text-sm transition-all ${profileSubTab === 'inventory' ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-400'}`}>INVENTAIRE ({userSettings.inventory.length})</button>
                </div>

                {profileSubTab === 'stats' && (
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                        <div className="flex flex-col gap-8">
                            <div className="bg-white dark:bg-slate-900 p-8 rounded-[3rem] shadow-xl border border-slate-200 dark:border-slate-800 text-center">
                                <div className="w-24 h-24 bg-indigo-600 text-white rounded-full flex items-center justify-center text-4xl font-black mx-auto mb-4 border-4 border-indigo-400 shadow-lg">{userSettings.level}</div>
                                <h2 className="text-2xl font-black">Maitre du Lab</h2>
                                <p className="text-slate-400 font-bold uppercase tracking-widest text-[10px] mt-2">Exp: {userSettings.xp}</p>
                            </div>
                            <div className="bg-white dark:bg-slate-900 p-8 rounded-[3rem] shadow-xl border border-slate-200 dark:border-slate-800">
                                <h3 className="text-xl font-black mb-6 flex items-center gap-2"><Activity className="text-indigo-600"/> Collection</h3>
                                <div className="space-y-4">
                                    <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl flex justify-between items-center">
                                        <p className="text-[10px] font-black text-slate-400 uppercase">Total Pokémon</p>
                                        <p className="text-xl font-black">{pokemons.length}</p>
                                    </div>
                                    <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl flex justify-between items-center">
                                        <p className="text-[10px] font-black text-slate-400 uppercase">Moy. Bond</p>
                                        <p className="text-xl font-black">{Math.floor(pokemons.reduce((acc, p) => acc + p.affinity, 0) / (pokemons.length || 1))}%</p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="lg:col-span-2 bg-white dark:bg-slate-900 p-8 rounded-[3rem] shadow-xl border border-slate-200 dark:border-slate-800">
                            <h3 className="text-xl font-black mb-8 flex items-center gap-2"><PieChart className="text-indigo-600"/> Répartition par Type</h3>
                            {typeDistribution.length === 0 ? (
                                <p className="text-center text-slate-400 py-20 italic">Aucun Pokémon dans votre collection.</p>
                            ) : (
                                <div className="space-y-6">
                                    {typeDistribution.map((item) => (
                                        <div key={item.type} className="space-y-2">
                                            <div className="flex justify-between items-center">
                                                <div className="flex items-center gap-2">
                                                    <span className={`w-3 h-3 rounded-full ${TYPE_COLORS[item.type]?.split(' ')[0] || 'bg-slate-400'}`}></span>
                                                    <span className="font-black text-sm uppercase tracking-wider">{item.type}</span>
                                                </div>
                                                <span className="text-xs font-black text-slate-400">{item.count} ({item.percentage}%)</span>
                                            </div>
                                            <div className="h-3 bg-slate-50 dark:bg-slate-800 rounded-full overflow-hidden">
                                                <div 
                                                    className={`h-full ${TYPE_COLORS[item.type]?.split(' ')[0] || 'bg-slate-400'} transition-all duration-1000`} 
                                                    style={{ width: `${item.percentage}%` }}
                                                ></div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {profileSubTab === 'inventory' && (
                    <div className="bg-white dark:bg-slate-900 p-8 rounded-[3rem] shadow-xl border border-slate-200 dark:border-slate-800">
                        <h3 className="text-2xl font-black mb-8 flex items-center gap-3"><Boxes className="text-indigo-600"/> Sac à Dos</h3>
                        {userSettings.inventory.length === 0 ? (
                            <div className="p-20 text-center text-slate-400 italic">Votre sac est vide. Combattez pour trouver des objets !</div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                {userSettings.inventory.map((item) => (
                                    <div key={item.id} className="p-6 bg-slate-50 dark:bg-slate-800 rounded-[2rem] border border-slate-100 dark:border-slate-700 flex flex-col">
                                        <div className="flex justify-between items-start mb-4">
                                            <div className={`p-3 rounded-2xl text-white ${RARITY_COLORS[item.rarity]}`}>
                                                {item.category === 'equipment' ? <Briefcase size={24}/> : <FlaskConical size={24}/>}
                                            </div>
                                            <span className="text-[10px] font-black uppercase text-slate-400">{item.rarity}</span>
                                        </div>
                                        <h4 className="font-black text-lg mb-1">{item.name}</h4>
                                        <p className="text-xs text-slate-400 mb-6">{item.description}</p>
                                        {item.category === 'equipment' && (
                                            <div className="mt-auto pt-4 border-t dark:border-slate-700">
                                                <select className="w-full bg-white dark:bg-slate-700 p-2 rounded-xl text-xs font-bold" onChange={(e) => equipItem(e.target.value, item.id)} defaultValue="">
                                                    <option value="" disabled>Équiper...</option>
                                                    {pokemons.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                                                </select>
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}
            </section>
          )}

          {activeTab === 'lab' && (
            <section className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-10">
               <div className="bg-white dark:bg-slate-900 p-12 rounded-[4rem] shadow-xl border border-slate-200 dark:border-slate-800 text-center flex flex-col items-center">
                  <div className="w-24 h-24 bg-indigo-50 dark:bg-indigo-950/30 rounded-[2rem] flex items-center justify-center mb-8"><Sparkles className="text-indigo-600" size={48}/></div>
                  <h3 className="text-4xl font-black text-slate-900 dark:text-white mb-4">Mondial</h3>
                  <Button onClick={() => { setIsGenerating(true); pokemonApiService.generatePokemon().then(p => { indexedDbService.addPokemon(p); setPokemons(prev => [...prev, p]); showMsg('success', 'Invoqué !'); setIsGenerating(false); }); }} disabled={isGenerating || userSettings.tokens < GENERATION_COST} className="w-full py-6 text-2xl font-black rounded-[2rem]">INVOQUER ({GENERATION_COST} <Gem size={24}/>)</Button>
               </div>
               <div className="bg-slate-900 p-12 rounded-[4rem] shadow-2xl text-center flex flex-col items-center text-white relative">
                  <div className="w-24 h-24 bg-white/10 rounded-[2rem] flex items-center justify-center mb-8"><Wand2 size={48}/></div>
                  <h3 className="text-4xl font-black mb-4">Chimère AI</h3>
                  <input type="text" placeholder="Description..." className="w-full p-6 rounded-[2rem] bg-white/10 border border-white/20 text-white mb-8 text-center" value={aiPrompt} onChange={(e) => setAiPrompt(e.target.value)} />
                  <Button variant="secondary" onClick={() => { setIsGenerating(true); pokemonApiService.generateAIPokemon(aiPrompt).then(p => { indexedDbService.addPokemon(p); setPokemons(prev => [...prev, p]); setIsGenerating(false); setAiPrompt(''); showMsg('success', 'Créé !'); }); }} disabled={isGenerating || userSettings.tokens < AI_GENERATION_COST} className="w-full py-6 text-2xl font-black rounded-[2rem] bg-white text-slate-900">{isGenerating ? 'GENÉRATION...' : `CRÉER (${AI_GENERATION_COST} \u1322)`}</Button>
               </div>
            </section>
          )}

          {activeTab === 'settings' && (
             <section className="max-w-4xl mx-auto space-y-8 animate-in slide-in-from-bottom-4 duration-500">
                <div className="bg-white dark:bg-slate-900 p-10 rounded-[3rem] shadow-xl border border-slate-200 dark:border-slate-800">
                   <h3 className="text-2xl font-black mb-8 flex items-center gap-3"><Settings className="text-slate-400"/> Paramètres</h3>
                   <div className="space-y-8">
                       <div className="flex justify-between items-center bg-slate-50 dark:bg-slate-800 p-6 rounded-2xl">
                           <span className="font-black text-xs uppercase tracking-widest flex items-center gap-2">{userSettings.volume > 0 ? <Volume2 size={16}/> : <VolumeX size={16}/>} Volume</span>
                           <input type="range" min="0" max="1" step="0.1" value={userSettings.volume} onChange={(e) => { const v = parseFloat(e.target.value); setUserSettings({ ...userSettings, volume: v }); indexedDbService.updateUserSettings({ volume: v }); }} className="w-1/2 h-2 accent-indigo-600"/>
                       </div>
                       <div className="flex gap-4">
                           <Button variant="danger" className="flex-grow font-black py-4 rounded-2xl" onClick={handleHardReset}><RotateCcw size={18} className="mr-2"/> RÉINITIALISER TOUT</Button>
                           <Button variant="secondary" className="flex-grow font-black py-4 rounded-2xl" onClick={() => { const data = JSON.stringify({ pokemons, userSettings }); const blob = new Blob([data], {type: 'application/json'}); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = 'pokelab_backup.json'; a.click(); }}><Download size={18} className="mr-2"/> BACKUP</Button>
                       </div>
                   </div>
                </div>
             </section>
          )}
        </main>
      </div>

      <nav role="navigation" className="fixed bottom-8 left-1/2 -translate-x-1/2 bg-slate-900/90 dark:bg-black/80 backdrop-blur-xl p-3 rounded-[2.5rem] flex items-center gap-2 shadow-2xl z-50 border border-white/10 transition-all duration-300">
        <NavButton active={activeTab === 'collection'} onClick={() => setActiveTab('collection')} icon={<LayoutGrid size={24}/>} label="Collection" />
        <NavButton active={activeTab === 'lab'} onClick={() => setActiveTab('lab')} icon={<Wand2 size={24}/>} label="Lab" />
        <NavButton active={activeTab === 'battle'} onClick={() => setActiveTab('battle')} icon={<Sword size={24}/>} label="Combat" />
        <NavButton active={activeTab === 'market'} onClick={() => setActiveTab('market')} icon={<ShoppingBag size={24}/>} label="Marché" />
        <NavButton active={activeTab === 'profile'} onClick={() => setActiveTab('profile')} icon={<User size={24}/>} label="Profil" />
        <NavButton active={activeTab === 'settings'} onClick={() => setActiveTab('settings')} icon={<Settings size={24}/>} label="Réglages" />
      </nav>

      {message && <div className={`fixed top-8 left-1/2 -translate-x-1/2 z-[100] p-4 rounded-3xl shadow-2xl flex items-center gap-4 animate-in slide-in-from-top-8 ${message.type === 'success' ? 'bg-green-600 text-white' : (message.type === 'warning' ? 'bg-amber-500 text-white' : 'bg-red-600 text-white')}`}><span className="font-black text-lg">{message.text}</span><button onClick={() => setMessage(null)} className="p-1 hover:bg-white/10 rounded-full transition-colors"><XCircle size={24}/></button></div>}
    </div>
  );
};

const NavButton: React.FC<{ active: boolean, onClick: () => void, icon: React.ReactNode, label: string }> = ({ active, onClick, icon, label }) => (
  <button onClick={onClick} aria-label={label} className={`w-14 h-14 flex items-center justify-center rounded-2xl transition-all duration-300 ${active ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/50 scale-125 mx-2' : 'text-slate-400 hover:text-white hover:bg-white/10'}`}>{icon}</button>
);

export default App;
