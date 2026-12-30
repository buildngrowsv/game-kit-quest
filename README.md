# The Bell Below

Sail to three shores. Give keepsakes back or trade them for gear. Allies change the fate of a sunken town.

## Play locally

Run the following command with Node 24. Open out/index.html in a browser.

~~~sh
node assemble.mjs --verify
~~~

Tap an emblem or action. Use 1–4 or arrows and Enter. J opens the journal, P pauses, M toggles sound, Esc goes back.

This standalone edition draws its own demo art in art.mjs. The artwork differs from the Genflick edition.
It includes the local game and its rules. Hosted room services require a compatible host.

## Edit the game

For a first change, open game.json and set strikePower in config to 28.
Run node assemble.mjs and reopen out/index.html to try the change.
The game logic lives in src/kits/quest/game.js.

## Source

Genflick Game Studio game quest 1.0.0.
The player runs the ordered scripts in an isolated browser frame. The build uses local files only.
The verification command checks the pinned inputs and script syntax before writing the playable.

Shared mechanics used by this game
- Glasshouse Dojo 1.0.0 in src/kits/combat/
- Progression · Lanternwake 1.0.0 in src/kits/progression/

Code license MIT. See LICENSE.
