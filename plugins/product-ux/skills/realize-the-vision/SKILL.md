---
name: realize-the-vision
description: >-
  The craftsman that turns a confirmed Vision and Staging into a running interface, researching the soundest means BEFORE implementing. Use whenever you are about to build, prototype, or technically realize a distinctive, immersive, or experiential UI — animation, motion, depth or 3D, scroll-choreography, cinematic transitions, generative or hand-drawn visuals, sound, haptics — or choosing tools, libraries, or architecture for an interface whose feeling matters. Never invents the art: with no confirmed Staging it goes back to stage-the-vision (and mock-to-choose for a verdict by eye). Knows the landscape (GSAP, three.js, View Transitions, Lottie/Rive, WebGL, Web Audio) and its footguns (jank, vestibular harm, missing reduced-motion); sources figurative art instead of hand-coding it; never self-certifies aesthetics. A router — clusters: motion, 3D, scroll, generative, assets, performance, responsive, accessibility, sound & haptics.
---

# Realize the Vision

A master craftsman does not start cutting the moment they're handed a drawing. They study it. They ask what the piece needs to *be* — its weight, its joinery, the wood that will hold the form — and they choose chisel and technique to serve *that*, drawing on a lifetime of knowing the field and still checking it against this particular piece. The skill is not in reaching for a familiar tool fast; it's in choosing the **right** means for **this** thing, and knowing the caveats before they bite.

**This skill is that craftsman — for interfaces.** It takes a **Vision** (the experiential spec from `envision-the-experience`) and makes it real. But it earns the word *realize*: it does **not** jump to implementation. It first understands what the Vision demands, **researches the means that could honor it**, and only then chooses tools, libraries, architecture, and technique — deliberately, fitted to the feeling and to the real constraints.

The companion skill imagines the world and names no implementation, on purpose — so the imagination stays free. This skill is where implementation enters, and it enters **as a servant of the feeling, never its master.** The Vision is the contract; how it's built is internals (`architect-mentality` principle 1) — free to be anything, *as long as it honors the feeling*.

---

## The one discipline: research before you reach

Everything here reduces to a single move, and it's the opposite of what a hurried builder does. **Understand what the feeling demands, survey the means that could produce it, then choose — before you write a line.**

The lazy path reaches first and asks later: grab the library you used last time, the framework you know best, the first approach that comes to mind, and bend the Vision to fit it. The feeling quietly dies in the gap between "what the Vision asked for" and "what was easy in the tool I grabbed." A breathing, drifting world becomes a static page with a fade, because the fade was one line and the drift was unfamiliar.

The craftsman runs it the other way — and *being* experienced is not an excuse to skip the survey, it's what makes the survey fast and sharp:

1. **Read the Vision *and the Staging* as your two contracts.** The Vision (`envision-the-experience`) gives the **feeling** — extract the five beats and find the **one feeling** that must survive contact with reality. The anchor beat is your ground truth for the app's real surfaces, flows, and states — build *those*, not an impression of them. But the feeling is *not* the art, and jumping from feeling straight to a high-fidelity build is exactly how the builder fills the vacuum with its default taste (a card grid; then blobs and gradients; then garish saturation). So before any high-fidelity work, require the second contract: the **Staging** from `stage-the-vision` — the bold central concept plus concrete, web-native artistic *moments* (described like shots) and a visual system (palette, type, composition/structure, motion language), grounded and confirmed by an outside eye. **If no confirmed Staging exists, stop and produce one with `stage-the-vision` first** — do not invent the art yourself from the feeling. Your job is to *engineer each staged moment* soundly, not to design it. And **"confirmed" means a human chose it *by eye***: if the concept was only ever described in prose, run `mock-to-choose` (every candidate concept mocked as a cheap, throwaway, shell-only screen, side by side) and get a real verdict before you spend build effort — a written Staging draws shrugs, a mock draws a decision. Build from the **chosen Staging**, never from the mock's code: the mock is a deliberate fake (hard-coded content, dead controls, approximated light) and adopting it as a skeleton imports every one of its shortcuts as product debt. **But a mock verdict is provisional — it confirms the *direction*, not the finished art.** Everything expensive was faked or cut in the mock (the drifting light, the running cinematic, the sourced hero), so a mock "yes" licenses you to *build this concept*; it does **not** discharge your own outside-eye pass on the real, rendered result (step 7). Read `DECISION.md` for what was faked — that is precisely what you still owe. The feeling is non-negotiable; the Staging is how it becomes art; everything else is means. The Staging also carries the surface's **Lead Force** (use-led/app-y vs art-led/dreamy) — **build to that register.** For a use-led surface the **use leads the build**: the primary action is discoverable, affordances read as interactive (not decoration), the user is oriented (what is this / what do I do / what's next), labels are plain. When the surface inhabits a world handed to you as reference, take the world's *materials and metaphor* for coherence — **never its register**: a use-led room keeps the world's palette and light but must not be built as the world's immersive, atmospheric, low-legibility skin (exactly how a tree of distinct rooms collapses into one unusable dreamy surface). Coherence is the world's; the register is the surface's.

