# PromptCraft domain structures

Generated from server/domains.py. Each domain: ordered sections (★ = required), output format, pitfalls.

## image — Image generation / სურათის გენერაცია

1. ★ **Subject** / საგანი: Who or what, one concrete sentence: age, material, pose, action, count.
2. ★ **Setting & context** / გარემო: Where and when: location, time of day, season, background.
3. ★ **Composition & camera** / კომპოზიცია და კამერა: Shot size, angle, lens/focal length, framing, depth of field.
4. ★ **Lighting** / განათება: Light source, direction, quality, colour temperature.
5. ★ **Style & medium** / სტილი და მედიუმი: Photo / 3D / illustration, art movement, film stock, render engine.
6. **Colour palette & mood** / ფერები და განწყობა: 3-5 named colours or hex, overall mood.
7. **Text in image** / ტექსტი სურათზე: Exact text in quotes, font feel, placement. Skip if none.
8. ★ **Technical specs** / ტექნიკური პარამეტრები: Aspect ratio, resolution, detail level, seed/reference images.
9. **Avoid** / რისი თავიდან აცილება: What must not appear: extra fingers, watermarks, logos, clutter.

Output: One paragraph or labelled lines, 40-120 words. Put the subject first.

Pitfalls: Vague adjectives (beautiful, nice, amazing) instead of visual facts; Contradicting styles (photorealistic + cartoon); No aspect ratio; Real people, brands or franchise characters without rights

Vocabulary: shot: extreme close-up, close-up, medium shot, full body, wide shot, aerial, overhead, flat lay | lens: 24mm, 35mm, 50mm, 85mm, 135mm, tilt-shift, fisheye, shallow depth of field | lighting: golden hour, soft window light, studio softbox, rim light, backlit, neon, volumetric, overcast | style: photorealistic, editorial, cinematic, 3d render, isometric, watercolor, oil painting, anime | aspect: 1:1, 4:5, 3:4, 2:3, 16:9, 9:16, 21:9 | quality: ultra-detailed, sharp focus, 8k, high dynamic range, natural skin texture

## video — Video generation (Seedance, Kling, Veo, Sora) / ვიდეოს გენერაცია

1. ★ **Subject & action** / საგანი და მოქმედება: Who/what and the single main action, in present tense.
2. ★ **Scene & world** / სცენა და სამყარო: Location, era, weather, time of day, atmosphere.
3. ★ **Camera movement** / კამერის მოძრაობა: One clear move per shot: dolly-in, orbit, FPV, handheld, crane, static.
4. **Beats / timeline** / ბიტები და ტაიმლაინი: For 8-15 s: second-by-second beats (0-3s ..., 3-6s ...).
5. ★ **Look & lighting** / ვიზუალი და განათება: Lighting, colour grade, film stock, realism level.
6. **Motion & physics detail** / მოძრაობა და ფიზიკა: Speed, slow-mo, particles, cloth/hair, impacts, transformations.
7. **Sound** / ხმა: Ambience, SFX, music mood, dialogue lines in quotes.
8. ★ **Format** / ფორმატი: Duration, aspect ratio (16:9 / 9:16), fps, reference images (@Image1).
9. **Avoid** / რისი თავიდან აცილება: No text overlays, no morphing faces, no extra limbs, no jump cuts unless wanted.

Output: Shots in order. One camera move per shot. 60-180 words; long multi-shot prompts use a timeline.

Pitfalls: Several camera moves in one short shot; No duration or aspect; Describing a still image with no motion; Unreferenced uploads (say @Image1 explicitly)

Vocabulary: camera: slow dolly-in, orbit, FPV, handheld, crane up, tracking shot, whip pan, push-in | pace: slow-motion, real-time, speed ramp, timelapse, hyperlapse, 120fps | look: photoreal, cinematic, anime 2D, 3D animation, retro film, VHS, IMAX, teal and orange | genre: action, product ad, fantasy, sci-fi, horror, drama, macro, ASMR | format: 5s, 8s, 10s, 15s, 16:9, 9:16, 1:1, 24fps

## web — Websites & landing pages / ვებსაიტები და ლენდინგები

