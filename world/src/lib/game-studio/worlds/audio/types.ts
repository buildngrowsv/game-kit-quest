import type { WorldCue } from "../contract";

export type AudioBus = "music" | "effects" | "ambience" | "radio";

export interface Voice {
  bus: AudioBus;
  gain: number;
  position?: WorldCue["position"];
  loop?: boolean;
  rate?: number;
  /** Seconds of source, before pitch. A looping slice uses these as loop markers. */
  offset?: number;
  /** First entrance inside a loop, without shortening later repeats. */
  entry?: number;
  duration?: number;
  attack?: number;
  release?: number;
  lowpass?: number;
  highpass?: number;
  /** 0 for a clear path, 1 for a solid barrier along the path. */
  occlusion?: number;
  radius?: number;
  delay?: number;
}
