import type { WorldContext, WorldCue } from "../contract";
import type { AudioBus, Voice } from "./types";

export type TakeCue = WorldCue & Pick<Voice, "radius" | "rate" | "occlusion" | "highpass" |
  "lowpass" | "loop" | "attack" | "release"> & { bus?: AudioBus; track?: boolean };

export function playTake(cue: WorldContext["cue"], key: string, options: TakeCue) {
  cue(key, options);
}