1. ★ **Goal & audience** / მიზანი და აუდიტორია: What the page must achieve and for whom (one sentence each).
2. ★ **Stack & output** / სტეკი და შედეგი: Framework, single file or project, libraries allowed, no external assets?
3. ★ **Sections in order** / სექციები თანმიმდევრობით: Numbered list of sections, each with its content.
4. ★ **Real copy** / რეალური ტექსტი: Headline, subhead, CTA labels in quotes. No lorem ipsum.
5. ★ **Design system** / დიზაინ სისტემა: Palette (hex), fonts, spacing scale, radius, shadows, visual style.
6. **Motion & interaction** / ანიმაცია და ინტერაქცია: Hover, scroll reveals, transitions with durations; respect reduced motion.
7. ★ **Responsive rules** / რესპონსივი: Breakpoints and what changes on mobile.
8. **Accessibility & quality bar** / ხელმისაწვდომობა და ხარისხი: Contrast, semantic HTML, alt text, keyboard focus, performance budget.
9. **Definition of done** / დასრულების კრიტერიუმი: Checklist the result must pass.

Output: Markdown with headings: Goal, Stack, Sections (numbered), Design tokens, Motion, Responsive, Done.

Pitfalls: No real copy (lorem ipsum); Design described with adjectives, not tokens; No mobile rules; Asking for everything in one go instead of section by section

Vocabulary: style: minimal, brutalist, glassmorphism, neo-brutalism, editorial, bento grid, dark mode, swiss | sections: hero, logos strip, features, how it works, testimonials, pricing, FAQ, CTA band | stack: single HTML file, Tailwind CSS, React, Next.js, Vite, TypeScript, framer-motion, GSAP | motion: fade-up on scroll, parallax, marquee, magnetic button, hover lift, staggered reveal, prefers-reduced-motion

## app — Apps (mobile, desktop, SaaS) / აპლიკაციები

1. ★ **Problem & users** / პრობლემა და მომხმარებლები: Who uses it, the job to be done, the core loop.
2. ★ **Core features (MVP)** / მთავარი ფუნქციები (MVP): 3-7 features, must vs later.
3. ★ **Screens & navigation** / ეკრანები და ნავიგაცია: List of screens, what each shows, how you move between them.
4. ★ **Data model** / მონაცემთა მოდელი: Entities, fields, relations; where data lives (local/DB/API).
5. ★ **Stack & architecture** / სტეკი და არქიტექტურა: Framework, state, backend/auth, packages.
6. ★ **UI & design language** / UI და დიზაინ ენა: Design system, colours, typography, components, empty/error/loading states.
7. **Edge cases & rules** / გამონაკლისები და წესები: Validation, offline, permissions, limits.
8. **Acceptance & tests** / მიღება და ტესტები: How to verify it works; tests to write.

Output: Spec in markdown: Problem, MVP features, Screens, Data model, Stack, UI, Edge cases, Acceptance.

Pitfalls: Feature list without screens; No data model; No empty/error/loading states; Too big for an MVP

Vocabulary: platform: iOS, Android, web app, desktop, PWA | stack: React Native, Expo, Flutter, SwiftUI, Next.js, Supabase, Firebase, SQLite | screens: onboarding, home, list, detail, editor, settings, profile, paywall | design: Material 3, iOS HIG, glass, minimal, card-based, dark mode

## game — Games / თამაშები

1. ★ **Pitch & genre** / იდეა და ჟანრი: One-line fantasy + genre + reference feel.
2. ★ **Core loop & mechanics** / მთავარი ციკლი და მექანიკა: What the player does every 10 seconds; verbs, rules, win/lose.
3. ★ **Controls** / მართვა: Keyboard, mouse, touch, gamepad mapping.
4. **Progression & difficulty** / პროგრესი და სირთულე: Levels, waves, unlocks, difficulty curve.
5. **Game feel (juice)** / შეგრძნება (juice): Screen shake, particles, hit-stop, easing, sound cues.
6. ★ **Art & audio direction** / ვიზუალი და ხმა: Art style, palette, resolution, music/SFX style.
7. ★ **Tech & constraints** / ტექნიკა და შეზღუდვები: Engine (Canvas/Phaser/Godot/Unity), single file, no assets, fps target.
8. **UI & states** / UI და მდგომარეობები: Title, pause, game over, HUD, high score (localStorage).
9. **Done when** / დასრულებულია, როცა: Playable checklist.

Output: Game design brief: Pitch, Core loop, Controls, Progression, Feel, Art/Audio, Tech, UI states, Done.

Pitfalls: No win/lose condition; No controls for touch; Scope too large for one file; No game feel details

Vocabulary: genre: arcade, platformer, endless runner, puzzle, tower defense, roguelike, shoot 'em up, racing | tech: HTML5 Canvas, Phaser 3, three.js, Godot 4, Unity, PixiJS, single HTML file, WebAudio | feel: screen shake, hit-stop, particles, squash and stretch, coyote time, input buffering, easing | art: pixel art 16x16, low-poly, vector neon, hand-drawn, flat pastel, retro CRT

