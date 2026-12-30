import { createHash } from "node:crypto";
import { readFile, rename, writeFile, mkdir } from "node:fs/promises";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { Script } from "node:vm";
import { art } from "./art.mjs";
import { documentParts } from "./player.mjs";

process.chdir(dirname(fileURLToPath(import.meta.url)));
const hash = data => createHash("sha256").update(data).digest("hex");
const json = async path => JSON.parse(await readFile(path, "utf8"));
const args = process.argv.slice(2);
if (args.length > 1 || (args.length && args[0] !== "--verify")) throw new Error("Usage: node assemble.mjs [--verify]");
const verify = args[0] === "--verify";
if (verify) {
  const files = await json("checksums.json");
  for (const [path, expected] of Object.entries(files)) {
    if (hash(await readFile(path)) !== expected) throw new Error("Source digest mismatch for " + path);
  }
}
const game = await json("game.json");
const { kitId, locale, seed, config } = game;
const sources = {};
for (const path of game.scripts) {
  const script = await readFile(path, "utf8");
  // Compile only. The browser runs these scripts inside the player's sandbox.
  new Script(script, { filename: path });
  sources[path] = script;
}
const assets = Object.fromEntries(game.slots.map((key, index) => [key, art(key, index)]));
const { before, after } = documentParts(locale, game.title);
const payload = JSON.stringify({ kitId, locale, seed, config, sources, assets }).replaceAll("<", "\\u003c");
const html = before + payload + after;
if (Buffer.byteLength(html) > 5 * 1024 ** 2) throw new Error("Game exceeds the inline HTML limit");
if (verify) {
  if (Object.keys(sources).length !== game.scripts.length || !html.includes("genflick-kit-bootstrap")) {
    throw new Error("Unexpected standalone player");
  }
  const bootstrap = after.split('<script id="genflick-kit-bootstrap">')[1].split("</script>")[0];
  new Script(bootstrap, { filename: "bootstrap.js" });
}
await mkdir("out", { recursive: true });
const temporary = "out/.game-" + process.pid;
await writeFile(temporary, html, { flag: "wx" });
await rename(temporary, "out/index.html");
console.log("out/index.html SHA-256 " + hash(html));
