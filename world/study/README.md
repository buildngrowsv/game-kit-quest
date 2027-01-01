# The Bell Below · Development study

Can a sailor look away from Needle Reef, recover the course and find Pell on the quay?

[Read the Genflick study](https://genflick.com/blog/research/the-bell-below-open-world-navigation) · [Run the 3D world](../../README.md#play-the-3d-world) · [Source tour](../../README.md#follow-the-action-in-code)

## Recount the published sample

**The Bell Below · desktop arrival and first duel**

Select consecutive browser callbacks wholly inside each pair of actions. Bin each gap to a tenth of a millisecond. In each ordered pair the first number is tenths of a millisecond and the second is the count. Use cumulative counts to recover the middle value or the mean of the two middle values.

From the repository root run

~~~sh
node world/study/recount.mjs
~~~

The [recount](recount.mjs) applies [the calculation](measure.mjs) to `observations` in [sample.json](sample.json). It checks every result against `expected` before printing `reference`. This works offline with Node alone. It verifies the arithmetic on the recorded values without launching the game.

**Reading the result** · The 565 callback gaps between setting the course and mooring had a median of 16.7 ms. The longest gap was 1016.6 ms.

The measured session included screenshot capture. A long callback gap can include capture work. These distributions preserve the median and maximum but lose the time order, so they cannot attribute a stall to any game subsystem.

## Run your own comparison

Use the [local player](../player.mjs). It uses replacement artwork and silent cues. Gameplay rules and pacing can also vary by revision. Treat this run as a new observation.

Append `?fresh=1&seed=42&locale=en&quality=balanced` to the local URL. Reload it for each fresh attempt. This skips reading and writing progress. For a save check, omit `fresh=1` and reload the same browser history entry after a checkpoint. Keep the viewport and [settings](../settings.json) fixed unless a step calls for a change.

At departure F follows the call and E moors. Away from a mooring, look for the follow action on E. Use A and D to steer, drag to look around, C for the chart and J for the journal.

### Set up the scene

1. Begin a fresh voyage with guidance on, starting equipment and seed 42 where available. Identify the destination on the compass and read the nearby mooring action separately.
2. Try E at the start to identify the home harbour. Use a fresh voyage for the measured crossing so that this detour does not change the starting time.

### Establish a baseline

1. Press F to follow the call to Needle Reef. With the boat under way, drag the camera broadside, hold briefly and turn back. Keep your hands off the steering keys. On desktop try dragging about 242 pixels for the side view and 484 pixels for a half turn.
2. Track the distance to the destination while looking away. Find the lookout in silhouette, then the harbour lights. Press E only when the mooring action names Needle Reef.

### Change the action

1. Make the same departure. Tap A or D instead of dragging the view. Follow the bend in the wake. See if the sail stays up and whether the distance still falls. Choose Follow the call again using the shortcut shown on screen. Its key changes when another action such as mooring is available.
2. Once moored, choose the walk along the quay. Turn away from Pell until the name disappears, then face him again. Use E when the action returns. Compare this approach with speaking directly through the pier menu on a fresh arrival.

### What to watch

- A change in viewing direction can look like a turn without bending the wake. Compare the previous course visible in the water with the direction of travel now.
- Check where the landmark is lost behind the shore and where the mooring action first appears. Watch which part of Pell remains visible during the greeting when you rotate the view.

### What to measure

- Log distance before and after each change of view or steering input, the name shown on the mooring action, and the first appearance of the conversation prompt. Mark the exact input that restored the course.

### Limits of the comparison

- Wind varies along the route and the shore shelters the boat. Arrival times alone cannot distinguish a camera move from a steering change. A direct conversation through a menu skips the walk and cannot test facing on the quay.

### Inspect the game

Once the game is running, type `study.snapshot()` in the browser console. Compare `journey.heading` with `study.stats().camera.direction` during a drag. Check `journey.assist` after steering and `journey.port` after mooring. To measure callback gaps, timestamp every animation callback across the action.

~~~js
console.log(study.sample())
console.log(study.stats())
console.table(study.stats().audio.recent)
console.table(await study.record(5))
~~~

- `study.sample()` combines settings, current game state, renderer statistics and recent game events. Read `study.stats()` alone for the camera, frame count, quality and dropped ticks.
- The [silent cue monitor](../src/lib/game-studio/worlds/audio/index.ts) retains the last 32 cue calls. Match each `key` and `timeMs` to the action. You can map a key in `cue()` to your own licensed sound, respecting pause and stop requests.
- Start `study.record(5)` and return focus to the game. It samples distinct active frames for five seconds at a target of ten samples per second. Gaps can hide events. For exact tick measurements, log the relevant update in the linked game source and restart the server.
- Use `study.pause(true)` to hold the picture and `study.pause(false)` to release it. Pausing resets input, so keep pauses out of timed runs.

### Compare with your own data

Copy [sample.json](sample.json) to `my-data.json` in the repository root. Replace only `observations`, preserving its structure, units and order. The console probes supply context. Transcribe the required fields and measure any missing ones before running

~~~sh
node world/study/recount.mjs my-data.json
~~~

Read `comparison` beside `reference`. Keep a separate note of the build hash printed at startup, settings, browser, viewport and input times. The revision in the report identifies the published sample.
