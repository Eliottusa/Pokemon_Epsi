
# API de génération via PokeAPI

L'application utilise désormais l'API publique **PokeAPI** pour récupérer des données réelles de Pokémon.

---

## Source des données

* **Base URL** : `https://pokeapi.co/api/v2`
* **Endpoint utilisé** : `/pokemon/{id}`
* **Plage d'IDs** : 1 à 1025 (Générations 1 à 9)

---

## Logique de Transformation

Comme PokeAPI ne fournit pas directement toutes les propriétés nécessaires à notre "Lab", le service `PokemonApiService` effectue les transformations suivantes :

1.  **Rareté** : Attribuée aléatoirement selon une courbe de probabilité (S+ est le plus rare à 0.5%).
2.  **Image** : L'URL de l'artwork officiel est récupérée, puis convertie en **Base64** côté client pour permettre le stockage persistant dans IndexedDB.
3.  **Identifiant** : Un identifiant unique combinant l'ID PokeAPI et un timestamp est généré pour éviter les doublons dans la collection locale.

---

## Avantages

* Accès à la base de données officielle des Pokémon.
* Pas de clé d'API requise.
* Images de haute qualité via "Official Artwork".
