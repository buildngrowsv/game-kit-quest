import type { Texture } from "three";
import { orchard } from "./orchard";
import { landmark } from "./landmarks";
import { cliffs } from "./stone";
import { village } from "./village";
import { type QuayState, type Shore } from "./atelier";
import { Port } from "./port";
import { landing } from "./landing";

/** The tip of the gangway is the local origin. All world transforms belong to the skipper. */
export function createShore(kind: Shore, asset: (key: string) => Texture) {
  const port = new Port(kind, asset);
  cliffs(port);
  village(port);
  landmark(port);
  orchard(port);
  landing(port);
  port.finish();
  return {
    root: port.root,
    update(time: number, state: QuayState) {
      port.palette.clock.value = time;
      port.costume.rain.value = state.rain ?? 0;
      for (const tick of port.ticks) tick(time, state);
    },
    dispose() {
      port.dispose();
    },
  };
}