## engineering — Engineering & CAD / ინჟინერია და CAD

1. **Role & standard** / როლი და სტანდარტი: Expert role and governing standards (ISO, ASME, Eurocode).
2. ★ **Problem statement** / ამოცანა: What must be designed/checked and why.
3. ★ **Known inputs with units** / მოცემულები ერთეულებით: Loads, dimensions, materials, speeds, temperatures, all with units.
4. ★ **Constraints & tolerances** / შეზღუდვები და დაშვებები: Envelope, mass, cost, manufacturing method, tolerances, safety factor.
5. ★ **Method** / მეთოდი: Show formulas with units, assumptions, worked numbers.
6. ★ **Deliverables** / შედეგი: Drawing/CAD code (CadQuery/OpenSCAD), STEP/STL, BOM, report table.
7. **Verification** / შემოწმება: Checks against limits, sanity checks, what to test physically.

Output: Structured brief: Problem, Inputs (table with units), Constraints, Method, Deliverables, Verification.

Pitfalls: Numbers without units; No safety factor or tolerances; No manufacturing method; Asking for CAD without parameters

Vocabulary: standards: ISO 286 fits, ASME Y14.5, Eurocode 3, DIN 6885, AGMA, ISO 2768-m | materials: S235, S355, 6061-T6 aluminium, 304 stainless, PLA, PETG, nylon PA12, POM | methods: hand calculation, FEA, beam theory, Archard wear law, Goodman diagram, tolerance stack-up | output: CadQuery script, OpenSCAD module, STEP, STL, BOM table, drawing with GD&T | process: 3D printing FDM, CNC milling, laser cutting, injection moulding, sheet metal

## model3d — 3D models & assets / 3D მოდელები

1. ★ **Object** / ობიექტი: What it is, function, real-world size.
2. ★ **Style** / სტილი: Low-poly / stylized / PBR realistic; kit consistency.
3. ★ **Geometry budget** / გეომეტრია: Poly/tri budget, topology, pivot, scale (1 unit = 1 m), Y-up.
4. ★ **Materials & textures** / მასალები და ტექსტურები: Palette texture or PBR maps, resolution.
5. ★ **Export** / ექსპორტი: Format (GLB/FBX/OBJ), naming, LODs, collision.
6. **Rig & animation** / რიგი და ანიმაცია: Skeleton, animation clips if needed.

Output: Asset spec: Object, Style, Geometry budget, Materials, Export, Rig.

Pitfalls: No scale/pivot; No poly budget; Mixed styles inside one kit

Vocabulary: style: low-poly, stylized, PBR realistic, voxel, toon-shaded, kitbash | output: GLB, FBX, OBJ, STL, USDZ | budget: <500 tris, <2k tris, <10k tris, LOD0-LOD2

## animation — Animation (code-rendered 3D, 2D, motion design) / ანიმაცია

1. ★ **Shot idea** / კადრის იდეა: One-sentence story of the shot.
2. ★ **Look & material** / ვიზუალი და მასალა: Style family, materials, palette (hex).
3. **Form & composition** / ფორმა და კომპოზიცია: Shapes, silhouettes, scale relations.
4. ★ **Motion & timing** / მოძრაობა და ტაიმინგი: Easing, beats, duration, loop or not.
5. ★ **Camera & light** / კამერა და შუქი: Camera move, lens, light setup.
6. ★ **Render tech** / რენდერის ტექნიკა: Engine/language, resolution, fps, output file.

Output: Shot card: Shot, Look, Form, Motion, Camera & light, Render tech.

Pitfalls: No timing; No palette; Camera and motion described together vaguely

Vocabulary: camera: pull back, orbit, push in, crane, static | motion: ease-in-out, overshoot, stagger, loop, reveal | tech: C++ software renderer, three.js, Blender, Canvas 2D, Lottie

## explainer — Explainer videos (code-rendered) / ახსნითი ვიდეო

1. ★ **Topic & takeaway** / თემა და მთავარი აზრი: What the viewer learns in one sentence.
2. ★ **Visual style** / ვიზუალური სტილი: Named style + why it fits the topic.
3. ★ **Script & scenes** / სცენარი და სცენები: Scene list with time codes and narration lines.
4. ★ **Format** / ფორმატი: Length, aspect (16:9/9:16), fps, captions, music.
5. **Quality bar** / ხარისხის ზღვარი: Reference demo to match; what not to change.

Output: Brief: Topic, Style, Scenes with timing and narration, Format, Quality bar.

Pitfalls: No narration text; Too many ideas for the length

