# Store sur une bande latérale — conception (courte)

## Intention

Poser un store Home Assistant (`cover.*`, ex. `cover.store_bureau_eric_rideau`) sur une bande latérale d'une page
Bouton custom et en régler la position à la molette, comme le Gradateur règle la luminosité d'une lumière.
Aujourd'hui aucun type de touche n'accepte le domaine `cover` : l'éditeur refuse avec « … ne peut pas aller sur une
bande latérale. »

## Objectifs

- Nouveau type de touche **Store** (`cover`), seulement sur une bande latérale.
- Molette : position ±10 % par cran (droite = ouvrir), envoyée par `cover.set_cover_position`, avec le même débit
  limité et la même valeur locale prioritaire que la gradation.
- Appui sur la molette ou sur la zone : `cover.toggle` (arrête le store s'il bouge, sinon ouvre ou ferme selon le
  dernier sens — comportement de Home Assistant).
- Affichage : libellé, icône `mdi:roller-shade` / `mdi:roller-shade-closed`, texte « Ouvert », « Fermé »,
  « 60 % », « Ouverture… » ou « Fermeture… », barre de niveau = position.
- Déposer un store sur une bande latérale crée directement une touche Store.

## Non-objectifs

- Store sur une touche centrale (ouvrir/fermer d'un appui) : pas demandé, à faire plus tard si utile.
- Inclinaison des lamelles (`tilt`).
- Stores sans réglage de position : refusés avec un message clair.

## Approches

- **Nouveau type Store (retenu)** : nom juste dans l'éditeur (« Store », « position ±10 % »), règles propres.
- Élargir le Gradateur aux stores : moins de code, mais « Gradateur » et « intensité » trompeurs pour un store, et
  la logique de la touche devient une suite de cas lumière / store.
- Passer par une entité `light` modèle côté Home Assistant : aucun code ici, mais détour fragile à maintenir.

## Décisions

- Appui = `cover.toggle` (choix de l'utilisateur).
- Pas de 10 % (mon choix : un store est lent, 5 % ferait beaucoup de crans pour peu d'effet).
- Une entité accepte la touche Store si `domain === 'cover'` et `supported_features & 4` (SET_POSITION) : nouveau
  champ `positionable` dans `EntityInfo`, calculé comme `dimmable`.
- Position lue dans `current_position` (0 = fermé, 100 = ouvert).
- Les messages de l'éditeur « seulement sur une bande latérale » ne testent plus `kind === 'dimmer'` mais
  `TILE_SLOTS`, pour valoir aussi pour Store.

## Laissé au constructeur

Noms internes (`CoverTile`, `setCoverPosition`, clé d'overlay), tests, détails d'affichage dans l'éditeur
(SlotEditor, LiveDevice).