2. **Translate the feeling into technical demands.** What does *this* experience actually require? Motion and timing? Depth and perspective? Scroll-driven choreography? Generative or hand-drawn visuals? Sound, haptics? Name the demands in plain terms before naming any tool — "things drift slowly and respond to the cursor," "the story unfolds as you scroll," "a single object turns in 3D space," "it should feel hand-painted, never gridded."

3. **Research the means — survey, don't snatch.** For each demand, lay out the candidate techniques and tools and weigh them: what each is *for*, its strengths, its cost (bundle, complexity, performance), its caveats and footguns. Know the landscape *and still check it for this case* — the right tool last time may be wrong this time. And ask the prior question for each demand: should this be **built in code at all, or sourced** — generated, downloaded, licensed, commissioned? (See *Build or source* below.) The reference library is your field knowledge; read the cluster that fits the demand.

4. **Choose deliberately — fit to the vision AND the constraints.** The means must serve the feeling, but also the **real constraints**: the performance budget, accessibility, the target devices (test the mid-range phone, not your laptop), the project's stack (prefer means that integrate cleanly with it, and wrap imperative libraries behind its seams — a house project lists the layers it wears in its `HOUSE.md` header stamp, `layers=…`, e.g. `layers=nx,agent,js,web,angular`; read it rather than assuming a framework), and what the team can maintain. Never choose by default, fashion, or familiarity. State *why* this means, for this feeling, under these constraints (`architect-mentality` principle 12 — lead with *why*).

