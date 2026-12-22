# Store sur une bande latérale — plan d'implémentation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Nouveau type de touche « Store » (`cover`) sur une bande latérale : molette = position ±10 %, appui = `cover.toggle`.

**Architecture:** Le type s'ajoute comme le Gradateur : règle de placement (`placement.ts`), type et schéma
(`schema.ts`), libellés et déduction du type (`tiles.ts`), réglage limité en débit dans `Actions`, affichage et
molette dans la page custom, puis l'éditeur (messages, comportement, molette liée).

**Tech Stack:** TypeScript, zod, vitest, Vue 3 (éditeur), pnpm.

**Spec:** `docs/superpowers/specs/2026-12-22-store-molette-design.md`

## Global Constraints

- Type `cover`, nom affiché « Store », seulement sur `strip`.
- Pas de molette : `COVER_STEP_PCT = 10` ; droite (delta > 0) = ouvrir.
- Service molette : `cover.set_cover_position` avec `{ position }` (0..100 entier), débit limité et valeur locale prioritaire comme `setBrightness`, sans vibration `ok`.
- Appui molette ou zone : `cover.toggle` via `Actions.toggle`.
- Accepté si `domain === 'cover'` et `positionable` (`supported_features & 4`).
- Textes : « Ouvert » (100), « Fermé » (0 ou état `closed`), « 60 % », « Ouverture… » (`opening`), « Fermeture… » (`closing`).
- Icônes : `mdi:roller-shade` (position > 0), `mdi:roller-shade-closed` (0).

## Review Focus

- Store sans `current_position` (état seul) : position déduite de l'état (`open` → 100, sinon 0), pas de plantage — test dans Task 3.
- Store sans réglage de position : refusé avec un message qui dit pourquoi — test dans Task 1.
- Molette à 100 % vers la droite : reste à 100 — test dans Task 3.
- Store qui bouge : texte « Ouverture… » / « Fermeture… » même si une position est connue — test dans Task 3.
- Ancien message « seulement sur une bande latérale » toujours juste pour Gradateur et Store — test dans Task 4.

---

### Task 1: Type Store, placement et entité

**Files:**
- Modify: `src/shared/placement.ts`, `src/config/schema.ts`, `src/shared/tiles.ts`, `src/ha/client.ts`, `test/fakes/fake-ha.ts`
- Test: `test/shared/placement.test.ts`, `test/config/schema.test.ts`

**Interfaces:**
- Produces: `EntityInfo.positionable?: boolean` ; `isPositionable(attrs: Record<string, unknown>): boolean` ; `SlotKind` inclut `'cover'` ; `CoverTile { kind: 'cover'; entityId: string | null }` dans `Tile` ; `TILE_SLOTS.cover = ['strip']` ; `TILE_KIND_LABELS.cover = { name: 'Store', desc: 'Position d’un store réglée par la molette', icon: 'mdi:roller-shade' }` ; `TILE_NEEDS.cover = 'un store réglable'` ; `inferKind` sur `strip` essaie `dimmer` puis `cover`.

- [ ] **Step 1: Tests** — `isPositionable({ supported_features: 15 })` true, `({ supported_features: 3 })` false, `({})` false ; `canPlace('cover', cover positionable)` ok, `canPlace('cover', cover non positionable)` → `{ ok: false, reason: 'Ce store ne règle pas sa position.' }`, `canPlace('cover', light)` → reason `'Un store accepte seulement une entité cover.'` ; `placeOnTile(store, 'strip', null)` → `{ kind: 'cover', entityId }` ; `placeOnTile(store, 'key', null)` → reason `'… ne peut pas aller sur une touche centrale.'` ; schéma refuse `cover` sur `keys`.
- [ ] **Step 2: Lancer** `pnpm exec vitest run test/shared test/config` → échec.
- [ ] **Step 3: Implémenter** ; `client.ts` et `fake-ha.ts` ajoutent `positionable` seulement pour le domaine `cover` (les autres entités gardent leur forme actuelle).
- [ ] **Step 4: Relancer** → vert ; `pnpm exec tsc -p . --noEmit` → erreurs seulement dans `custom.ts` (switch non exhaustif), traitées en Task 3.
- [ ] **Step 5: Commit** `feat(store): type de touche Store et règle de placement`

