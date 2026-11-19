# MISREMEMBER

A first-person exploration game. Something has rebuilt your childhood home from what you remember of it, and
memory is lossy. Nothing ever changes while you watch it.

The game is five evenings, about forty minutes:

1. **Almost** — dinner, a kitchen that drifts behind your back, a door that was not there, a wall you can only walk
   through with your eyes closed, and a watch that is still right.
2. **Count** — more doors than yesterday (all of them lead to your room), a table the Host keeps recounting, a
   pantry you can only enter walking backwards, and three napkin rings.
3. **Outside** — the front door opens onto a garden that is a room, with the sky painted on the walls and a light
   switch for the sun. Something in the window paintings walks closer whenever you look away. Behind the scenery
   are the window views on easels, and a conker.
4. **Guests** — the family photograph is standing in the living room with its backs to you. They only turn when
   you blink, and then they all face where you stood. The girl is holding a photograph of just you.
5. **The room you never remembered** — the Host has gathered the true things you set down on earlier evenings.
   Each one put beside the last door pins it further. Behind it is the workshop, the Host's failed attempts at
   you, and the Host. Three endings: stay, leave, or show it.

## Play

Open `index.html` in Chrome. It is one self-contained offline file.

- **W A S D** walk, **mouse** look, **E** use
- hold **Space** to close your eyes
- nod or shake the mouse to answer a note (or **Y** / **N**)

## Build

```
npm install
npm run house      # Blender: build rooms and props, bake lightmaps (add `-- --no-bake` to skip the bake)
npm run images     # convert generated images and lightmaps to WebP
npm run build      # bundle everything into index.html
npm test           # unit tests for the pure game logic
npm run serve      # http://127.0.0.1:5183/
```

`?nolock` runs without pointer lock (drag to look) and `?autostart` skips the title card; both exist for automated
browser checks. `window.__game` exposes the world, player and story for the same purpose.

## Layout

- `data/house.json` — rooms, doors, windows, furniture and materials. Read by both Blender and the game.
- `tools/blender/build_house.py` — builds every room and loose prop, bakes one Cycles lightmap per room, exports
  `assets/house.glb`, `assets/props.glb`, `assets/lm/*.png` and `assets/house_meta.json`.
- `assets/img/raw/` — images generated with Codex (wallpapers, floors, the family photographs, the views in the
  windows). `tools/images.mjs` converts them.
- `src/core/` — pure logic with tests: door-to-door room attachment, collision, the drift engine, the nod/shake
  reader, view tests, and the evening's story as a reducer.
- `src/game/` — three.js: rooms and stencil portals, loose props and notes, synthesised audio.

## People

Nobody in the house is a 3D model. The family are photographic cut-outs (a photographed front and a photographed
back, nothing in between); the Host is a figure cut from an oil painting; its attempts at you are a photograph, a
pencil drawing, a clay maquette. All are generated images, keyed and cropped by `tools/images.mjs`.

## How the house works

Rooms are separate chunks, each in its own coordinates with its own baked light. The room you are in sits at the
origin and its neighbours are attached door to door, drawn only through their doorway with a stencil mask. That is
what lets a doorway lead somewhere else the next time you open it.

Every doorway has three baked parts: a frame, a leaf and a **veil** (a patch of plain wall). Showing the veil
removes the door. Some veils only stand while your eyes are open; some only while you are looking at them, and if
one of those has to close in plain sight the game blinks for you first. A doorway can also be relinked to a
different room when it is opened. The garden's painted scenery is a veil that only stands while its light is on.

Things that can change are **drift slots**. A change is queued and lands only after the slot has been off screen
for a while; each new state must then be seen before the next one lands. An **anchor** (the watch, the napkin
rings) holds a set of slots: they return to the truth instead.