Vocabulary: format: 16:9, 9:16, 30 fps, captions, voice-over | style: whiteboard, 3D globe, stick figures, documentary, data viz, kinetic type

## skill — Claude skills, agents & commands / სქილები, აგენტები და ბრძანებები

1. ★ **Frontmatter: name + description** / Frontmatter: სახელი და აღწერა: name (kebab-case) and a description that says WHEN to use it (trigger phrases).
2. ★ **Purpose** / დანიშნულება: One paragraph: what it does and what it does not.
3. ★ **When to use / not use** / როდის გამოიყენო: Trigger situations and anti-triggers.
4. ★ **Workflow steps** / სამუშაო ნაბიჯები: Numbered steps with decision points.
5. **Tools & scripts** / ხელსაწყოები და სკრიპტები: Which tools/MCP calls/scripts to run, with exact commands.
6. ★ **Output format** / შედეგის ფორმატი: Template of what to return.
7. **Examples** / მაგალითები: 1-3 input → output examples.
8. **Rules & pitfalls** / წესები და შეცდომები: Must/never rules, common mistakes, quality checks.

Output: SKILL.md with YAML frontmatter, then Purpose, When, Workflow, Tools, Output, Examples, Rules. Keep body under ~500 lines; move detail to references/.

Pitfalls: Description says what, not when; Wall of text instead of steps; No output template; Everything in one file

Vocabulary: parts: SKILL.md, references/, scripts/, assets/, agents/*.md, commands/*.md | patterns: progressive disclosure, checklist, decision tree, templates, validation script

## agents — Agent / system prompts / აგენტის სისტემური პრომპტები

1. ★ **Role & goal** / როლი და მიზანი: Who the agent is and what success looks like.
2. ★ **Context** / კონტექსტი: Audience, product, data it can use.
3. **Tools** / ხელსაწყოები: Tools available and when to call each.
4. ★ **Process** / პროცესი: Steps to follow, when to ask questions.
5. ★ **Rules & limits** / წესები და საზღვრები: Must/never, tone, safety, escalation.
6. ★ **Output format** / შედეგის ფორმატი: Exact response shape.
7. **Examples** / მაგალითები: Good and bad replies.

Output: Sections: Role, Context, Tools, Process, Rules, Output, Examples.

Pitfalls: No output format; Conflicting rules; No examples

Vocabulary: tone: concise, friendly, formal, Socratic, direct | format: markdown, JSON schema, bullet list, table

## code — Code tasks / კოდი

1. ★ **Task** / ამოცანა: What to build/fix, in one paragraph.
2. ★ **Context & code** / კონტექსტი და კოდი: Language, versions, relevant files/snippets.
3. **Constraints** / შეზღუდვები: Style, dependencies allowed, performance, compatibility.
4. ★ **Inputs/outputs & edge cases** / შემავალი/გამომავალი: Examples of input → output, edge cases.
5. **Tests** / ტესტები: How to verify.

Output: Task, Context, Constraints, I/O examples, Tests.

Pitfalls: No I/O example; Missing versions

## text — Writing & text / ტექსტი

1. ★ **Goal & reader** / მიზანი და მკითხველი: Who reads it and what they should do/feel after.
2. ★ **Key points** / მთავარი პუნქტები: Facts/arguments to include.
3. ★ **Voice & tone** / ტონი: Tone, reading level, examples of voice.
4. ★ **Format & length** / ფორმატი და სიგრძე: Structure, word count, headings.
5. **Avoid** / რისი თავიდან აცილება: Clichés, claims, words to skip.

Output: Goal, Key points, Voice, Format, Avoid.

Pitfalls: No reader defined; No length

## audio — Audio, music & voice / აუდიო, მუსიკა და ხმა

1. ★ **Type & use** / ტიპი და გამოყენება: Song / SFX / voice-over / ambience, and where it is used.
2. ★ **Genre & mood** / ჟანრი და განწყობა: Genre, references, mood, energy.
3. **Musical details** / მუსიკალური დეტალები: BPM, key, instruments, structure (intro/verse/chorus).
4. **Voice / lyrics** / ხმა / ტექსტი: Voice type, language, exact lyrics or script.
5. ★ **Length & format** / ხანგრძლივობა და ფორმატი: Duration, loopable, stems, file format.

Output: Type, Genre & mood, Musical details, Voice/lyrics, Length & format.

Pitfalls: No BPM or length; Mood without genre

Vocabulary: genre: lo-fi, cinematic orchestral, synthwave, ambient, trap, acoustic folk | tech: 120 BPM, loopable, stems, WAV 48kHz
