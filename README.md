# VICE LEGACY
A cinematic third-person open-world browser prototype set in a futuristic Tokyo-inspired city, 2042.

## Open World Systems Update 0.4
- Added distance-based district visibility culling: distant building groups are hidden outside the active radius while nearby streets remain visible.
- Added building collision volumes for the player and arcade vehicles, including axis-separated player movement so the character can slide along walls.
- Replaced repeated individual facade-window meshes with per-building instanced meshes to reduce draw calls.
- Added NPC visibility and simulation distance limits. Pedestrians outside the active radius stop updating; distant NPCs are hidden.
- Added adaptive render resolution that lowers pixel ratio when sustained frame rate drops and gradually restores it when performance recovers.
- Mobile/low-power devices use a low-power GPU preference, disabled antialiasing and shadows, and a reduced initial render scale.
- Retained Shinjuku landmarks, named NPC dialogue, procedural character animation, vehicles, story objective and mobile controls.

## Existing prototype systems
- Third-person exploration with keyboard and mobile touch controls.
- Four arcade-style drivable vehicles with acceleration and steering.
- Non-combat city-scan pulse.
- Story fragment objective and dialogue between Ren Takahashi and Akira Mori.
- Distance fog, ACES tone mapping and procedural environment textures.

## Run
Serve this folder with a static HTTP server. ES modules require HTTP; opening index.html directly as a file may be blocked. Three.js is loaded from jsDelivr, so an internet connection is required.

## Controls
- WASD / arrow keys: move or drive
- Shift: sprint on foot
- E: interact / talk / enter or exit a vehicle
- Space: trigger city scan pulse
- Mobile: left joystick to move, right look pad to rotate, RUN, ACT and SCAN buttons.

## Story
Ren Takahashi returns to Vice City’s Shinjuku district after a mysterious bank incident. A hidden memory fragment leads him to Akira Mori, who warns that someone else is tracking the signal. The next lead points toward an abandoned metro terminal.

## Automated validation
- Latest render-scale cap expression corrected in the Update 0.4 adaptive quality controller.

## Automated validation
- GitHub Actions runs a Node.js ES-module syntax check on pushes and pull requests targeting `main`.

## Update 0.5 engineering notes
- Fixed a resize inconsistency so viewport changes preserve the active adaptive render scale instead of unexpectedly increasing mobile GPU load.

## Technical status
This remains an evolving browser prototype, not a finished AAA open world. District visibility culling is not yet asynchronous asset streaming: the procedural city is still generated at startup, then distant groups are hidden to reduce rendering work. Collision is approximate and axis-aligned for buildings; vehicle collision uses a simplified circular footprint. Character animation is procedural. Browser runtime testing and physical-device profiling have not yet been completed. Performance has not been measured on a physical Oppo A3s.
