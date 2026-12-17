"""PromptCraft domain schemas: the "ideal structure" for every kind of prompt.

Each domain lists ordered sections (what a strong prompt contains), the vocabulary
groups mined from the database, and lint rules. The engine combines these with
real examples from the database to produce blueprints.
"""

S = lambda key, en, ka, guide, required=True, cues="": dict(key=key, en=en, ka=ka, guide=guide, required=required, cues=cues)

DOMAINS = {
    "image": dict(
        en="Image generation", ka="სურათის გენერაცია",
        detect="image photo picture poster portrait illustration render logo icon wallpaper thumbnail banner sticker midjourney nano banana gpt-image flux სურათ ფოტო პოსტერ ილუსტრაც ლოგო პორტრეტ ბანერ",
        sections=[
            S("subject", "Subject", "საგანი", "Who or what, one concrete sentence: age, material, pose, action, count.", True, r"\b(a|an|the)\b|subject"),
            S("setting", "Setting & context", "გარემო", "Where and when: location, time of day, season, background.", True, r"background|setting|in a |at the |environment|scene"),
            S("composition", "Composition & camera", "კომპოზიცია და კამერა", "Shot size, angle, lens/focal length, framing, depth of field.", True, r"shot|angle|lens|mm\b|close-up|wide|framing|composition|overhead|eye-level|depth of field|bokeh"),
            S("lighting", "Lighting", "განათება", "Light source, direction, quality, colour temperature.", True, r"light|lighting|shadow|golden hour|rim|softbox|backlit|neon|glow"),
            S("style", "Style & medium", "სტილი და მედიუმი", "Photo / 3D / illustration, art movement, film stock, render engine.", True, r"style|photo|photograph|illustration|render|cinematic|editorial|watercolor|3d|anime|film"),
            S("palette", "Colour palette & mood", "ფერები და განწყობა", "3-5 named colours or hex, overall mood.", False, r"colou?r|palette|#[0-9a-f]{3,6}|tones?|mood|muted|vibrant|pastel"),
            S("text", "Text in image", "ტექსტი სურათზე", "Exact text in quotes, font feel, placement. Skip if none.", False, r"text|title|headline|typography|font|\"[^\"]+\""),
            S("tech", "Technical specs", "ტექნიკური პარამეტრები", "Aspect ratio, resolution, detail level, seed/reference images.", True, r"aspect|ratio|\b\d+:\d+\b|--ar|resolution|4k|8k|hd|detailed|sharp"),
            S("negative", "Avoid", "რისი თავიდან აცილება", "What must not appear: extra fingers, watermarks, logos, clutter.", False, r"avoid|no |without|don't|do not|negative"),
        ],
        vocab=dict(
            shot=["extreme close-up", "close-up", "medium shot", "full body", "wide shot", "aerial", "overhead", "flat lay", "macro", "low angle", "eye-level", "dutch angle"],
            lens=["24mm", "35mm", "50mm", "85mm", "135mm", "tilt-shift", "fisheye", "shallow depth of field", "bokeh"],
            lighting=["golden hour", "soft window light", "studio softbox", "rim light", "backlit", "neon", "volumetric", "overcast", "hard flash", "candlelight", "cinematic lighting"],
            style=["photorealistic", "editorial", "cinematic", "3d render", "isometric", "watercolor", "oil painting", "anime", "pixel art", "minimalist", "vintage film", "kodak portra", "studio ghibli-like"],
            aspect=["1:1", "4:5", "3:4", "2:3", "16:9", "9:16", "21:9"],
            quality=["ultra-detailed", "sharp focus", "8k", "high dynamic range", "natural skin texture"],
        ),
        output="One paragraph or labelled lines, 40-120 words. Put the subject first.",
        pitfalls=["Vague adjectives (beautiful, nice, amazing) instead of visual facts", "Contradicting styles (photorealistic + cartoon)", "No aspect ratio", "Real people, brands or franchise characters without rights"],
    ),
    "video": dict(
        en="Video generation (Seedance, Kling, Veo, Sora)", ka="ვიდეოს გენერაცია",
        detect="video clip film shot scene cinematic seedance kling veo sora runway reel tiktok short commercial ad trailer camera move ვიდეო კლიპ კადრ ფილმ რეკლამ რილს",
        sections=[
            S("subject", "Subject & action", "საგანი და მოქმედება", "Who/what and the single main action, in present tense.", True, r"\b(walks|runs|turns|moves|flies|dances|opens|falls|rises|is|are)\b"),
            S("scene", "Scene & world", "სცენა და სამყარო", "Location, era, weather, time of day, atmosphere.", True, r"in a |at |street|room|forest|city|night|day|rain|fog|sky"),
            S("camera", "Camera movement", "კამერის მოძრაობა", "One clear move per shot: dolly-in, orbit, FPV, handheld, crane, static.", True, r"camera|dolly|orbit|pan|tilt|tracking|handheld|fpv|crane|zoom|push|pull|drone|static"),
            S("timeline", "Beats / timeline", "ბიტები და ტაიმლაინი", "For 8-15 s: second-by-second beats (0-3s ..., 3-6s ...).", False, r"\d+\s*-\s*\d+\s*s|second|then|finally|beat|shot \d|cut to"),
            S("look", "Look & lighting", "ვიზუალი და განათება", "Lighting, colour grade, film stock, realism level.", True, r"light|grade|tone|cinematic|photoreal|anime|film|35mm|color"),
            S("physics", "Motion & physics detail", "მოძრაობა და ფიზიკა", "Speed, slow-mo, particles, cloth/hair, impacts, transformations.", False, r"slow.?mo|speed|particles|debris|dust|splash|wind|physics|shockwave"),
            S("audio", "Sound", "ხმა", "Ambience, SFX, music mood, dialogue lines in quotes.", False, r"sound|audio|music|sfx|voice|dialogue|says|whisper|silence"),
            S("tech", "Format", "ფორმატი", "Duration, aspect ratio (16:9 / 9:16), fps, reference images (@Image1).", True, r"\b\d+\s*s(ec)?\b|seconds|16:9|9:16|1:1|fps|@image|duration"),
            S("negative", "Avoid", "რისი თავიდან აცილება", "No text overlays, no morphing faces, no extra limbs, no jump cuts unless wanted.", False, r"avoid|no |without|don't"),
        ],
        vocab=dict(
            camera=["slow dolly-in", "orbit", "FPV", "handheld", "crane up", "tracking shot", "whip pan", "push-in", "pull-back reveal", "drone shot", "static locked-off", "POV", "bullet-time 360"],
            pace=["slow-motion", "real-time", "speed ramp", "timelapse", "hyperlapse", "120fps"],
            look=["photoreal", "cinematic", "anime 2D", "3D animation", "retro film", "VHS", "IMAX", "teal and orange", "desaturated", "high contrast"],
            genre=["action", "product ad", "fantasy", "sci-fi", "horror", "drama", "macro", "ASMR", "travel vlog", "music video", "transformation"],
            format=["5s", "8s", "10s", "15s", "16:9", "9:16", "1:1", "24fps"],
        ),
        output="Shots in order. One camera move per shot. 60-180 words; long multi-shot prompts use a timeline.",
        pitfalls=["Several camera moves in one short shot", "No duration or aspect", "Describing a still image with no motion", "Unreferenced uploads (say @Image1 explicitly)"],
    ),
    "web": dict(
        en="Websites & landing pages", ka="ვებსაიტები და ლენდინგები",
        detect="website landing page site hero section homepage portfolio blog pricing page navbar footer html css tailwind react next.js web ui საიტ ვებ ლენდინგ გვერდ სექცი",
        sections=[
            S("goal", "Goal & audience", "მიზანი და აუდიტორია", "What the page must achieve and for whom (one sentence each).", True, r"goal|audience|for |users?|customers?|visitors?|purpose"),
            S("stack", "Stack & output", "სტეკი და შედეგი", "Framework, single file or project, libraries allowed, no external assets?", True, r"html|css|tailwind|react|next|vue|svelte|vite|single file|typescript|stack"),
            S("structure", "Sections in order", "სექციები თანმიმდევრობით", "Numbered list of sections, each with its content.", True, r"^\s*(\d+[.)]|-|\*)\s|section|hero|footer|navbar|faq|pricing|testimonial"),
            S("content", "Real copy", "რეალური ტექსტი", "Headline, subhead, CTA labels in quotes. No lorem ipsum.", True, r"headline|\"[^\"]{6,}\"|cta|button|copy|title"),
            S("design", "Design system", "დიზაინ სისტემა", "Palette (hex), fonts, spacing scale, radius, shadows, visual style.", True, r"#[0-9a-f]{3,6}|font|typeface|palette|radius|spacing|grid|style|colou?r"),
            S("motion", "Motion & interaction", "ანიმაცია და ინტერაქცია", "Hover, scroll reveals, transitions with durations; respect reduced motion.", False, r"hover|animation|transition|scroll|motion|ms\b|reduced"),
            S("responsive", "Responsive rules", "რესპონსივი", "Breakpoints and what changes on mobile.", True, r"mobile|responsive|breakpoint|px\)|≥|<=|>=|tablet|desktop"),
            S("a11y", "Accessibility & quality bar", "ხელმისაწვდომობა და ხარისხი", "Contrast, semantic HTML, alt text, keyboard focus, performance budget.", False, r"accessib|a11y|aria|contrast|semantic|alt text|focus|lighthouse|performance"),
            S("done", "Definition of done", "დასრულების კრიტერიუმი", "Checklist the result must pass.", False, r"done|must|checklist|acceptance|ensure|verify"),
        ],
        vocab=dict(
            style=["minimal", "brutalist", "glassmorphism", "neo-brutalism", "editorial", "bento grid", "dark mode", "swiss", "retro", "luxury", "playful", "corporate"],
            sections=["hero", "logos strip", "features", "how it works", "testimonials", "pricing", "FAQ", "CTA band", "footer", "gallery", "stats", "team", "contact form"],
            stack=["single HTML file", "Tailwind CSS", "React", "Next.js", "Vite", "TypeScript", "framer-motion", "GSAP", "three.js", "shadcn/ui"],
            motion=["fade-up on scroll", "parallax", "marquee", "magnetic button", "hover lift", "staggered reveal", "prefers-reduced-motion"],
        ),
        output="Markdown with headings: Goal, Stack, Sections (numbered), Design tokens, Motion, Responsive, Done.",
        pitfalls=["No real copy (lorem ipsum)", "Design described with adjectives, not tokens", "No mobile rules", "Asking for everything in one go instead of section by section"],
    ),
    "app": dict(
        en="Apps (mobile, desktop, SaaS)", ka="აპლიკაციები",
        detect="app application mobile ios android saas dashboard screen onboarding flutter swiftui react native crud admin panel აპ აპლიკაც მობილურ დეშბორდ ეკრან",
        sections=[
            S("problem", "Problem & users", "პრობლემა და მომხმარებლები", "Who uses it, the job to be done, the core loop.", True, r"users?|problem|job|need|who|persona"),
            S("features", "Core features (MVP)", "მთავარი ფუნქციები (MVP)", "3-7 features, must vs later.", True, r"feature|mvp|must|should|user can|allow"),
            S("screens", "Screens & navigation", "ეკრანები და ნავიგაცია", "List of screens, what each shows, how you move between them.", True, r"screen|page|tab|navigation|modal|view|route"),
            S("data", "Data model", "მონაცემთა მოდელი", "Entities, fields, relations; where data lives (local/DB/API).", True, r"data|model|entity|table|schema|field|database|storage|api|localstorage"),
            S("stack", "Stack & architecture", "სტეკი და არქიტექტურა", "Framework, state, backend/auth, packages.", True, r"react|flutter|swift|kotlin|expo|next|supabase|firebase|node|stack|framework"),
            S("ui", "UI & design language", "UI და დიზაინ ენა", "Design system, colours, typography, components, empty/error/loading states.", True, r"design|colou?r|font|component|empty state|loading|error state|dark mode|ui"),
            S("edge", "Edge cases & rules", "გამონაკლისები და წესები", "Validation, offline, permissions, limits.", False, r"edge|validation|offline|error|permission|limit|empty"),
            S("done", "Acceptance & tests", "მიღება და ტესტები", "How to verify it works; tests to write.", False, r"test|acceptance|verify|done|criteria"),
        ],
        vocab=dict(
            platform=["iOS", "Android", "web app", "desktop", "PWA"],
            stack=["React Native", "Expo", "Flutter", "SwiftUI", "Next.js", "Supabase", "Firebase", "SQLite", "Tailwind", "Zustand"],
            screens=["onboarding", "home", "list", "detail", "editor", "settings", "profile", "paywall", "search", "notifications"],
            design=["Material 3", "iOS HIG", "glass", "minimal", "card-based", "dark mode"],
        ),
        output="Spec in markdown: Problem, MVP features, Screens, Data model, Stack, UI, Edge cases, Acceptance.",
        pitfalls=["Feature list without screens", "No data model", "No empty/error/loading states", "Too big for an MVP"],
    ),
    "game": dict(
        en="Games", ka="თამაშები",
        detect="game play player level score enemy platformer puzzle shooter rpg arcade canvas phaser unity godot playable mechanic თამაშ მოთამაშ დონე",
        sections=[
            S("pitch", "Pitch & genre", "იდეა და ჟანრი", "One-line fantasy + genre + reference feel.", True, r"game|genre|you play|player|platformer|puzzle|shooter|rpg|arcade"),
            S("loop", "Core loop & mechanics", "მთავარი ციკლი და მექანიკა", "What the player does every 10 seconds; verbs, rules, win/lose.", True, r"loop|mechanic|jump|shoot|collect|score|win|lose|lives|rule"),
            S("controls", "Controls", "მართვა", "Keyboard, mouse, touch, gamepad mapping.", True, r"control|keyboard|arrow|wasd|touch|tap|swipe|mouse|gamepad"),
            S("progression", "Progression & difficulty", "პროგრესი და სირთულე", "Levels, waves, unlocks, difficulty curve.", False, r"level|wave|difficulty|unlock|progress|boss|stage"),
            S("feel", "Game feel (juice)", "შეგრძნება (juice)", "Screen shake, particles, hit-stop, easing, sound cues.", False, r"shake|particle|juice|feedback|easing|tween|hit|sfx|sound"),
            S("art", "Art & audio direction", "ვიზუალი და ხმა", "Art style, palette, resolution, music/SFX style.", True, r"art|pixel|sprite|palette|style|music|sound|colou?r"),
            S("tech", "Tech & constraints", "ტექნიკა და შეზღუდვები", "Engine (Canvas/Phaser/Godot/Unity), single file, no assets, fps target.", True, r"canvas|phaser|unity|godot|three|html|single file|engine|fps|webgl"),
            S("ui", "UI & states", "UI და მდგომარეობები", "Title, pause, game over, HUD, high score (localStorage).", False, r"menu|title|pause|game over|hud|high ?score|localstorage"),
            S("done", "Done when", "დასრულებულია, როცა", "Playable checklist.", False, r"done|must|ensure|playable|test"),
        ],
        vocab=dict(
            genre=["arcade", "platformer", "endless runner", "puzzle", "tower defense", "roguelike", "shoot 'em up", "racing", "idle", "match-3", "metroidvania", "survival"],
            tech=["HTML5 Canvas", "Phaser 3", "three.js", "Godot 4", "Unity", "PixiJS", "single HTML file", "WebAudio"],
            feel=["screen shake", "hit-stop", "particles", "squash and stretch", "coyote time", "input buffering", "easing"],
            art=["pixel art 16x16", "low-poly", "vector neon", "hand-drawn", "flat pastel", "retro CRT"],
        ),
        output="Game design brief: Pitch, Core loop, Controls, Progression, Feel, Art/Audio, Tech, UI states, Done.",
        pitfalls=["No win/lose condition", "No controls for touch", "Scope too large for one file", "No game feel details"],
    ),
    "engineering": dict(
        en="Engineering & CAD", ka="ინჟინერია და CAD",
        detect="engineering cad mechanical part gear bearing shaft beam load stress fea cadquery openscad step stl tolerance bracket material circuit pcb robot ინჟინერ დეტალ კონსტრუქც დატვირთვ მასალ",
        sections=[
            S("role", "Role & standard", "როლი და სტანდარტი", "Expert role and governing standards (ISO, ASME, Eurocode).", False, r"engineer|expert|iso|asme|din|en \d|eurocode|astm|standard"),
            S("problem", "Problem statement", "ამოცანა", "What must be designed/checked and why.", True, r"design|calculate|check|size|select|problem|need"),
            S("inputs", "Known inputs with units", "მოცემულები ერთეულებით", "Loads, dimensions, materials, speeds, temperatures, all with units.", True, r"\b\d+(\.\d+)?\s?(mm|cm|m|kn|n|mpa|gpa|kg|rpm|°c|kw|nm|bar)\b|load|dimension|material"),
            S("constraints", "Constraints & tolerances", "შეზღუდვები და დაშვებები", "Envelope, mass, cost, manufacturing method, tolerances, safety factor.", True, r"tolerance|safety factor|constraint|max|min|limit|envelope|fit|h7|clearance"),
            S("method", "Method", "მეთოდი", "Show formulas with units, assumptions, worked numbers.", True, r"formula|equation|assum|show|step|calculate|method"),
            S("output", "Deliverables", "შედეგი", "Drawing/CAD code (CadQuery/OpenSCAD), STEP/STL, BOM, report table.", True, r"cadquery|openscad|step|stl|drawing|bom|table|report|code|output"),
            S("verify", "Verification", "შემოწმება", "Checks against limits, sanity checks, what to test physically.", False, r"verify|check|validate|test|limit|margin"),
        ],
        vocab=dict(
            standards=["ISO 286 fits", "ASME Y14.5", "Eurocode 3", "DIN 6885", "AGMA", "ISO 2768-m"],
            materials=["S235", "S355", "6061-T6 aluminium", "304 stainless", "PLA", "PETG", "nylon PA12", "POM"],
            methods=["hand calculation", "FEA", "beam theory", "Archard wear law", "Goodman diagram", "tolerance stack-up"],
            output=["CadQuery script", "OpenSCAD module", "STEP", "STL", "BOM table", "drawing with GD&T"],
            process=["3D printing FDM", "CNC milling", "laser cutting", "injection moulding", "sheet metal"],
        ),
        output="Structured brief: Problem, Inputs (table with units), Constraints, Method, Deliverables, Verification.",
        pitfalls=["Numbers without units", "No safety factor or tolerances", "No manufacturing method", "Asking for CAD without parameters"],
    ),
    "model3d": dict(
        en="3D models & assets", ka="3D მოდელები",
        detect="3d model asset glb gltf fbx obj mesh low-poly blender sculpt prop character model texture uv rig 3დ მოდელ",
        sections=[
            S("object", "Object", "ობიექტი", "What it is, function, real-world size.", True, r"model|object|asset|character|prop|building|vehicle"),
            S("style", "Style", "სტილი", "Low-poly / stylized / PBR realistic; kit consistency.", True, r"low.?poly|stylized|realistic|pbr|toon|voxel|style"),
            S("geometry", "Geometry budget", "გეომეტრია", "Poly/tri budget, topology, pivot, scale (1 unit = 1 m), Y-up.", True, r"poly|tris|topology|pivot|scale|unit|y-up|quads"),
            S("materials", "Materials & textures", "მასალები და ტექსტურები", "Palette texture or PBR maps, resolution.", True, r"material|texture|pbr|albedo|roughness|palette|uv"),
            S("output", "Export", "ექსპორტი", "Format (GLB/FBX/OBJ), naming, LODs, collision.", True, r"glb|gltf|fbx|obj|stl|export|lod|collision"),
            S("anim", "Rig & animation", "რიგი და ანიმაცია", "Skeleton, animation clips if needed.", False, r"rig|bone|skeleton|animation|idle|walk"),
        ],
        vocab=dict(style=["low-poly", "stylized", "PBR realistic", "voxel", "toon-shaded", "kitbash"], output=["GLB", "FBX", "OBJ", "STL", "USDZ"],
                   budget=["<500 tris", "<2k tris", "<10k tris", "LOD0-LOD2"]),
        output="Asset spec: Object, Style, Geometry budget, Materials, Export, Rig.",
        pitfalls=["No scale/pivot", "No poly budget", "Mixed styles inside one kit"],
    ),
    "animation": dict(
        en="Animation (code-rendered 3D, 2D, motion design)", ka="ანიმაცია",
        detect="animation animated motion design loop 2d 3d keyframe c++ render shot style motion graphics lottie after effects ანიმაც მოძრაობ",
        sections=[
            S("shot", "Shot idea", "კადრის იდეა", "One-sentence story of the shot.", True, r"shot|scene|story"),
            S("look", "Look & material", "ვიზუალი და მასალა", "Style family, materials, palette (hex).", True, r"look|style|material|palette|#[0-9a-f]{6}|colou?r"),
            S("form", "Form & composition", "ფორმა და კომპოზიცია", "Shapes, silhouettes, scale relations.", False, r"form|shape|composition|silhouette"),
            S("motion", "Motion & timing", "მოძრაობა და ტაიმინგი", "Easing, beats, duration, loop or not.", True, r"motion|move|ease|timing|second|loop|beat"),
            S("camera", "Camera & light", "კამერა და შუქი", "Camera move, lens, light setup.", True, r"camera|lens|light|orbit|dolly|pull back"),
            S("tech", "Render tech", "რენდერის ტექნიკა", "Engine/language, resolution, fps, output file.", True, r"c\+\+|three|webgl|canvas|blender|fps|1080|mp4|render"),
        ],
        vocab=dict(camera=["pull back", "orbit", "push in", "crane", "static"], motion=["ease-in-out", "overshoot", "stagger", "loop", "reveal"], tech=["C++ software renderer", "three.js", "Blender", "Canvas 2D", "Lottie"]),
        output="Shot card: Shot, Look, Form, Motion, Camera & light, Render tech.",
        pitfalls=["No timing", "No palette", "Camera and motion described together vaguely"],
    ),
    "explainer": dict(
        en="Explainer videos (code-rendered)", ka="ახსნითი ვიდეო",
        detect="explainer explain tutorial educational youtube channel voice-over narration infographic motion explainer ახსნით განმარტ საგანმანათლებლ",
        sections=[
            S("topic", "Topic & takeaway", "თემა და მთავარი აზრი", "What the viewer learns in one sentence.", True, r"topic|learn|explain|takeaway"),
            S("style", "Visual style", "ვიზუალური სტილი", "Named style + why it fits the topic.", True, r"style|look|palette"),
            S("script", "Script & scenes", "სცენარი და სცენები", "Scene list with time codes and narration lines.", True, r"scene|script|narrat|voice|\d+\s*s"),
            S("format", "Format", "ფორმატი", "Length, aspect (16:9/9:16), fps, captions, music.", True, r"16:9|9:16|fps|seconds|captions|music|length"),
            S("quality", "Quality bar", "ხარისხის ზღვარი", "Reference demo to match; what not to change.", False, r"quality|reference|match|keep"),
        ],
        vocab=dict(format=["16:9", "9:16", "30 fps", "captions", "voice-over"], style=["whiteboard", "3D globe", "stick figures", "documentary", "data viz", "kinetic type"]),
        output="Brief: Topic, Style, Scenes with timing and narration, Format, Quality bar.",
        pitfalls=["No narration text", "Too many ideas for the length"],
    ),
    "skill": dict(
        en="Claude skills, agents & commands", ka="სქილები, აგენტები და ბრძანებები",
        detect="skill skill.md agent subagent command slash mcp claude code workflow automation tool use system prompt სქილ აგენტ ბრძანებ",
        sections=[
            S("frontmatter", "Frontmatter: name + description", "Frontmatter: სახელი და აღწერა", "name (kebab-case) and a description that says WHEN to use it (trigger phrases).", True, r"^---|name:|description:"),
            S("purpose", "Purpose", "დანიშნულება", "One paragraph: what it does and what it does not.", True, r"purpose|this skill|use (this|when)|overview"),
            S("when", "When to use / not use", "როდის გამოიყენო", "Trigger situations and anti-triggers.", True, r"when to|use when|don't use|do not use|trigger"),
            S("workflow", "Workflow steps", "სამუშაო ნაბიჯები", "Numbered steps with decision points.", True, r"^\s*\d+[.)]\s|step|workflow|process"),
            S("tools", "Tools & scripts", "ხელსაწყოები და სკრიპტები", "Which tools/MCP calls/scripts to run, with exact commands.", False, r"tool|script|run |mcp|bash|```"),
            S("output", "Output format", "შედეგის ფორმატი", "Template of what to return.", True, r"output|format|template|return"),
            S("examples", "Examples", "მაგალითები", "1-3 input → output examples.", False, r"example|e\.g\.|input|→"),
            S("rules", "Rules & pitfalls", "წესები და შეცდომები", "Must/never rules, common mistakes, quality checks.", False, r"never|always|must|avoid|pitfall|rule|important"),
        ],
        vocab=dict(parts=["SKILL.md", "references/", "scripts/", "assets/", "agents/*.md", "commands/*.md"], patterns=["progressive disclosure", "checklist", "decision tree", "templates", "validation script"]),
        output="SKILL.md with YAML frontmatter, then Purpose, When, Workflow, Tools, Output, Examples, Rules. Keep body under ~500 lines; move detail to references/.",
        pitfalls=["Description says what, not when", "Wall of text instead of steps", "No output template", "Everything in one file"],
    ),
    "agents": dict(
        en="Agent / system prompts", ka="აგენტის სისტემური პრომპტები",
        detect="system prompt agent assistant persona chatbot role instructions gpt custom gpt bot სისტემურ პრომპტ ასისტენტ ბოტ",
        sections=[
            S("role", "Role & goal", "როლი და მიზანი", "Who the agent is and what success looks like.", True, r"you are|role|goal|your job"),
            S("context", "Context", "კონტექსტი", "Audience, product, data it can use.", True, r"context|audience|user|product|company"),
            S("tools", "Tools", "ხელსაწყოები", "Tools available and when to call each.", False, r"tool|function|call|api|search"),
            S("process", "Process", "პროცესი", "Steps to follow, when to ask questions.", True, r"step|first|then|ask|process"),
            S("rules", "Rules & limits", "წესები და საზღვრები", "Must/never, tone, safety, escalation.", True, r"never|always|must|don't|tone|escalat"),
            S("output", "Output format", "შედეგის ფორმატი", "Exact response shape.", True, r"format|output|respond|json|markdown|template"),
            S("examples", "Examples", "მაგალითები", "Good and bad replies.", False, r"example|e\.g\."),
        ],
        vocab=dict(tone=["concise", "friendly", "formal", "Socratic", "direct"], format=["markdown", "JSON schema", "bullet list", "table"]),
        output="Sections: Role, Context, Tools, Process, Rules, Output, Examples.",
        pitfalls=["No output format", "Conflicting rules", "No examples"],
    ),
    "code": dict(
        en="Code tasks", ka="კოდი",
        detect="code function refactor bug debug test api script python javascript typescript sql regex კოდ ფუნქც ბაგ ტესტ",
        sections=[
            S("task", "Task", "ამოცანა", "What to build/fix, in one paragraph.", True, r"build|fix|write|implement|refactor|create"),
            S("context", "Context & code", "კონტექსტი და კოდი", "Language, versions, relevant files/snippets.", True, r"python|javascript|typescript|go|rust|java|version|file|```"),
            S("constraints", "Constraints", "შეზღუდვები", "Style, dependencies allowed, performance, compatibility.", False, r"must|no |without|only|constraint|dependency|performance"),
            S("io", "Inputs/outputs & edge cases", "შემავალი/გამომავალი", "Examples of input → output, edge cases.", True, r"input|output|return|edge|example|→"),
            S("tests", "Tests", "ტესტები", "How to verify.", False, r"test|assert|verify|pytest|jest"),
        ],
        vocab=dict(), output="Task, Context, Constraints, I/O examples, Tests.", pitfalls=["No I/O example", "Missing versions"],
    ),
    "text": dict(
        en="Writing & text", ka="ტექსტი",
        detect="write article blog post email copy caption script essay summary translate tweet linkedin newsletter დაწერე სტატია ტექსტ იმეილ პოსტ",
        sections=[
            S("goal", "Goal & reader", "მიზანი და მკითხველი", "Who reads it and what they should do/feel after.", True, r"reader|audience|goal|for "),
            S("content", "Key points", "მთავარი პუნქტები", "Facts/arguments to include.", True, r"include|points|cover|mention"),
            S("voice", "Voice & tone", "ტონი", "Tone, reading level, examples of voice.", True, r"tone|voice|style|formal|casual"),
            S("format", "Format & length", "ფორმატი და სიგრძე", "Structure, word count, headings.", True, r"words|length|format|headings|bullet|paragraph"),
            S("avoid", "Avoid", "რისი თავიდან აცილება", "Clichés, claims, words to skip.", False, r"avoid|don't|no "),
        ],
        vocab=dict(), output="Goal, Key points, Voice, Format, Avoid.", pitfalls=["No reader defined", "No length"],
    ),
    "audio": dict(
        en="Audio, music & voice", ka="აუდიო, მუსიკა და ხმა",
        detect="audio music song voice tts sound effect sfx podcast suno udio elevenlabs beat melody მუსიკ სიმღერ ხმა აუდიო",
        sections=[
            S("type", "Type & use", "ტიპი და გამოყენება", "Song / SFX / voice-over / ambience, and where it is used.", True, r"song|track|sfx|voice|ambience|podcast|jingle"),
            S("style", "Genre & mood", "ჟანრი და განწყობა", "Genre, references, mood, energy.", True, r"genre|mood|style|energy|lo-fi|cinematic|pop|rock|ambient"),
            S("music", "Musical details", "მუსიკალური დეტალები", "BPM, key, instruments, structure (intro/verse/chorus).", False, r"bpm|key|instrument|verse|chorus|intro|tempo"),
            S("voice", "Voice / lyrics", "ხმა / ტექსტი", "Voice type, language, exact lyrics or script.", False, r"voice|lyrics|vocal|script|says"),
            S("tech", "Length & format", "ხანგრძლივობა და ფორმატი", "Duration, loopable, stems, file format.", True, r"seconds|minutes|loop|wav|mp3|stems|duration"),
        ],
        vocab=dict(genre=["lo-fi", "cinematic orchestral", "synthwave", "ambient", "trap", "acoustic folk"], tech=["120 BPM", "loopable", "stems", "WAV 48kHz"]),
        output="Type, Genre & mood, Musical details, Voice/lyrics, Length & format.", pitfalls=["No BPM or length", "Mood without genre"],
    ),
}

ALIASES = {"3d": "model3d", "website": "web", "site": "web", "apps": "app", "games": "game", "eng": "engineering", "skills": "skill",
           "agent": "agents", "system": "agents", "images": "image", "videos": "video", "music": "audio", "anim": "animation"}

VAGUE = ["beautiful", "nice", "amazing", "awesome", "cool", "good", "stunning", "perfect", "best", "high quality", "professional looking",
         "ლამაზი", "კარგი", "მაგარი", "საუკეთესო", "იდეალური"]


def norm_domain(d):
    if not d:
        return None
    d = d.strip().lower()
    d = ALIASES.get(d, d)
    return d if d in DOMAINS else None
