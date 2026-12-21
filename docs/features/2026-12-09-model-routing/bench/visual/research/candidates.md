# Visual benchmark candidates (from the user's own history)

Paths: Z = /home/shy/Projects/zanshin ; OJ = /home/shy/Projects/our-journey ; ZS1 = /home/shy/Projects/zanshin-first-attempt ;
T-ZUI = ~/.claude/projects/-home-shy-Projects-zanshin--claude-worktrees-zanshin-ui-consolidation-7a0146/
Most of the user's own words below were voice-dictated, so they are loose. The repo DECISION.md files keep them verbatim, with the reaction beside each round.
Note: our-journey/docs/design/reference-mocks/*.html are single-file, no-network mocks the user approved by eye. They are usable as a gold or reference set (not shown to models).

---
## 1. soft-light-entity
- kind: atmospheric entity / glow; slow motion; states
- source: Z/docs/features/2026-12-08-w1-zanshin-light/DECISION.md (lines 41-70; 4 rounds, 2026-12-08..09) ; request in T-ZUI/6f7e8ad5-0714-473d-9c0c-e7eab96de4f8.jsonl (2026-11-27)
- request: "I want Zanshin itself to have a representation in the world. ... We should decide what kind of entity it needs to be. Is it a light, a glowing light? Is it the logo of the app? Is it a person?" then "Let's have the logo inside of the light."
- reactions (verbatim):
  - round 1 rejected: "Corona and compass are the closest direction, but um, it doesn't look good either. I was thinking about a glowing portal like light. And Zanshin's logo feels like it's inside of that light. It's not snapped on top. It's like Zanshin's logo is emitting the light. It should feel highly realistic, as if it's an entity with an aura or emitting some kind of energy."
  - round 2 (three lights): "...In the first one, Eclipse, I like the threads. I like the light spread. I also like the swirl. Though it feels a bit chaotic. There's too much action... On the third one, the light is great, but the threads they feel like hair follicles coming out of the top part. That's not how light works. It spreads all over, right? ... the reach Zanshin version has a weird line on it. That diagonal line doesn't feel like it's signaling that something is disabled. It's just a stretched line interrupting the view. It's ugly. Make something that feels like it's offline."
  - round 3: "I understood something else. Those threads make it feel like there's noise in the light. There's too much movement. Light should be soft, not agitated."
  - round 4 accepted: "Designs are good".
- prompt (draft): Make one self-contained HTML page: a daylit miniature town on warm paper (simple CSS/SVG blocks, trees, a lawn). At its centre floats "Zanshin", a soft light with a dark heart: a dark rounded square tile holding a pale origami-bird mark (inline SVG, your own simple bird). The light must feel like the bird EMITS it, an entity with an aura that spreads evenly all around into the air and the ground, as real light does. No threads, streamers, rings or sparks; very little movement. Add four state buttons that change the same light: calm; at work (warmer, brighter, a slow gentle turning of light inside the glow); needs you (clearly noticeable but not alarming); can't reach (feels offline: cold, signal breaking up, bird dark; no diagonal line through it). Must read at 40 px and at 400 px. Light/dark toggle.
- feasibility: pure CSS + SVG or canvas; no libraries needed. Only invented content: the bird mark.
- difficulty: 3. Restraint and believable light falloff are the whole test. Models default to particles, rings and sparks, which the user rejected.

## 2. banner-plane-clouds
- kind: illustration + animation, realism; atmospheric overlay on a scene
- source: Z/docs/features/2026-12-09-w1-world-seeing/DECISION.md (lines 316-325, 385-389, 452-483) ; T-ZUI/ffae5e17-7d3b-45c0-a07c-bc2c402fe248.jsonl (2026-12-09, records ~18614, 19944, 20282)
- request (the need): "When junction can't be reached, instead of those gray things that cover it that are unclear, it just looks like stains. Cover the buildings with clouds, semi-transparent."
- reactions (verbatim):
  - "I don't like the clouds for when Zenshin is unavailable. They should be more realistic, and they should probably be moving slowly."
  - then "Clouds look good. Maybe we need some kind of flying text saying that Zanchin isn't available and what's happening. But something that is realistic, something that would fit within the clouds."
  - on the plane towing a banner: "That airplane should be alive. Both airplane and the strip. It's pulling. It should also be interactable. What does it mean for it to be interactable?" and later "Yes, that's it" (hover = a glance line, press = the plane dips its wings and a small panel opens).
- prompt (draft): One HTML page. Top-down-ish miniature daylit city: 6 simple buildings on warm green and grey streets (CSS/SVG/canvas). A button toggles "Service unreachable". When on, REAL low cloud drifts slowly over the city: irregular, layered, wispy at the edges, sunlit on top and shaded underneath, casting soft moving shadows; the buildings stay readable through it, nothing greyed or stained. A small blue trainer plane flies slowly under the cloud towing a banner reading "Can't reach the server since 10:42 · trying again". It must feel alive: spinning propeller, gentle rise and fall, small banks on turns, taut tow line, rippling banner, a moving shadow. Hover shows "tried 6 times · next try in 20 s"; click makes it dip its wings and opens a small panel with a "Try now" button. Toggling off thins the cloud and the plane flies away.
- feasibility: canvas 2D or SVG + CSS; no libraries (optional three.js from cdnjs). Self-contained.
- difficulty: 3. Cloud realism and aliveness of the plane/banner are hard; the usual result is white puffs and a rigid plane.

## 3. frost-glass-dial
- kind: micro-interaction (radial context menu) over a scene; glass material
- source: Z/docs/features/2026-12-09-w1-world-moving/DECISION.md (lines 76-160)
- request: "I want context menu for right-clicking and on phone, some kind of gesture, maybe a long tap. ... in the world view, I want it to be like a 360 menu, meaning there's a very nice circular menu with icons, and those icons are divided equally on the outline of the circle around the cursor. They're easy to click, they're easy to understand, very intuitive." (T-ZUI/6f7e8ad5..., 2026-11-27)
- reactions (verbatim): "Do the dial but with semi transparent and soft edges background" ; "The dial should probably not be black. I imagine soft glassy look" ; "Maybe the dial shouldn't have labels by default. Let's keep it clean, but ensure that the icons are really representative of what's going to happen when you click it. And they have a tooltip or a help panel when you hover." ; "Keep them dark" (the other panels stay dark glass; only the dial is light frost) ; overall "Except for that, everything was great."
- prompt (draft): One HTML page: a colourful illustrated map-like scene (a small town, soft daylight). Right-click (or long-press) a building opens a radial menu around the pointer with 6 icon-only acts (inline SVG icons that clearly show what they do, e.g. talk, hire, pause, rename, move, open), equally spaced. Style: soft frosted glass with semi-transparent, soft-edged background, NOT black, the town visible and softly blurred through it. No labels at rest; pointing at an icon names and explains it in the ring's centre. A disabled act stays in place, quieter, with its reason. Smooth open/close, keyboard-less, works with touch (lift to choose).
- feasibility: CSS backdrop-filter + SVG, no libs. Invented scene.
- difficulty: 2. Mostly craft in the glass material, icon clarity and motion polish; easy to be generic.

## 4. lean-in-building-open
- kind: 3D camera / transition (three.js)
- source: Z/docs/features/2026-12-09-w1-world-moving/VISION.md ("A model you lean into") and DECISION.md ; earlier camera work Z/docs/features/2026-11-16-world-camera/DECISION.md
- request: "...if I click a worker or Zanshin and I want to chat with them, when I enter chat mode with a single person, I want the camera to move and face them as if I were in the room talking to them." (T-ZUI/6f7e8ad5..., 2026-11-27)
- reactions: the design was accepted ("Except for that, everything was great."), with changes to the stairs and door: "Put the outside button, the button to go outside, on an outer corner of the building, ground level. That small menu numbered as 4 in the stairs in the door mock is not so beautiful. It's too narrow and tall. Make it something else. Design it differently." Also on building identity: "...embossed name of the company constructed on top of the building on one of its walls. Just like real office buildings, they have the logos uh, 3D logos on the buildings." and "...those 3D company names are still visible and always stuck on the building even when I'm zoomed out. That's kind of the whole point."
- prompt (draft): Single HTML page with three.js (cdnjs). A living scale model of a small city on a table, seen from above, daylit, 5 low-poly buildings, each with its company name as raised metal letters on a wall/roof edge, readable from far away. The user leans in with the mouse wheel: as the camera nears a building its walls thin, the floor where work happens glows through, then the roof lifts away and the camera settles over the open floor with 4 little figures at desks. Clicking a figure lowers the camera to eye level facing them. A back control (a door on the ground at the building's outer corner) and a small stairs button for floors. Camera moves like a gaze: ease in/out, never bounces.
- feasibility: three.js from cdnjs; primitives only (TextGeometry needs a font file: use extruded shapes or CSS 3D letters, or note the limit). No images.
- difficulty: 3. Camera choreography plus the wall-thinning/roof-lift moment; the lettering is a bonus test.

## 5. floor-beams-reporting
- kind: data visualisation with character (org hierarchy as light), interaction
- source: Z/docs/features/2026-12-09-w1-world-seeing/DECISION.md (lines 222-285) ; T-ZUI/6f7e8ad5-0714-473d-9c0c-e7eab96de4f8.jsonl rec 648 (2026-11-27)
- request: "I previously asked for a glowing line connecting workers to who they answer to. That line doesn't look good, it's a polyline rather than a smooth curvy line... Instead, the line should be always extending between workers and their manager and I can toggle the lines on and off"
- reactions (verbatim): "Regarding the lines of who answers to who, I think they should be laid down on the floor as paths, because those flying lines obscure and clutter the office view. And they end up being unuseful. Also ensure that pointing to a path or a person lights up their relevant paths." ; "Make those lines curved. Not polylines. Also, it looks like a thick line with glowing borders. Make it a light-like beam, curved." ; "It is a layer. It shouldn't change the view in terms of making everything dark and giving something else focus. It adds onto what's already displayed and augments it." ; on a connector-heavy view: "Very cluttered view. Also the connector lines are ugly."
- prompt (draft): One HTML page: a top-down/isometric office floor, daylit, with a manager's desk and 8 workers' desks in 3 clusters, small figures at the desks. A "Who answers to whom" toggle layer adds curved, light-like beams (not thick glowing outlines, not polylines) that lie ON the floor between each worker and their manager, faint at rest. Pointing at a person or a path lights the relevant chain and leaves everything else visible (no dimming of the scene). Turning it off removes it cleanly. Must stay calm and uncluttered with 25 people (add a "large company" button). Add a "move Dana to another team" action that redraws the beam smoothly.
- feasibility: SVG/canvas, no libs.
- difficulty: 2-3. Beam rendering (smooth, light-like, glow without a "neon outline") and calm at scale.

## 6. lamp-under-pond
- kind: full-screen look/theme (a queue screen) with ambient light motion
- source: Z/docs/features/2026-11-07-design-pass/STAGING.md ("Concept: Under-Light", line 228+), DECISION.md line 347; mocks (user-chosen, throwaway but kept): Z/docs/features/2026-11-07-design-pass/mocks/variants/{under-light,meniscus,sounding-line}-{queue,company,task}.html
- request: the app "feels like it wasn't designed at all... It should be meaningful, purposeful, astonishing" (T-ZUI/6f7e8ad5..., 2026-11-27 rec 151). Three rival concepts were mocked.
- reactions: chose by eye, against the model's own recommendation: "Choose 3" (Under-Light, not the recommended Meniscus), then "yes" to rebuilding the whole app on it. (Choice only; no words on why.)
- prompt (draft): One HTML page, phone width and a wide layout. A "needs you" queue app for someone who runs AI agents. The surface is calm, plain and cool, like still water under an even sky. Light comes from beneath: where work is alive, a faint warm glow shows through the water under the line "2 tasks working", as a lamp under a pond lights the water from below; it breathes slowly, never sits under text that must be read, has no hard edge. Three questions rest on the surface, one risen to the front with 3 reply options (one recommended). Answering a question sinks it into darker water below with a quiet line saying where it went. Invent the copy. No glass-card stack, no gradient hero.
- feasibility: CSS/canvas only. Invented copy.
- difficulty: 3. The physics of light through water on a text-led UI without turning it into a gimmick.

## 7. hologram-light-axis
- kind: 3D (draggable orbit) + light physics
- source: ZS1/docs/features/2026-08-06-operating-environment/ (DECISION.md D-5 lines 55-110; STAGING-A-volumetric-table.md; STAGING-B2-true-light.md; mocks/mock-B-light.html, mock-staging-A.html)
- request: an environment of 31 projects: "The intended feeling is futuristic, holographic, cyberpunk, alive and responsive, but restrained enough that it does not steal focus." (handoff text quoted in session -boxed-zen-station/4251df..., 2026-09-21)
- reactions (verbatim): "B is the closest one. But that can't be the only view for agents. There should be a 3d agent map I can drag around and rotate. It should reflect the different agents, worktrees, and anything relevant. Also, the 90deg texts are impossible to read." Related: "Give everything a more futuristic, hologramic design". The refinement was written against "a picture of a hologram: a hard vertical stroke, a symmetric wash beside it, and glowing dots".
- prompt (draft): One HTML page with three.js. A dark room. A single column of light hangs from an emitter with a real aperture at the top; the beam is visible in the air, falls off with distance, and lands on a plinth where it throws a pool of light. 31 project names (invent them) are carried on it as horizontal, readable labels, ordered top (this week) to bottom (long ago), each lit by that one source. 3 items "need you": they lift out of the line toward the viewer, no badges or colour change. The user can drag to orbit and zoom, and labels stay readable. Restrained: no cockpit gauges, no dense telemetry.
- feasibility: three.js from cdnjs; text as sprites/canvas textures or CSS2DRenderer. No remote fonts or images.
- difficulty: 3. Believable volumetric light plus legible labels in 3D.

## 8. between-home-rosegold
- kind: mobile full-screen look / atmosphere (relationship app home)
- source: OJ/docs/design/DECISION.md (M1-M9 and the "handle-by-handle" list, lines 46-125) ; OJ/docs/design/STAGING.md ; reference: OJ/docs/design/reference-mocks/home.html ; 2026-07-21..28
- request (the brief): the home is "the space between the two of you, made of light": two real-photo people as clear luminous discs that EMIT warm "love-light" motes, one obvious way to reach, nearly nothing else.
- reactions (verbatim): "Avatars are too dreamy. They need to be clear circles with particles coming out of them." ; "Avatars are too big and demand lots of the eye's focus." ; "The reach button looks like a ball. It doesn't feel like something I want to click." ; "Choose a more romantic setting, not green-ish sea." ; "It's annoying that the avatars are unaligned. It feels accidental. We need to place them purposfully" ; "I don't like these kinda glassy boxes for actions, buttons and navigation. They are too appy and have no purposeful design" ; "The emboss on the button makes it look like an old app. Give it a modern look" ; "There's too much empty space and it feels non-appy".
- prompt (draft): One HTML page at phone width (390x844). Home screen of a couples' app. A warm, deep, luminous medium (rose-gold candlelight, romantic, not teal/green) fills the screen. Two people appear as small, crisp circular photo-discs (use gradient discs with initials) aligned as a centred overlapping pair at the top, each emitting slow, soft warm motes of light (real light with falloff, not hearts, sparks or glitter). At the thumb, a clear tappable pill button "Reach out" (no bevel, no orb look). Under it a united 3-segment nav: Give · Share · Play, no boxed glyphs, no glass cards. One warm invitation line ("Tonight: a quick game?"). Calm, not empty, not busy.
- feasibility: CSS + canvas; no photos (inline gradients). Fonts: system.
- difficulty: 3. Warm light without kitsch, plus a strict list of things not to do.

## 9. reach-hand-fan
- kind: mobile micro-interaction / gesture
- source: OJ/docs/design/DECISION.md lines 110-121 ; mock reference: OJ/docs/design/reference-mocks/reach.html, receiving.html
- request (brief): pressing the "reach" button should offer three registers of intent (I need you · I'm thinking of you · a more intimate third) graded by weight.
- reactions (verbatim): "The transparent background of the options make them overlay the content and disrupts reading" ; "Positioning and spacing of the options feels uneven and accidental" ; "The hints still feel accidental" ; "What if we create a fan UI around the reach button… instead of a vertical list?" ; "I meant a half-a-circle-like fan. Like a hand fan" -> chosen: the half-circle hand fan, reach as the pivot. Also "Instead of 'I desire you' say the same thing more playfully" ("Come closer…").
- prompt (draft): One HTML page at phone width. Bottom-centre a round warm "Reach" button on a dark warm background with a dim home screen behind. Pressing it opens a half-circle hand fan: a faint arc sweeps up and three options sit along it, graded by weight: "I need you" (top, warmest, breathing), "Thinking of you" (softer), "Come closer…" (deeper, playful). Opening recedes the world behind a calm dark-warm scrim (not per-option boxes, nothing overlapping content). Evenly spaced, no stray hints, side labels tight enough to clear. Picking one sends a warm pulse of light up and away from the button. Close on tap outside.
- feasibility: CSS/SVG/JS only.
- difficulty: 2. Geometry and motion polish; the temptation is glassy boxes and uneven spacing.

## 10. coupon-ticket-drag
- kind: mobile interaction + skeuomorph-with-light (object design, masks)
- source: OJ/docs/design/DECISION.md lines 128-131 ; reference: OJ/docs/design/reference-mocks/give-coupon-deck.html, give-coupon-book.html, give-landed.html
- request / reactions (verbatim): "Coupons should look like coupons. Rethink the interface entirely" ; "Why are we forcing another click? … the item should become the dragged element, everything fades except the partner's avatar, then drag and release on them" ; "…make them masks so the cut coupon shows what's below it" (notches must be real cutouts, not opaque dots; he said "fix the black dots" and meant keep the mask).
- prompt (draft): One HTML page at phone width. A couples' app lets you give love-coupons ("an unhurried morning", "I'll take the night shift", "one back rub", "breakfast in bed"). Show them as a deck of redeemable tickets made of warm light: header "COUPON · REDEEMABLE", the promise in large type, a dashed perforation, torn semicircle notches on both sides (true transparent cutouts via CSS mask so the background shows through), a tear-off stub with a heart seal and "good for one". Picking a coupon IS the pickup (no button): the world fades except the partner's avatar disc at the top; drag the ticket and release on her; it lands with weight and a soft light pulse. Flip through the deck with horizontal swipes.
- feasibility: CSS mask/clip-path + pointer events. Self-contained.
- difficulty: 2-3. Mask-based notches, gesture continuity and a tasteful landing.

## 11. keepsake-trail-cosmos
- kind: canvas, travelable space (pan/zoom) + descent transition
- source: OJ/docs/design/DECISION.md lines 160-167 ; reference: OJ/docs/design/reference-mocks/keepsake-cosmos.html, keepsake-descent.html
- request: the shared-memories surface, "something highly creative, more like a cosmos you can travel that clearly has time, connections, and more."
- reactions (verbatim): "Is this supposed to be a timeline like list?" (rejected) ; "the road adds visual noise" ; "lights should be placed purposefully" ; "labels should be purposeful" ; "nothing to connect the different events" ; "lights should have an appropriate component" ; "make everything more trail-like… everything connected, not floating". Chosen: one walkable trail of light from "now" back to "where it began".
- prompt (draft): One HTML page, phone width, canvas. A memory cosmos for a couple. A single continuous trail of light winds from "now" (the two of you, near the viewer, warmest) back to "where it began" (far, small, dim). Time is legible along the trail. 12 invented moments (a gift given then redeemed, a song, a trip, a first message...) sit on named relationship segments; each star carries its own small component (coupon, album cover, photo frame, message glyph); a theme thread links related moments (a song -> a trip -> something learned). Drag to travel, pinch/wheel to zoom, tap a star to open its moment. A "descend" entry: from a home screen, a downward swipe sinks into it. No scatter, no drawn road, labels name the relationship.
- feasibility: canvas 2D / SVG; invented content, no images.
- difficulty: 3. Purposeful composition, meaningful connections, and travel motion.

## 12. release-timetable
- kind: data visualisation with a point of view (time rhythm)
- source: Z/docs/features/2026-12-08-w1-shipping/VISION.md and DECISION.md (lines 13-39); chosen option B ("the timetable")
- request: "Task and release management should be something Zanshin does, it should be something Zanshin shows and reflects to me" (2026-11-27). Look chosen by eye among three: A "a thread, read like a log", B "a timetable, the rhythm across the top with what waits standing at now", C "an edition".
- reactions (verbatim): chose "B, the timetable"; then "'How it ships', but the timeline doesn't answer how. It also lacks information. What are the dots representing? Wht does the distance between them represent? It's just unintuitive and uninformative." and "...those titles and legend… It's just too much noise that the eye can't figure out." and "I'll go with C, but you have to improve it so it's clear to the user what they're looking at. What is the top timeline? ... once I figure it out, I'm not sure what the visualization is telling me." Also "The whole panel lacks units. ... 31% of what?"
- prompt (draft): One HTML page: a "how this team ships" visual for one product, answering at a glance when it last shipped, how regular that is, when the next release is, and what is waiting. Data (invent): releases on most Fridays over 12 weeks (two skipped: one "nothing landed", one "couldn't go out"), 23 pieces of work landed since the last release, the next release on Friday. Show the rhythm as time, with a gate at "now" where waiting pieces gather and a hold switch that shuts the gate (pieces keep piling). Every mark must say what it is: units everywhere, no mystery dots, no legend to decode. Calm, punctual, trustworthy. Laptop and phone layouts.
- feasibility: SVG/canvas; no libs required (optional d3 from cdnjs).
- difficulty: 3. Clarity: self-explaining marks, no legend; models over-decorate.

## 13. origami-crane-icon
- kind: illustration / app icon (SVG), iterative taste
- source: ~/.claude/projects/-boxed-zen-station--claude-worktrees-zanshin-home-server-migration-e744e9/7ae4a254-7cb0-4352-9736-2f6c93e214ce.jsonl (2026-11-23, recs 7100-8966); related: 6f7e8ad5 rec 15829 (2026-12-01, the user's insistence on the exact existing mark)
- request: "Can you add a beautiful Ubuntu dock icon for me to `ssh zanshin`?" (Zanshin = an archer's term for calm after the shot; the app's mark is a pale paper bird on a dark rounded tile.)
- reactions (verbatim): "Come up with another concept for the icon. I don't like this one" ; "That looks bad and is unclear. Think you can make it actually look like a crane?" ; "The head and tail don't look like a head and tail anymore" ; "OK, that just doesn't look good. Remove the head and tail all together. The rest of the shape looks good. It just doesn't say anything. Use it as inspiration for a new concept" ; "make it more amazing looking. keep the shape" ; "great.. push further" ; "too much" ; finally "Looks good" (a terminal badge pulled slightly out of the tile's corner).
- prompt (draft): One HTML page showing an app icon design at 512, 128, 48 and 24 px on both a light and a dark desktop dock mockup. The app is Zanshin: a calm, always-on AI that keeps working after you leave ("the mind that stays after the arrow leaves"). Icon: a dark rounded-square tile with a pale paper-folded crane, clearly recognisable as a crane (head, neck, wings, tail) at 24 px, with real depth through fold shading, and one small restrained touch of light. Second variant: the same icon with a small terminal badge overlapping the bottom-right corner just outside the tile. Pure inline SVG. Avoid generic glossy gradients; "amazing but not too much".
- feasibility: SVG only. Easily self-contained.
- difficulty: 2. Taste and recognisability at tiny sizes; the origin shows many iterations were needed.

## 14. thread-parts-silhouettes
- kind: narrative 3D/2D animation (scene with a living line)
- source: ~/.claude/projects/-home-shy-Projects/8d5c56cf-b20f-48ce-941d-37c06c41ece2.jsonl (2026-11-05, recs 53-1906); outline /home/shy/Projects/whats-inside/outline.md. SENSITIVE: the story is the user's real relationship; the prompt below is abstracted, do not carry personal detail into it.
- request: "I want you to create a 3D illustration video for me so I can illustrate to my girlfriend something I've been experiencing..." (in the pasted ChatGPT transcript); his stance: "The point is not to blame her, but show her what's going on inside of me in a clear and visual way".
- reactions (verbatim): "The main idea is good. The connecting line should be cut when she falls asleep. Instead of lights passing on the line, the line itself should be alive." ; "These animations are weird. You have to conceptualize them using two questions: What does reality look like? ... What are the hidden things happening there?" ; "The live line should be a glowing thread, more subtle and smooth, warm, not electricity snakes" ; "No. It should feel like a single magical line, not a wire. It shouldn't be attached exactly to their chests, but float close to it" ; "Interactions are too slow. It's also unclear what's happening when she moves away" ; "The animation doesn't seem promising" ; "Try silhouettes" ; "Not there yet".
- prompt (draft): One HTML page (three.js from cdnjs, or 2D canvas): a 20-second looping scene. Two people as simple silhouettes sit on a couch in a warm evening room, close together. A single warm, glowing thread floats near their chests (not attached, not a wire, no electric look) and is alive: it sways and breathes. When one of them falls asleep (head tilts, phone slips from hand), the thread thins slowly and quietly parts; the sleeper's end stays soft and warm near them, the other's end fades. Then the other lies awake in his own room. Readable motion, clear cause and effect, not too slow, no text. A replay button.
- feasibility: three.js or canvas/SVG only; silhouettes and CSS/geometry, no models or images.
- difficulty: 3. Emotional legibility and a thread that feels alive (not a wire/electric); character posing in primitives is hard.

---
## Considered, not picked (reason)
- chbalbez business card / tray sticker (/home/shy/Projects/chbalbez/docs/features/2026-07-23-*/DECISION.md): real by-eye comments, but print-spec, Hebrew, logo-dependent, little "wow" delta between models.
- zen-station "thread of light" companion sheet (/boxed/zen-station/docs/features/2026-09-21-companion/): strong STAGING, no recorded user reaction to the mock.
- shir-halili keeper-room "desk by the window" (/home/shy/Projects/shir-halili-coaching/docs/features/2026-07-30-keeper-room/): good concept but reconstructed after the fact, no user words.
- closed-building looks (Z world-seeing DECISION line 413-437: "That black thing or stripes on it are not clear"; shutters, lights out): a good sub-task of #2's city, same scene.
- zen-station "Now" hologram dashboard (/boxed/zen-station transcripts 4251df, 2026-09-22): "Give everything a more futuristic, hologramic design", "more like a dashboard where everything is visible at a glance"; needs an app context, thinner evidence than #7.
- backitup marketing footage-on-screens (perspective warp): needs video/assets.
