
# Project Tasks

This document tracks all development tasks for the Pokémon Generator application.

## Done

- [x] Initial setup of project-manager documentation.
- [x] Refactor `types.ts` for Pokémon and token interfaces.
- [x] Refactor `services/indexedDbService.ts` for persistence.
- [x] Migrated from custom API to PokeAPI (pokeapi.co).
- [x] Implemented Image-to-Base64 conversion for offline support.
- [x] Implemented weighted random rarity system.
- [x] Refactor `App.tsx` for core logic.
- [x] Implement "Resell Pokémon" functionality.
- [x] Stored and retrieved Pokémon collection from IndexedDB.
- [x] Implemented sorting system.
- [x] Implemented Pokedex scoring system.
- [x] Add more details from PokeAPI (types, base stats) in the card view.
- [x] Add a filter by type (Water, Fire, etc.).
- [x] Add new Pokémon made by AI (Gemini integration).
- [x] UI/UX polishing for PokeAPI integration and AI Lab.
- [x] System to restart the app to 0 and regain all lost credits.
- [x] Turn-based Battle system with complex moves and stats.
- [x] Battle status effects simulation (Logic & Logs).
- [x] Critical hit, Accuracy, and Speed mechanics implemented.
- [x] Trading system (Marketplace) with automated offers.
- [x] Export collection as JSON (Backup/Settings).
- [x] Daily login rewards (Persistence in Settings).
- [x] Evolutionary paths for AI-generated Pokemons (Gemini prompt chains).
- [x] Sound effects for major events (Web Audio API).
- [x] Arena mode with Boss fights (Increased stats & rewards).
- [x] Add marketplace transaction fees (2 tokens Processing Fee).
- [x] Implement dynamic supply and demand in marketplace (Expiring offers).
- [x] Add NPC merchants with distinct specialities.
- [x] Add variable inventories for NPC merchants (Timed random generation).
- [x] Implement timed auctions (Offers expire after 1-6 minutes).
- [x] Add transaction history tracking (New History Tab).
- [x] Create a simulated premium currency (Stardust earned in Battle).
- [x] Add dark / light mode support.
- [x] Improve keyboard accessibility and focus management.
- [x] Optimize mobile-first grid UI.
- [x] Add advanced filtering (Name, Rarity, Type).
- [x] Implement enhanced card and tab transitions (Scale/Fade animations).
- [x] Implement player leveling system (XP from battles, captures, trades).
- [x] Add player reward milestones and profile tab.
- [x] Implement daily quests system.
- [x] Add achievements system with persistent progress.
- [x] Display achievement badges on player profile.
- [x] Add a global leaderboard (simulated) and Seasonal tracking.
- [x] Basic "Shake & Hit" battle animations.
- [x] Correct the Dark mode / Light mode button by configuring Tailwind dark mode.
- [x] Implement simulated Online PVP mode in Battle tab.
- [x] Implement simulated Guild system with perks and membership.
- [x] Add advanced battle animations with SVG-based particles.
- [x] Introduce Seasonal Events banner in Lab with thematic bonuses.
- [x] Correct the reset button functionality.
- [x] Fix NPC merchants with distinct specialities and resource-based purchasing.
- [x] Allow full save export and import (JSON format).
- [x] Add detailed player activity log in Settings.
- [x] Add global statistics (Rarest, Strongest) in Profile tab.
- [x] Add statistics breakdown by Pokémon type.
- [x] Add collection progression charts (CSS based type breakdown).
- [x] Add Pokémon stat visualization (bar charts on cards).
- [x] Add combat prediction preview (win probability estimate in setup).
- [x] Add battle difficulty rating display.
- [x] Add AI difficulty tiers (casual, competitive, chaotic) in Lab.
- [x] Add smart enemy targeting logic (AI picks best moves).
- [x] Limited edition items (Potions, Boosts) and consumable system.
- [x] Sound volume controls in Settings.
- [x] Add Pokémon equipment system (Relics for stats).
- [x] Add collectible items from battle drops.
- [x] Add Pokémon personality traits (influence battle AI).
- [x] Add Pokémon affinity system (Bond bonuses).
- [x] New Inventory Management UI in Profile.
- [x] Fix and overhaul the Battle difficulty system (Tiered system).
- [x] Correct and optimize battle stat calculations (Final stats including modifiers).
- [x] **Refix the marketplace functionality and persistence logic.**
- [x] **Implement statistical breakdown by type in the account section.**

## Planned

- [ ] Online multiplayer (requires real backend).
- [ ] Customizable player avatars (AI generated).
- [ ] Guild vs Guild simulated wars.
- [ ] Real-time combat chat (simulated).
- [ ] Advanced evolution tree visualization.