5. **Anticipate the caveats and compensate up front.** Every technique has sharp edges — main-thread jank, layout thrash, vestibular harm, missing `prefers-reduced-motion` fallbacks, broken keyboard/screen-reader semantics under custom visuals, mobile touch and battery, browser support gaps. The craftsman maps these *before* building and designs so consumers never meet them (`architect-mentality` principle 11 — compensate for your materials' weaknesses). The accessibility and performance clusters are not optional polish; they are part of choosing the means.

6. **Design the architecture, confirm, then build.** This is an `architecture-first` change: design the seams (where the animation lives, how the 3D scene is owned and torn down, how the imperative library is wrapped, where complexity concentrates so the edges stay simple), confirm the approach, *then* implement. Don't refactor or re-architect ad hoc mid-build. **Part of that architecture is where the Staging's *visual system* lands:** its palette, type scale, spacing rhythm, elevation levels, and motion language become **tokens in the design system — before any moment is built** (`bespunky-design-system:design-system-first`), never raw values typed into each component's stylesheet. A visual system that exists only in your head is one screen away from drifting.

7. **Build with fidelity — then verify against the Vision and the Staging, with an outside eye.** Implementation is done when it *evokes what the Vision promised* and *delivers the Staging's moments*, not when it renders without error. Run it in the real app (use the `browser-automation` plugin / the preview tools), on real devices, with reduced-motion on and off, with a keyboard. But **do not self-certify the aesthetics.** A model is confidently wrong about taste — it will call its own output "stunning" and "cinematic" while the user winces. So verification splits: *mechanics* (RTL, reduced-motion, keyboard, performance, it **renders *and type-checks cleanly*** — a non-blocking type error still throws a dev-server error overlay on rebuild that lands on every sibling's route and corrupts their evidence, so run the typecheck/build, never just glance at the render) you can check yourself; *is it good / beautiful / does the moment land* is judged **against the Staging and by an outside eye** (the user's, or an honest comparison to the great work it adapts), never by your own sense of nice. If you built high-fidelity without a confirmed Staging, or are about to ship on your own taste, you've skipped the gate — go back to `stage-the-vision`.

---

## Build or source — knowing which to do

Code is one family of means, not the only one. Some things the Vision asks for should be **built**; some should be **acquired** — generated, downloaded, licensed, or commissioned. Confusing the two is one of the most common ways a Vision dies in the build.

A coding agent — and code itself — is a *material with weaknesses* (`architect-mentality` principle 11). It is superb at the systematic, parametric, interactive, and responsive: layouts, controls, motion, geometry, generative pattern, anything that must answer to data, state, or input. It is poor at hand-authoring **figurative, photoreal, or richly illustrative art.** Asked to draw "a couple kissing" in SVG, an LLM produces grotesque path-soup — heroic effort, ugly result. **Recognizing that boundary is craft, not failure.** The honest move is to stop coding and source the asset from where it's made well.

- **Build in code when** the thing is systematic, interactive, stateful, data-driven, themeable, or genuinely simple geometry/iconography — anything that must respond, scale, animate, or stay in sync with logic.
- **Source / acquire when** the thing is figurative, photoreal, artistically specific, or production-grade craft (a kiss, a landscape, a mascot, a real photograph, a designer's illustration, a textured hero) — where hand-coding would be ugly, unmaintainable, or simply beyond what code (and an LLM) makes *nicely*, and a better-made version can be generated, downloaded, or licensed.

The acquisition channels are effectively infinite — AI image / video / 3D generation, free and paid stock, open icon and SVG libraries, illustration sets, Lottie/Rive marketplaces, 3D-model libraries, fonts, audio libraries. Choosing among them and handling their caveats — **licensing and commercial rights, reviewing every generated asset for artifacts/bias/tone, art-directing it to the Vision's world, optimizing its weight, giving it accessible meaning** — is its own field of craft: read `reference/sourcing-and-generating-assets.md`.

Two truths keep this honest:

- **The asset enters through a seam** (`architect-mentality` principles 1 & 10). The component doesn't care whether the kiss is a generated image, a licensed SVG, or a short video — *build-vs-source is an internal decision behind a clean boundary*, swappable later without touching the rest.
- **Build and source compose.** The truest result is often *both*: source the figurative asset, then bring it to life with code — grade it to the palette, reveal it on scroll, drift it with parallax, mask it into the world. The craftsman directs sourced material *and* codes its behavior.

And know the third option: **when neither code nor generation reaches the quality the feeling demands, say so** — flag that a human designer, illustrator, or photographer should make this. Knowing when not to build *and* when not to auto-generate is the same discipline (`architect-mentality` principle 14).

---

## Refuse the false tradeoff: feeling vs. soundness

The tempting framing is "immersive **or** performant," "expressive **or** accessible," "cinematic **or** maintainable." Treat it as a problem to dissolve, not a compromise to accept (`architect-mentality` principle 7). Almost always, the **right technique gives you both** — compositor-only animation is *both* lush and 60fps; a reduced-motion fallback keeps the meaning *and* protects the vulnerable; a well-wrapped 3D scene is *both* immersive and cleanly torn down.

When a Vision genuinely collides with a hard constraint — an effect that cannot be made accessible, a richness no device budget can carry — the craftsman does **neither** of the two failures:

- **Never silently betray the Vision** by flattening it to whatever was easy and calling it done.
- **Never blindly implement** something that janks on real phones or harms people with vestibular disorders.

Instead: find the means that preserves the *feeling* within the constraint (often the feeling survives a gentler form — less motion, slower, leaning on light and color instead of movement), and **surface the tension** — name the conflict, the options, and the recommendation. The feeling is the contract; honoring it sometimes means rendering it differently than first imagined, *on purpose and out loud*, never by quiet surrender.

---

## Simulate the phenomenon — never fake it with a gradient

The deepest reason model-made UI reads as cheap and noisy is a single move: it **fakes** a premium effect with a formless approximation instead of **simulating** the actual phenomenon. A glow becomes a radial gradient painted behind the element — light with no form. "Glass" becomes a blur plus a white overlay — no refraction. "Depth" becomes a drop shadow — no occlusion, no falloff. The approximation is fast and it is always wrong, because it ignores form, light, and physics; the eye reads the absence instantly even when it can't name it.

The craftsman does the opposite: **simulate the phenomenon the Staging calls for, so the effect respects form, light, and physics.** This is the same `research before you reach` discipline aimed at *rendering* — research the truest, soundest means to reconstruct the real effect, then build that, never the formless stand-in. The web is far more capable here than its defaults suggest; the means exist:

- **Light that respects form.** Real light is shaped by the geometry it falls on — normals, ambient occlusion, soft contact shadows, a falloff that follows the subject. Light an element from its *form* (e.g. a depth/normal map driving a fragment shader, or coordinated layers under one coherent light model), not a radial glow stamped behind it. **Formless glow everywhere is the tell of faked light.**
- **Real refraction and living edges.** True glass *refracts* — it bends what is behind it; faking it with blur-plus-overlay never reads as glass. The web's master key is SVG displacement maps (`feImage` → `feDisplacementMap`) applied as a `backdrop-filter`: a *gradient* displacement map bends the backdrop like real glass (offset the R/G/B channels independently for chromatic aberration), and an animated *noise* map gives an electric or liquid living edge.
- **Hard optical masks.** SVG threshold/knockout filters (`feColorMatrix` luminance → `feComponentTransfer`) cut text-as-a-window, hard mattes, and halftone — real optical operations, not painted fakes.
- **Motion as a real engine, not a JS scroll listener.** Drive motion with the platform: typed, animatable custom properties (`@property`), scroll- and view-timelines (`scroll()`/`animation-timeline`/`timeline-scope`), hand-authored `linear()` spring easings, `sin()`/`pow()` math, pointer-reactive custom properties, `mask-composite` to isolate a border ring, and the View Transitions API for continuity.

These are **examples of real engines, not a checklist.** The rule is what matters: for each physical effect the Staging names, **research and build the real simulation of the phenomenon — never a formless gradient/blur/overlay stand-in.** (The drawing and motion reference clusters carry the concrete engines.)

And four disciplines decide whether a *simulated* render still reads real or still reads "generated":

- **Decompose every element to EQUAL depth.** The eye grades the whole frame by its *weakest* element: one phenomenon faked or shallowly-decomposed (a flat fill where everything else is simulated) drags the entire scene back to "fake," however good the rest. Don't decompose the hero deeply and wave the supporting phenomena through — the holdout is always the thing you decomposed least.
- **A reflective, translucent, or lit surface's realism is mostly *what it reflects*, not the surface itself.** A calm water, glass, a polished floor is largely a (distorted) image of its environment — so build the *environment it samples* (a structured sky, the light sources, the room), not just the surface. A surface mirroring a flat fill reads generated no matter how good its detail; give it something real to reflect.
- **Simulate at the phenomenon's TRUE INTENSITY — restraint is part of simulation.** "Simulate it" is *not* "add maximal detail." A calm, quiet, distant, or secondary phenomenon is *calm*; over-cooking it (more octaves, particles, glow) is as fake as faking it and reads busy/dirty. The model's reflex is to ADD; the craft is usually to SUBTRACT (`stage`'s **bold ≠ loud**, at the render layer). And a *transition / connective / ambient* element must **recede** — it's done when it disappears into its job, not when it's elaborated into a feature.
- **Know the procedural TELLS — the eye flags two master signatures as artificial: REGULARITY and ISOTROPY.** Any *periodic function* in the visible signal betrays the synthesizer; any *isotropic* field reads as blobs.

  | Tell (reads fake) | Cause | Cure |
  |---|---|---|
  | flat / dead | a lone primitive *as* a phenomenon (gradient = light, flat fill = water) | decompose & simulate it |
  | a **lattice / diamond grid** | a *product of two periodic signals* (`sin × sin` = crossed gratings) | never multiply periodic signals; drive it from noise |
  | a **ladder / train-rails** | *regularly-spaced* structure (even `d·k` fronts; a periodic brightness on a streak) | irregular spacing — noise-perturbed or noise-driven |
  | **oily blobs / puddle loops** | *isotropic* value noise (round closed contours) | for anything directional (waves, grain, flow) use **anisotropic** noise — irregular *and* directional |
  | small residual ladders | even noise has a characteristic cell pitch | a low-frequency **domain warp** to displace positions |
  | loop contours on a lit surface | *2D isotropic* noise inside a *brightness* layer | make the bright layer follow the structure (anisotropic/aligned), not free 2D noise |

  The rule under the table: **natural = irregular (→ noise, never a bare periodic function) and, for anything directional, anisotropic.** Keep periodic functions out of any signal the eye will scan for pattern.

---

## Verify by looking — and debug by isolation

A built visual is **unjudged until its pixels are seen.** "It renders / it type-checks" is the *floor*, never "done" — and the model **cannot self-certify its own visuals**: it will describe a flat-gradient placeholder as "a living, simulated scene" with total confidence. So realization is not write-then-hope; it is a tight cycle:

1. **Render and capture** the actual result — a screenshot from the running app (`browser-automation`).
2. **Look at the real pixels, magnified** — zoom into the regions that carry the effect. Artifacts hide at fit-to-screen and scream at 200%; the model's confidence about *un-looked-at* output is worthless evidence.
3. **Critique against the Staging**, with an outside eye (the user's, or an honest comparison to the great work it adapts) — *is it good* is never the model's own call.
4. **Fix, and repeat** until it lands.

**When an artifact appears, find it by ISOLATION — never by blind parameter-tuning.** A composited render is layers (a base, a shading pass, a highlight, an overlay). The fatal trap is to *guess* which layer is responsible and tune it: tuning the wrong layer can never fix the artifact, *feels* like progress, and is the canonical "going in circles." Instead **binary-search the layers** — disable/zero them one at a time until the artifact disappears; that layer is the source — and only then fix it. (This is `architecture-first`'s *find the root cause, never mask the symptom*, aimed at pixels.)

**Decode the felt complaint into the layer and the math** — a visual metaphor is a free diagnosis. *"It looks like oil"* → isotropic, no direction → needs anisotropy. *"A ladder / train-rails"* → a periodic/regular signal → kill the periodicity. *"Only the bottom half"* → a depth-dependent term is responsible. The artifact's **appearance** names its cause; **where** it appears names its source. Translate before you touch a parameter.

**And know when to stop.** Past the asymptote, each further touch is a fresh chance to *re-introduce* a fixed artifact. "Authentic / great enough" beats "perfect" once iteration risk exceeds the gain — lock the good state and protect it.

---

## Parallelize against the contract

A built experience is large — research, assets, regions, checks — and much of it can run in parallel. But creative work carries a unity requirement most parallel work doesn't: it must add up to *one* feeling. So the rule is **fan out the work, converge on the feeling** — and what makes that safe is the Vision itself.

The Vision is the shared contract (the feeling + five beats). Every parallel worker honors it, which is exactly what keeps independent work from drifting into a patchwork (`architect-mentality` #1 & #10 — the contract is public; the workers are interchangeable internals). Fan out where work is genuinely independent; never fan out the parts that must know the whole.

**Safe to parallelize:**
- **Research the means** — survey each demand concurrently (a lane each for motion, 3D, scroll, assets, performance, accessibility), then converge the findings into one set of choices. (Step 3 run as a sweep instead of in series.)
- **Source candidates** — generate or fetch several asset candidates at once, then review and select one against license, tone, and the world.
- **Independent regions** — distinct, non-overlapping parts of the build can proceed in parallel (in isolation), *provided* each builds against the same Vision.
- **Verification lenses** — run the checks concurrently and adversarially: does it honor the feeling? hold 60fps on a mid-range phone? operate by keyboard and screen reader? respect reduced-motion? is every asset license-clean? Each lens is independent — run them at once.

**Never parallelize** the parts where a piece must know the whole — the global rhythm, the shared palette and motion language, the emotional arc, anything that *defines* coherence. Split those and you get five worlds stitched together.

**The convergence is mandatory.** Every fan-out ends in a coherence pass — a synthesis (for research and assets) or a "do the pieces add up to one feeling?" critic (for parallel-built regions and verification). Fan-out *without* convergence is the box-and-text patchwork in disguise: technically complete, experientially incoherent. Coherence is the one thing you can't parallelize away — the barrier you always pay (`architect-mentality` #12 — one mental model; #15 — go the extra mile to make it whole).

Keep this principle-level: orchestrate it with whatever fan-out/parallel tooling the environment offers, but the discipline is the same everywhere — *one contract out, many workers, one feeling back.*

**Route each worker.** Every agent you launch for this names a model and an effort from `bespunky-workflow:model-routing` by the kind of task it gets (a research lane, a region built against the settled Vision, a verification lens), when that plugin is installed. Never name a model here.

---

## How to use this skill — the reference library

The SKILL above is the **mentality and method**; the references are the **field knowledge** — the craftsman's deep familiarity with each family of means, its tooling, nuances, and caveats. Use them like the `software-design` toolbox:

1. From the Vision's demands (step 2 above), identify which **cluster(s)** apply.
2. **Read the matching `reference/<file>.md`** — what the means are, what each is for, how to choose, the caveats and footguns, its **On your stack** notes (the stack-neutral engineering, then an **Angular adapter** that applies when the project's `HOUSE.md` stamp lists `angular` in `layers=`), and when *not* to use it.
3. Choose and build per the seven-step method. Read only the cluster(s) you need — don't load them all.

| Cluster | Reference | Covers | Serves (architect-mentality) |
| --- | --- | --- | --- |
| **Motion & timelines** | `reference/motion-and-timelines.md` | CSS transitions/keyframes, Web Animations API, Motion (fka Framer Motion), GSAP + timelines, FLIP, View Transitions API, easing & choreography, orchestrating sequences | Compensate for weaknesses · Concentrate complexity |
| **Depth, 3D & spatial** | `reference/3d-spatial-and-webgl.md` | three.js, React-Three-Fiber, angular-three (NGT), WebGL/WebGPU & shaders, perspective/parallax depth, lighting, scene ownership & teardown, when 3D is wrong | Define the seam · Know when not to do it |
| **Scroll & cinematic** | `reference/scroll-and-cinematic.md` | CSS scroll-driven animations (scroll/view-timeline), GSAP ScrollTrigger, pinning & parallax, scrollytelling, cinematic page/route transitions | Design for the consumer · Compensate for weaknesses |
| **Drawing: SVG, canvas & generative** | `reference/svg-canvas-and-generative.md` | SVG (paths, morphing, filters), Canvas 2D, generative/particle systems, Lottie & Rive, procedural & hand-drawn aesthetics, when each beats the others | Model the missing concept · Place everything on purpose |
| **Build vs. source: sourcing & generating assets** | `reference/sourcing-and-generating-assets.md` | when to build in code vs. acquire; AI image/video/3D generation; free & paid stock; open icon/SVG/illustration/Lottie/3D-model/font/audio libraries; licensing & commercial rights; reviewing & art-directing generated assets; optimizing weight; composing sourced + coded; commissioning a human | Compensate for weaknesses · Know when not to do it |
| **Performance & budgets** | `reference/performance-and-budgets.md` | 60fps & the frame budget, compositor-only properties, avoiding layout thrash, main-thread vs. GPU, bundle budgets, profiling, mid-range-device reality | Compensate for weaknesses · Concentrate complexity |
| **Responsive & adaptive layout** | `reference/responsive-and-adaptive-layout.md` | engineering the Staging's per-form-factor moments — fluid layout, container queries, fluid type (`clamp`), responsive images & art-direction (`<picture>`/`srcset`), touch vs. pointer media, mobile viewport (`dvh`) & safe areas, per-device weight; re-compose, never shrink | Design for the consumer · Compensate for weaknesses |
| **Accessibility, reduced-motion & fallbacks** | `reference/accessibility-reduced-motion-and-fallbacks.md` | `prefers-reduced-motion`, vestibular safety, focus & keyboard under custom visuals, screen-reader semantics for non-conventional UI, progressive enhancement & honest fallbacks | Design for the consumer · Abstractions must never trap |
| **Sound & haptics** | `reference/sound-and-haptics.md` | Web Audio API, sound design & ambient audio, the Vibration API, when sound/haptics serve the feeling, autoplay & consent, muting & preferences | Design for the consumer · Know when not to do it |

---

## Ask yourself

- Have I read the Vision and named the **one feeling** that must survive — before choosing any tool?
- Do I have a **confirmed Staging** from `stage-the-vision` (the concept, the staged moments, the visual system), or am I about to **invent the art myself** from the feeling — the exact move that fills the vacuum with the model's default taste?
- Am I **engineering the moments and structure the Staging specifies**, or just **reskinning** the same hero-split-plus-cards in new paint? (Genericness lives in the skeleton; new colours on old bones stays generic.)
- Am I about to ship on **my own taste** — "this looks great" — without an outside eye or a comparison to the Staging and the great work it adapts?
- Did I **research the means** for this feeling, or reach for the library/framework I already know? Can I name the candidates I weighed and *why* I rejected them?
- Is my choice fitted to the **constraints** — performance budget, accessibility, target devices, the project's stack (its `HOUSE.md` `layers=`), maintainability — not just to the feeling in isolation?
- For each element the Vision demands, did I ask whether to **build it in code or source it** — and am I about to hand-code figurative/photoreal art an LLM will turn into path-soup?
- For every **sourced or generated asset**: did I verify its **license** (commercial use, attribution, modification), **review it** for artifacts/bias/tone (especially in a sensitive context), **art-direct it to the world**, and **optimize its weight and give it accessible meaning**?
- Have I mapped this technique's **caveats** (jank, layout thrash, reduced-motion, keyboard/screen-reader, mobile/battery, browser support) and compensated *before* building?
- Am I **engineering each moment's per-form-factor staging** — fluid/container-query layout, touch vs. pointer, mobile viewport and weight — *re-composing* per the Staging rather than shrinking one desktop layout onto a phone?
- For each **physical phenomenon** the Staging decomposed (light, depth, material, texture), am I **rendering it faithfully** — coordinated layers under one coherent light model, a shader, or a *sourced real asset* — rather than substituting a **lone primitive** (one gradient, one box-shadow, one flat fill) that will never read as real?
- For each premium effect, am I **simulating the phenomenon** (light shaped by form, real refraction via a displacement map, true occlusion) — or **faking it** with a formless stand-in (a radial glow with no form, "glass" that is only blur + a white overlay, "depth" that is only a drop shadow)? Did I research the real web-native engine for it?
- Does the build deliver the **UX non-negotiables** (`astonishing-to-use`) — **instant & never-hanging** (heavy work off the main thread / async / background, optimistic UI), **instant load** (lazy + correctly-*sized* skeletons, no or short-and-live splash), **smooth transitions everywhere** (View Transitions for routes & shared elements, FLIP for list add/remove/reorder), and **zero abrupt layout shift** (space reserved for async content, the mobile keyboard handled)?
- Does **every interactive element land the outcome the Vision named** — the `(click)` does something real, the gesture selects/sends/persists a trace, the far half reaches the other person, and the real states (empty/first/in-progress/error) are actually built — or did I ship no-op handlers, transient-flag toggles, and canned data behind a finished-looking hero?
- Did I **design the architecture and confirm it** before implementing, rather than wiring it up ad hoc — with imperative libraries wrapped behind a clean seam?
- When feeling and a hard constraint collided, did I **dissolve the tradeoff** with a better technique — or, if truly stuck, preserve the feeling in a gentler form and **surface the tension** instead of silently surrendering?
- Did the Staging's **visual system** land as **tokens** in the design system — or did I paste its palette, type scale and motion values as raw hex/px/ms into component styles, where the next screen can't reach them and a re-theme means editing a thousand files?
- Did I verify the built result **against the feeling**, in the running app, on a real device, with reduced-motion on and a keyboard — not just confirm it renders?
- Did I **look at the actual pixels, magnified**, in the regions that carry the effect — not just confirm it renders, and not trust my own *description* of the output?
- When an artifact appeared, did I **isolate it** (binary-search the layers to find the source) before touching any parameter — or blind-tune a guessed layer and go in circles? Did I **decode the felt complaint** (its look + where it appears) into the responsible layer/math?
- Did I **decompose every phenomenon to equal depth**, give every reflective/lit surface a real **environment** to mirror, and **simulate at the true intensity** (calm is calm; a transition recedes) — rather than over-cooking, or letting one weak element drag the frame down?
- Is any visible signal built from a **periodic function** (a bare sine, even spacing, `sin×sin`) that will read as a regular pattern, when natural irregularity wants **noise** (anisotropic for directional things)?
- Have I hit **diminishing returns** — now risking re-introducing a fixed artifact — and should I lock the good state instead of polishing on?
- Where can I **fan out** the work (research lanes, asset candidates, independent regions, verification lenses) against the Vision — and have I planned the **coherence pass** that converges it back to one feeling? Am I careful *not* to parallelize the parts that must know the whole?

## Red flags

- **Jumping to code** — picking a library and starting to build before reading the Vision or researching the means.
- **Building high-fidelity with no confirmed Staging** — inventing the art (concept, moments, palette/type/layout) yourself from the feeling, the precise gap the model's default taste rushes in to fill.
- **The visual system hardcoded into components** — the Staging's palette, type scale and motion language pasted as raw hex/px/ms into each component's stylesheet instead of landed as **tokens**. The system then exists only in your head, screen two drifts from screen one, and the rebrand nobody has asked for yet is already a four-hundred-file diff.
- **Reskin mistaken for redesign** — answering "still generic" by restyling the same skeleton (cards → blobs → gradients) instead of rearchitecting the composition.
- **Trend-by-reflex, either flavour** — card grids/dashboards *or* blobs/aurora-gradients/glassmorphism/frosted-cards/breathing-pools/hero-plus-two-buttons. "Is this *this* product's, or 2021's?"
- **Overriding an existing identity when one exists** — inventing a louder/more-saturated look than the real one because it "sings." (When there's none, just don't invent one to override.)
- **Self-certified aesthetics** — declaring your own output "stunning/cinematic" and shipping it, with no outside eye, no low-fidelity comparison, no check against the Staging.
- **Pixels never looked at (or never zoomed)** — shipping on "it renders / it type-checks", or on the model's *description* of its own output, with no magnified screenshot of the regions that carry the effect. The model is blind to its own visual artifacts; un-looked-at output is unjudged.
- **Blind-tuning instead of isolating** — chasing an artifact by tweaking parameters of a *guessed* layer instead of binary-searching the layers to find which one produces it. The "going in circles" failure: tuning the wrong layer is zero progress that feels like progress.
- **Over-cooked, not over-faked** — a calm/quiet/secondary phenomenon rendered busy (more octaves, particles, glow, ornament), reading dirty and synthetic. Simulating at too-high an intensity is as fake as a flat stand-in; a transition/ambient element elaborated into a feature is the same error (abusing the signature effect).
- **A periodic function in a signal the eye scans for pattern** — a bare `sin`, evenly-spaced fronts, or `sin × sin` — producing the lattice / ladder / train-rail tells. Regularity reads synthetic; drive natural structure from noise (anisotropic for anything directional), and break residual regularity with a domain warp.
- **One element decomposed deeply while the rest are faked** — the weakest-decomposed phenomenon drags the whole frame to "generated," however good the hero. (And a reflective/lit surface built with no real *environment* to mirror reads generated no matter how good its surface detail.)
- **Reaching for the familiar** — "I'll use X because I always do," with no survey of what this feeling actually needs.
- **The feeling lost in translation** — a drifting, breathing, cinematic Vision shipped as a static page with one fade, because that's what was easy.
- **Caveats discovered late** — reduced-motion, jank on mid-range phones, broken keyboard nav, or autoplay audio found in QA instead of designed for up front.
- **Animating the wrong properties** — width/height/top/left/margin in hot paths (layout thrash) instead of compositor-only transform/opacity.
- **Shrinking instead of re-composing** — cramming the desktop layout onto a phone, breaking the moment on the screen most people use; or hiding essential actions behind `:hover` where there's no cursor; or `100vh` overflowing under mobile browser chrome.
- **A real phenomenon rendered as a lone primitive** — the Staging's decomposed warm light shipped as one flat gradient, depth as one box-shadow, a material as a flat fill — instead of a faithful reconstruction (coordinated layers under one coherent light model, a shader) or a sourced real asset (a photograph of real light). The reason it never reads as real.
- **A premium effect faked with a gradient/blur/overlay instead of simulated** — a glow that is a radial gradient with no form, "glass" that is just blur plus a white overlay (no refraction), "depth" that is just a drop shadow (no occlusion or falloff). The formless approximation the model reaches for by default; simulate the actual phenomenon (light shaped by form, a displacement-map refraction, true occlusion) instead.
- **Build-side UX failures** — a blocked main thread during heavy work (instead of async/background + optimistic UI); a bare spinner or blank for a lazy module instead of a sized skeleton; hard route/state swaps with no transition; content that pops in and shifts the layout (CLS); the mobile keyboard hiding the focused field. (See `astonishing-to-use`'s responsiveness and continuity clusters.)
- **A rest state below the find-floor** — it renders, but at rest the interactive object/hero is so dim it reads as empty or unloaded. The resting frame is the one most people see first; tune resting intensity above the legibility/find-floor, don't defer all light to interaction.
- **A built act that lands nowhere** — a `(click)` wired to a no-op, an embodied gesture that only toggles a transient flag and decays back with nothing selected/sent/persisted, a *far half* the Vision named that the build never delivers, or canned placeholder data standing in for the user's own input. The Vision/Staging named an **outcome**; *building* it — the selection, the send, the persisted trace, what the other person receives, and the real states (empty/first/in-progress/error) — is a realize-side **requirement**, not an optional payoff and never a lab-placeholder to defer. A surface whose acts don't land is a dreamy front with a dead app behind it — the exact "great hero, unpurposeful rest" failure, born in the build.
- **A shipped type error** — `design.ts` that *renders* at runtime but does not type-check; the dev server raises a transient error overlay on rebuild that lands on every version's route and corrupts their shots. Type-clean is not optional — verify the build, never just the render.
- **Beauty bleaches the use** — content or labels rendered over the brightest light/region with no legibility ground (no scrim, no contrast floor), so they're unreadable; engineer an honest contrast ground, never assert it in a comment.
- **A natural phenomenon rendered as hard bands** — e.g. a gradient built from stacked `fillRect` strips that read as venetian-blind seams instead of continuous light; feather/curve it to material truth (the *decompose-to-physical-truth* gate failing in the build).
- **Imperative libraries wired raw** — GSAP/three.js reaching into the framework's internals with no seam, no teardown, running inside the framework's change detection / render loop (on Angular: no `runOutsideAngular`), no SSR guard, leaking on destroy.
- **Hand-coding what should be sourced** — heroic SVG attempts at figurative/photoreal art (a person, a face, a landscape) that come out as grotesque path-soup, instead of generating, licensing, or downloading a proper asset.
- **An unverified or wrong license** on a shipped asset, or a generated image **never reviewed** for artifacts, bias, or tone — a legal and trust landmine, worst of all in a sensitive context (a couples app, a grief app).
- **A sourced asset that betrays the world** — an off-brand stock photo or mismatched illustration that clashes with the Vision's feeling, no better than ugly code.
- **Spectacle that janks** — heavy effects that betray the feeling by stuttering; immersion that costs the user a smooth, usable interface.
- **Silent betrayal or blind harm** — flattening the Vision to what was easy, *or* shipping something that janks/harms because "the Vision said so." Neither is craft.
- **"It renders" mistaken for "it's done"** — never verified against the actual feeling, on real devices, in real conditions.
- **Fan-out with no convergence** — research lanes, asset candidates, or independently-built regions stitched together with no coherence pass, producing a technically-complete patchwork that betrays the one feeling. Or the opposite: parallelizing the parts that define coherence (rhythm, palette, motion language, arc) and getting five worlds in one screen.

---

> **Origin.** This skill is the downstream, *building* member of the experience-design **trio** — it takes a **Vision** (the feeling, from `bespunky-product-ux:envision-the-experience`) and a **Staging** (the bold, web-native art direction, from `bespunky-product-ux:stage-the-vision`) and makes them real, engineering each staged moment soundly. **Feeling → Staging → build**, on one altitude ladder, cleanly separated: the Vision and Staging are the **contracts** (feeling and art), this skill chooses and builds the **internals** (the means). The middle member exists because this pair, used alone, tends to produce generic and then garish results — the builder invents the art from the feeling and certifies its own taste; `stage-the-vision` is the visual architect that invents the bold moments, grounded and judged by an outside eye, that were missing. This skill may render a moment differently than first imagined when constraints demand (and surfaces the tension), but never abandons the feeling, never invents the Staging itself, and never self-certifies the result.

> **Related.** A direct expression of `bespunky-engineering:architect-mentality` — *build for the goal, not the brief* (honor the feeling, not the literal widget), *compensate for your materials' weaknesses* (map each technique's footguns and absorb them), *define the seam* (wrap imperative libraries cleanly), *refuse false tradeoffs* (immersive *and* sound), *concentrate complexity* (the hard rendering paid for once, edges kept simple), *know when not to* (the quiet means is sometimes the truest), *go the extra mile* (research the right means, don't snatch the familiar one). Governed by `bespunky-engineering:architecture-first` — design the seam and confirm before implementing. Leans on `bespunky-engineering:software-design` (decoupling, contracts) and `bespunky-engineering:nx-monorepo-and-dx` (where the experience code lives); when the project wears Angular, `bespunky-angular:angular-architecture` and `bespunky-angular:angular-native-wrappers` (wrapping GSAP/three.js/imperative APIs in idiomatic Angular). The Staging's **visual system becomes code** through `bespunky-design-system:design-system-first` (tokens are the single source of visual truth — the palette, type, spacing and motion language land there *before* any moment is built) and `bespunky-design-system:design-tokens-and-theming` (how they're layered, themed, and consumed). Verify the result in the running app with the `browser-automation` plugin / preview tools.