### Task 2: `Actions.setCoverPosition`

**Files:** Modify `src/ha/actions.ts` ; Test `test/ha/actions.test.ts`

**Interfaces:**
- Produces: `setCoverPosition(entityId: string, pct: number): void` ; `Overlay.positionPct?: number` ; `Kind` inclut `'position'`.

- [ ] **Step 1: Tests** — `cover_position_throttled` (comme `brightness_throttled` : 1ᵉʳ appel `{ domain: 'cover', service: 'set_cover_position', data: { position: 10 } }`, overlay `positionPct` 40, 2ᵉ appel à 200 ms) ; bornée et arrondie (130 → 100, −5 → 0, 33.6 → 34) ; position 0 envoie quand même `set_cover_position` `{ position: 0 }` ; pas de vibration `ok`.
- [ ] **Step 2–4:** rouge → implémenter → vert.
- [ ] **Step 5: Commit** `feat(store): réglage de position limité en débit`

### Task 3: Page custom — affichage et molette

**Files:** Modify `src/dashboards/custom.ts` ; Test `test/dashboards/custom.test.ts`

**Interfaces:**
- Consumes: `CoverTile`, `Actions.setCoverPosition`, `overlay().positionPct`.
- Produces: `COVER_STEP_PCT = 10` exporté ; `KIND_NAMES.cover = 'Store'`.

- [ ] **Step 1: Tests** (nouveau `describe('page Bouton custom : Store')`, `cover.store` avec `current_position`) :
  - position 60, `open` → `{ state: 'on', valueText: '60 %', level: 0.6, icon: 'mdi:roller-shade' }` ; 100 → « Ouvert » ; `closed`/0 → `{ state: 'off', valueText: 'Fermé', level: 0, icon: 'mdi:roller-shade-closed' }` ; `opening` → « Ouverture… » ; `closing` → « Fermeture… » ; sans `current_position`, `open` → « Ouvert », level 1.
  - molette +1 depuis 60 → `{ position: 70 }` ; −2 → 40 ; depuis 100, +1 → 100 ; deux crans rapides utilisent l'overlay (70 puis 80).
  - appui molette et tap sur la zone → `['cover', 'toggle', 'cover.store']`.
- [ ] **Step 2–4:** rouge → implémenter (`view` case `cover`, `run` toggle, `knobPress`, `knobTurn`) → vert ; `pnpm exec tsc -p . --noEmit` propre.
- [ ] **Step 5: Commit** `feat(store): affichage et molette sur la page custom`

### Task 4: Éditeur

**Files:** Modify `editor/src/store.ts:177,364`, `editor/src/components/SlotEditor.vue:43`, `editor/src/components/LiveDevice.vue:261`, `editor/test/helpers.ts` ; Test `editor/test/dnd.test.ts`

- [ ] **Step 1: Tests** — déposer un `cover.*` positionnable sur `.dimmer-slot[data-knob=knobTL]` enregistre `{ kind: 'cover', entityId }` ; sur une touche centrale → `state.error === 'Store … ne peut pas aller sur une touche centrale.'` ; déposer le type Store sur une touche → message « Store : seulement sur les bandes latérales (molettes) ».
- [ ] **Step 2–4:** rouge → les messages lisent `TILE_SLOTS[kind]` (pas `kind === 'dimmer'`) ; SlotEditor `cover` : `Molette (${knob}) : position ±10 %`, `Appui sur la molette ou la zone : arrête, ouvre ou ferme` ; `knobLinked` vrai aussi pour `cover` → vert.
- [ ] **Step 5:** `pnpm test` et `pnpm run build` complets verts ; commit `feat(store): éditeur`.
