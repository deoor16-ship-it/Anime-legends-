# ANIME LEGENDS — VISUAL STYLE & DEVELOPMENT HANDOFF

**Project:** ANIME LEGENDS  |  **Current reference build:** Eldoria v0.4 (vertical slice)

## Project identity
Anime action RPG with roguelike elements, exploration, real-time combat, progression and an anime-inspired pixel-art presentation. It should feel like a polished indie game, not a placeholder prototype.

## Locked protagonist direction — DEOOR
- White hair, visually distinctive silhouette.
- Outfit palette: black, red and silver; accent details and layered fantasy clothing/armor.
- Dual swords are his starting weapons; both blades must be visible/readable in combat poses.
- Keep design consistent across idle, walk, run, attack, hit, dodge, skill, death and directional views.
- Do not redesign the character arbitrarily or replace him with primitive shapes.

## Art direction
- Detailed, hand-crafted anime pixel art; deliberate pixel clusters, clean outlines/silhouette, controlled highlights and shadows.
- Fantasy world with readable depth, environmental storytelling and rich but restrained palette.
- Pixel-art character sprites should be properly sized, crisp, and consistent in perspective/scale with the map.
- Avoid generic cubes, circles, stick figures, flat vector placeholders, blurry paint, random pixel noise or cheap procedural filler.
- UI should feel like an action RPG: dark translucent panels, restrained gold accents, red accents for combat, legible typography, intentional spacing.
- Palette reference from v0.4: dark navy/charcoal backgrounds, muted forest greens, warm gold, crimson/red, silver/white character accents.

## Gameplay / design pillars
1. Real-time action, not turn-based.
2. Dual-sword combat with responsive attack feedback, hit pause, impact effects, readable enemy reactions and dodge.
3. Roguelike influence: repeatable encounters, varied rewards, choices and builds; do not force full run-reset mechanics unless designed later.
4. Exploration, NPCs, quests and level progression.
5. Touch-friendly mobile controls and responsive layout; desktop keyboard support as useful.
6. Preserve existing decisions and files; make incremental improvements and explain exactly what is changed.

## Current prototype context (v0.4 — reference, not a claim of fully tested gameplay)
- Eldoria forest vertical-slice prototype in a standalone HTML file.
- Deoor, Lyra, goblin encounters, quest flow, XP/leveling, attribute choices, mobile controls and local save were included in the previous build.
- Existing reference assets include Deoor atlas audit image, goblin sprite sheet, goblin atlas audit image and composition preview.
- Automatic browser gameplay validation was not completed in the prior handoff. Treat it as an unverified prototype.

## Immediate next milestones
### Milestone 1 — character asset bible and animation set
Create/standardize Deoor sprite sheets: 4-direction idle (4 frames per direction if possible), movement cycle (6–8 frames per direction), dual-sword attack combo (6–10 frames per attack), dodge (4–6 frames), skill/ultimate, hit/recoil, death, and weapon/effect overlays. Preserve proportions, palette, silhouette and cell dimensions. Include transparent PNGs and a metadata sheet specifying cell dimensions, frame order, FPS and animation loop behavior.

### Milestone 2 — art quality
Replace prototype terrain/foliage with cohesive tile atlas: grass variations, path, water animation, cliffs/edges, trees with shadow and collision footprint, rocks, ruins, props and decals. Maintain perspective and tile continuity.

### Milestone 3 — combat feel
Integrate directional attack animation, dual blade trails, impact flash, enemy stagger, damage numbers, hit sound placeholder hooks, dodge invulnerability window, cooldown UI and distinct enemy telegraphs.

### Milestone 4 — playable demo polish
One small polished zone, NPC quest, 2–3 enemy types, one mini-boss, reward, level-up choice, clear UI, mobile and desktop control tests, save/load tests and performance check.

## Rules for AI-assisted implementation
- Inspect the current files and previous implementation before changing architecture or design.
- Do not claim an implementation or browser test unless it actually ran and was verified.
- Avoid replacing existing art with geometric placeholders. If an asset is missing, use a clearly labeled temporary asset only and do not represent it as final.
- Keep working code and assets together, use relative paths, and deliver a runnable build.
- Make one concrete development advance per iteration; report the artifact, changes, limitations and next step.
- Do not silently change the protagonist or established palette/design.

## Assets in this handoff
- `assets/Deoor_Atlas_Reference.jpg` — visual reference of protagonist atlas.
- `assets/Goblin_Atlas_Reference.jpg` — visual reference of enemy atlas.
- `assets/Goblin_Spritesheet_Source.png` — goblin sheet source.
- `assets/Eldoria_Composition_Reference.jpg` — composition reference (not gameplay screenshot).
- `Prototype_v04.html` and `Previous_Build_v04.zip` — previous prototype files, included as references.

## Prompt for Google AI Studio (paste or attach this handoff)
You are assisting with the development of ANIME LEGENDS. First read this handoff and inspect every attached asset and the previous build. Treat the protagonist, palette, art direction and project decisions as established constraints. Do not start by inventing a new design or producing generic circles, squares, cubes, flat placeholder art or crude map graphics. The next concrete task is to build a polished, consistent Deoor visual identity and production-ready pixel-art animation sheets, then integrate them into the existing prototype without breaking it. Maintain the exact white-haired protagonist, black/red/silver outfit and dual swords. Use crisp commercial-quality anime pixel art, transparent sprite cells, consistent scale, directional animation and clearly documented frame order. After that, improve the forest tileset and the playable encounter with an enemy. Work incrementally: inspect, plan briefly, implement, provide the actual runnable file and assets, and clearly state what was verified versus not verified. Preserve the existing code and decisions unless a change is explicitly justified.
