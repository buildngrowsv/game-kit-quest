# The Bell Below

Can a sailor look away from Needle Reef, recover the course and find Pell on the quay?

[Read the Genflick study](https://genflick.com/blog/research/the-bell-below-open-world-navigation) · [Try the experiment](world/study/README.md) · [Open the 3D source](world/game-worlds/quest/index.ts) · [Standalone starter](#standalone-starter)

## Play the 3D world

Use Node.js 24.12 or later and a browser with WebGL 2. From the repository root run

~~~sh
cd world
npm ci --ignore-scripts
npm start
~~~

Open the local URL printed in the terminal. Click the game to focus it. At departure F follows the call and E moors. Away from a mooring, look for the follow action on E. Use A and D to steer, drag to look around, C for the chart and J for the journal.

This edition builds [replacement textures](world/materials/quest.mjs) locally. The world is silent. You can inspect cue events in the browser console. The article describes other builds, so art, mechanics and timings can differ.

## Try one edit

Turn off counter hints. Face the glass ray at Needle Reef with seed 42. Compare Slash and Pierce against its opening Flash in separate fresh runs. Record both health totals and the next tell.

After playing once with the defaults, stop the server with Ctrl+C. Save the following in [`world/settings.json`](world/settings.json) and run `npm start` again from `world/`. Open the new URL.

~~~json
{"seed":42,"locale":"en","config":{"guidance":false}}
~~~

Keep the seed fixed. Set `config` back to `{}` to use the [defaults and allowed values](world/game-worlds/quest/world.json). Check the active settings in the browser console with `study.sample().config`.

## Follow the action in code

- [`chart.ts`](world/game-worlds/quest/chart.ts) Follow sail, wind and nearest to separate changes of heading from a camera turn.
- [`voyage.ts`](world/game-worlds/quest/voyage.ts) Trace act and checkpoint across arrival. Check the destination and conversation state before approaching a character.
- [`footpath.ts`](world/game-worlds/quest/footpath.ts) Compare the walking target with the facing test on the quay. Watch the prompt as you turn away and back.

The [player](world/player.mjs) connects the game to the renderer and the study tools. For a static copy, run `npm run build` from `world/`. The [builder](world/build.mjs) prints file hashes and writes `out/<sha256>/`. Serve that folder over HTTP with its assets and notices intact.

## Check the published calculation

From the repository root, with Node alone, run

~~~sh
node world/study/recount.mjs
~~~

The [walkthrough](world/study/README.md) explains the observations, the calculation and how to compare a run of your own.

[MIT license](LICENSE) · [Third-party notices](world/THIRD_PARTY_NOTICES.txt)

## Standalone starter

**The Bell Below** has its own controls and build. Run the starter commands below from the repository root. Its `game.json` and `out/` are separate from the 3D world in `world/`.

Sail to three shores. Give keepsakes back or trade them for gear. Allies change the fate of a sunken town.

### Play locally

Run the following command with Node 24. Open out/index.html in a browser.

~~~sh
node assemble.mjs --verify
~~~

Tap an emblem or action. Use 1–4 or arrows and Enter. J opens the journal, P pauses, M toggles sound, Esc goes back.

This standalone edition draws its own demo art in art.mjs. The artwork differs from the Genflick edition.
It includes the local game and its rules. Hosted room services require a compatible host.

### Edit the game

For a first change, open game.json and set strikePower in config to 28.
Run node assemble.mjs and reopen out/index.html to try the change.
The game logic lives in src/kits/quest/game.js.

### Source

Genflick Game Studio game quest 1.0.0.
The player runs the ordered scripts in an isolated browser frame. The build uses local files only.
The verification command checks the pinned inputs and script syntax before writing the playable.

Shared mechanics used by this game
- Glasshouse Dojo 1.0.0 in src/kits/combat/
- Progression · Lanternwake 1.0.0 in src/kits/progression/

Code license MIT. See LICENSE.
