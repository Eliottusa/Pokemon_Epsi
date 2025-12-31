
# Spécification d’authentification

L'application utilise actuellement **PokeAPI**, qui est une API publique ouverte.

---

## État de l'authentification

* **Type** : Aucune (Public)
* **Status** : Désactivé

L'en-tête `Authorization` n'est plus requis pour les appels vers `pokeapi.co`. Si l'application repasse sur un backend propriétaire à l'avenir, le jeton `EPSI` pourra être réactivé dans `services/pokemonApiService.ts`.

---

## Sécurité Client-Side

Bien que l'API soit publique, l'application gère localement (via IndexedDB) la logique de jetons (tokens) pour simuler une économie de jeu sans nécessiter de backend de validation.
