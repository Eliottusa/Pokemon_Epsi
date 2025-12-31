
// services/indexedDbService.ts

import { Pokemon, DB_NAME, DB_VERSION, StoreNames, Transaction, UserSettings, Achievement } from '../types';

export class IndexedDbService {
  private db: IDBDatabase | null = null;

  public async openDatabase(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      if (this.db) {
        resolve(this.db);
        return;
      }

      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = (event: IDBVersionChangeEvent) => {
        const db = (event.target as IDBOpenDBRequest).result;

        if (!db.objectStoreNames.contains(StoreNames.Pokemons)) {
          db.createObjectStore(StoreNames.Pokemons, { keyPath: 'id' });
        }

        if (!db.objectStoreNames.contains(StoreNames.Settings)) {
          db.createObjectStore(StoreNames.Settings, { keyPath: 'id' });
        }

        if (!db.objectStoreNames.contains(StoreNames.Transactions)) {
          db.createObjectStore(StoreNames.Transactions, { keyPath: 'id' });
        }
      };

      request.onsuccess = (event: Event) => {
        this.db = (event.target as IDBOpenDBRequest).result;
        resolve(this.db);
      };

      request.onerror = (event: Event) => {
        reject((event.target as IDBOpenDBRequest).error);
      };
    });
  }

  private async withTransaction<T>(
    storeName: StoreNames,
    mode: IDBTransactionMode,
    callback: (store: IDBObjectStore) => Promise<T>,
  ): Promise<T> {
    const db = await this.openDatabase();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(storeName, mode);
      const store = transaction.objectStore(storeName);
      callback(store).then(resolve).catch(reject);
    });
  }

  public async addPokemon(pokemon: Pokemon): Promise<Pokemon> {
    return this.withTransaction<Pokemon>(StoreNames.Pokemons, 'readwrite', (store) => {
      return new Promise((resolve, reject) => {
        const request = store.add(pokemon);
        request.onsuccess = () => resolve(pokemon);
        request.onerror = () => reject(request.error);
      });
    });
  }

  public async getPokemons(): Promise<Pokemon[]> {
    return this.withTransaction<Pokemon[]>(StoreNames.Pokemons, 'readonly', (store) => {
      return new Promise((resolve, reject) => {
        const request = store.getAll();
        request.onsuccess = () => resolve(request.result as Pokemon[]);
        request.onerror = () => reject(request.error);
      });
    });
  }

  public async updatePokemon(pokemon: Pokemon): Promise<Pokemon> {
    return this.withTransaction<Pokemon>(StoreNames.Pokemons, 'readwrite', (store) => {
      return new Promise((resolve, reject) => {
        const request = store.put(pokemon);
        request.onsuccess = () => resolve(pokemon);
        request.onerror = () => reject(request.error);
      });
    });
  }

  public async getUserSettings(): Promise<UserSettings> {
    return this.withTransaction<UserSettings>(StoreNames.Settings, 'readwrite', (store) => {
      return new Promise((resolve, reject) => {
        const request = store.get('userSettings');
        request.onsuccess = () => {
          let settings = request.result as UserSettings | undefined;
          if (!settings) {
            const initial: UserSettings = { 
              id: 'userSettings', 
              tokens: 100, 
              stardust: 0, 
              xp: 0, 
              level: 1, 
              achievements: [], 
              activeQuests: [],
              seasonalScore: 0,
              currentSeason: 1,
              volume: 0.5,
              inventory: []
            };
            store.add(initial);
            resolve(initial);
          } else {
            // Migration for deep inventory
            if (!Array.isArray(settings.inventory)) {
                settings.inventory = [];
            }
            resolve(settings);
          }
        };
        request.onerror = () => reject(request.error);
      });
    });
  }

  public async updateUserSettings(settings: Partial<UserSettings>): Promise<UserSettings> {
    const current = await this.getUserSettings();
    const updated = { ...current, ...settings };
    return this.withTransaction<UserSettings>(StoreNames.Settings, 'readwrite', (store) => {
      return new Promise((resolve, reject) => {
        const request = store.put(updated);
        request.onsuccess = () => resolve(updated);
        request.onerror = () => reject(request.error);
      });
    });
  }

  public async addTransaction(tx: Transaction): Promise<Transaction> {
    return this.withTransaction<Transaction>(StoreNames.Transactions, 'readwrite', (store) => {
      return new Promise((resolve, reject) => {
        const request = store.add(tx);
        request.onsuccess = () => resolve(tx);
        request.onerror = () => reject(request.error);
      });
    });
  }

  public async getTransactions(): Promise<Transaction[]> {
    return this.withTransaction<Transaction[]>(StoreNames.Transactions, 'readonly', (store) => {
      return new Promise((resolve, reject) => {
        const request = store.getAll();
        request.onsuccess = () => resolve(request.result as Transaction[]);
        request.onerror = () => reject(request.error);
      });
    });
  }

  public async clearDatabase(): Promise<void> {
    const db = await this.openDatabase();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([StoreNames.Pokemons, StoreNames.Settings, StoreNames.Transactions], 'readwrite');
      transaction.objectStore(StoreNames.Pokemons).clear();
      transaction.objectStore(StoreNames.Settings).clear();
      transaction.objectStore(StoreNames.Transactions).clear();
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
  }
}

export const indexedDbService = new IndexedDbService();
