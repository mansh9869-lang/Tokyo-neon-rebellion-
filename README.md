# VICE LEGACY
A cinematic third-person open-world prototype set in a futuristic Tokyo-inspired city, 2042.

## Open World Expansion 0.2
- Procedural multi-block city district with varied building silhouettes, facade/window texture, rooftop detail and neon signage.
- Road grid, lane markings, sidewalks, street lamps, a tree-filled park and distant mountain ridge.
- Third-person exploration with keyboard and mobile touch controls.
- Ambient NPC pedestrians with lightweight wandering loops.
- Four arcade-style drivable vehicles with acceleration, steering and friction.
- Non-combat city-scan pulse that reveals a signal around the player.
- Story fragment objective and dialogue between Ren Takahashi and Akira Mori.
- Distance fog, ACES tone mapping, texture variation, adaptive pixel ratio, reduced NPC count and lower shadow settings on low-power/mobile devices.

## Run
Serve this folder with a static HTTP server. ES modules require HTTP; opening index.html directly as a file may be blocked. Three.js is loaded from jsDelivr, so an internet connection is required.

## Controls
- WASD / arrow keys: move or drive
- Shift: sprint on foot
- E: interact / enter or exit a vehicle
- Space: trigger city scan pulse
- Mobile: left joystick to move, right look pad to rotate, RUN, ACT and SCAN buttons.

## Story
Ren Takahashi returns to Vice City’s Shinjuku district after a mysterious bank incident. A hidden memory fragment leads him to Akira Mori, who warns that someone else is tracking the signal. The next lead points toward an abandoned metro terminal.

## Technical status
This is an evolving browser prototype, not a finished AAA open world. City geometry, NPCs and vehicles are procedural placeholders; character animation, advanced collision/physics, combat systems, detailed authored Tokyo landmarks, mission branching, audio and device testing remain future milestones. Mobile quality is deliberately scaled down. Performance has not yet been measured on a physical Oppo A3s.
