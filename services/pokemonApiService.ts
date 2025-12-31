
// services/pokemonApiService.ts

import { Pokemon, PokemonStatus, PokemonRarity, PokemonStats, Move, PokemonTrait, BattleDifficulty } from '../types';
import { GoogleGenAI, Type } from "@google/genai";

const POKEAPI_BASE_URL = 'https://pokeapi.co/api/v2';
const TOTAL_POKEMONS = 1025;

const TRAITS: PokemonTrait[] = ['Brave', 'Calm', 'Timid', 'Aggressive', 'Defensive', 'Reckless'];

const DIFFICULTY_SCALING: Record<BattleDifficulty, { stats: number; level: number }> = {
  [BattleDifficulty.EASY]: { stats: 0.7, level: 3 },
  [BattleDifficulty.NORMAL]: { stats: 1.0, level: 10 },
  [BattleDifficulty.HARD]: { stats: 1.4, level: 25 },
  [BattleDifficulty.ELITE]: { stats: 1.8, level: 40 },
  [BattleDifficulty.BOSS]: { stats: 2.8, level: 65 },
};

export class PokemonApiService {
  private getAI() {
    return new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
  }

  private getRandomRarity(): PokemonRarity {
    const rand = Math.random() * 100;
    if (rand < 0.5) return PokemonRarity.S_PLUS;
    if (rand < 2) return PokemonRarity.S;
    if (rand < 5) return PokemonRarity.A;
    if (rand < 12) return PokemonRarity.B;
    if (rand < 25) return PokemonRarity.C;
    if (rand < 45) return PokemonRarity.D;
    if (rand < 70) return PokemonRarity.E;
    return PokemonRarity.F;
  }

  private getRandomTrait(): PokemonTrait {
    return TRAITS[Math.floor(Math.random() * TRAITS.length)];
  }

  private async imageUrlToBase64(url: string): Promise<string> {
    const response = await fetch(url);
    const blob = await response.blob();
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = (reader.result as string).split(',')[1];
        resolve(base64String);
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }

  private generateDefaultMoves(types: string[]): Move[] {
    return [
      { name: 'Charge', type: 'normal', power: 40, accuracy: 100 },
      { name: types[0] || 'normal', type: types[0] || 'normal', power: 60, accuracy: 90 },
      { name: 'Specialty', type: types[1] || types[0] || 'normal', power: 75, accuracy: 85 }
    ];
  }

  public async generatePokemon(difficulty: BattleDifficulty = BattleDifficulty.NORMAL): Promise<Pokemon> {
    const randomId = Math.floor(Math.random() * TOTAL_POKEMONS) + 1;
    const response = await fetch(`${POKEAPI_BASE_URL}/pokemon/${randomId}`);
    if (!response.ok) throw new Error(`PokeAPI error: ${response.status}`);
    
    const data = await response.json();
    const imageUrl = data.sprites.other['official-artwork'].front_default || data.sprites.front_default;
    const base64Image = await this.imageUrlToBase64(imageUrl);

    const config = DIFFICULTY_SCALING[difficulty];
    const multiplier = config.stats;
    
    const hp = Math.floor((data.stats.find((s: any) => s.stat.name === 'hp')?.base_stat || 50) * multiplier);
    
    const stats: PokemonStats = {
      hp,
      maxHp: hp,
      attack: Math.floor((data.stats.find((s: any) => s.stat.name === 'attack')?.base_stat || 50) * multiplier),
      defense: Math.floor((data.stats.find((s: any) => s.stat.name === 'defense')?.base_stat || 50) * multiplier),
      speed: Math.floor((data.stats.find((s: any) => s.stat.name === 'speed')?.base_stat || 50) * multiplier),
      accuracy: 100,
    };

    const types = data.types.map((t: any) => t.type.name);
    const trait = this.getRandomTrait();

    // Apply Trait modifiers during generation
    if (trait === 'Aggressive') stats.attack += 10;
    if (trait === 'Defensive') stats.defense += 10;
    if (trait === 'Brave') stats.hp += 15;
    if (trait === 'Reckless') { stats.attack += 20; stats.accuracy = 90; }

    return {
      id: `pkm-${data.id}-${Date.now()}`,
      name: (difficulty === BattleDifficulty.BOSS ? 'ULTIMATE ' : '') + data.name.charAt(0).toUpperCase() + data.name.slice(1),
      rarity: this.getRandomRarity(),
      trait,
      affinity: 10,
      types,
      stats,
      moves: this.generateDefaultMoves(types),
      level: config.level + Math.floor(Math.random() * 5),
      exp: 0,
      imageBase64: base64Image,
      generatedAt: new Date().toISOString(),
      status: PokemonStatus.OWNED,
    };
  }

  public async generateAIPokemon(prompt: string, evolvedFrom?: Pokemon): Promise<Pokemon> {
    const ai = this.getAI();
    const systemInstruction = evolvedFrom 
      ? `You are a Pokemon biologist. Create an EVOLVED version of ${evolvedFrom.name} (Types: ${evolvedFrom.types.join(', ')}). The description provided is a general theme or update.`
      : `Generate a new imaginary Pokemon based on a description. Provide name, types, stats, and 3 unique moves.`;

    const metaResponse = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Description: "${prompt}". Provide JSON schema for: name, types (array), hp, attack, defense, speed, moves (array of {name, type, power, accuracy, effect}), image_prompt.`,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING },
            types: { type: Type.ARRAY, items: { type: Type.STRING } },
            hp: { type: Type.INTEGER },
            attack: { type: Type.INTEGER },
            defense: { type: Type.INTEGER },
            speed: { type: Type.INTEGER },
            moves: { 
              type: Type.ARRAY, 
              items: { 
                type: Type.OBJECT, 
                properties: {
                  name: { type: Type.STRING },
                  type: { type: Type.STRING },
                  power: { type: Type.INTEGER },
                  accuracy: { type: Type.INTEGER },
                  effect: { type: Type.STRING, enum: ["poison", "burn", "confuse", "none"] }
                },
                required: ["name", "type", "power", "accuracy"]
              }
            },
            image_prompt: { type: Type.STRING }
          },
          required: ["name", "types", "hp", "attack", "defense", "speed", "moves", "image_prompt"]
        }
      }
    });

    const meta = JSON.parse(metaResponse.text);

    const imageResponse = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: { parts: [{ text: `Digital Art, Official Pokemon artwork, Ken Sugimori style, studio lighting, high resolution: ${meta.image_prompt}` }] },
    });

    let base64Image = "";
    for (const part of imageResponse.candidates[0].content.parts) {
      if (part.inlineData) {
        base64Image = part.inlineData.data;
        break;
      }
    }

    if (!base64Image) throw new Error("AI failed to generate an image.");

    const trait = this.getRandomTrait();

    return {
      id: `ai-pkm-${Date.now()}`,
      name: meta.name,
      rarity: this.getRandomRarity(),
      trait,
      affinity: 20,
      types: meta.types.map((t: string) => t.toLowerCase()),
      stats: { 
        hp: meta.hp, 
        maxHp: meta.hp, 
        attack: meta.attack, 
        defense: meta.defense, 
        speed: meta.speed, 
        accuracy: 100 
      },
      moves: meta.moves,
      level: (evolvedFrom?.level || 1) + 15,
      exp: 0,
      imageBase64: base64Image,
      generatedAt: new Date().toISOString(),
      status: PokemonStatus.OWNED,
      isAI: true,
    };
  }
}

export const pokemonApiService = new PokemonApiService();
