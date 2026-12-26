# VICE LEGACY
A cinematic third-person open-world browser prototype set in a futuristic Tokyo-inspired city, 2042.

## Shinjuku District Update 0.3
- Added a Shinjuku-inspired station entrance, neon side-street storefronts, illuminated signage and an elevated transit silhouette.
- Added named local NPC profiles with role labels, proximity-based interaction prompts and reusable dialogue data.
- Added procedural idle/walk limb animation for the player and pedestrian NPCs.
- Retained the existing procedural city grid, park, distant mountain ridge, vehicles, story objective and mobile controls.
- Preserved adaptive rendering: reduced pixel ratio, disabled shadows and a smaller pedestrian population on mobile/low-power devices.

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

## Technical status
This remains an evolving browser prototype, not a finished AAA open world. The district landmarks, NPCs, character rigs and vehicles are procedural approximations. The character animation is procedural rather than captured or skeletal animation from a production character rig. Advanced collision, mission branching, audio, detailed authored assets, browser runtime testing and physical-device testing remain future work. Mobile quality is deliberately scaled down. Performance has not been measured on a physical Oppo A3s.
