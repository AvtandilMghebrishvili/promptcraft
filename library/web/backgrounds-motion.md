# Backgrounds & motion / ფონები და მოძრაობა

Motion is the part of a web prompt that models get wrong most often, because "smooth animation" means
nothing. Every prompt in this file describes motion the way an animator would: what moves, from where
to where, over how many milliseconds, on which easing, triggered by what, and what happens when the
user has asked for reduced motion. Each one also sets a performance bar, because a beautiful
background that drops the page to 30fps on a mid-range phone is a bug.

მოძრაობა ვებ-პრომპტის ის ნაწილია, რომელიც მოდელებს ყველაზე ხშირად ეშლებათ, რადგან „გლუვი ანიმაცია“
არაფერს ნიშნავს. ამ ფაილში ყოველი პრომპტი მოძრაობას ანიმატორივით აღწერს: რა მოძრაობს, საიდან
სადამდე, რამდენ მილიწამში, რა easing-ით, რა იწვევს მას და რა ხდება, როცა მომხმარებელს შემცირებული
მოძრაობა აქვს მოთხოვნილი. ყოველი მათგანი წარმადობის ზღვარსაც აწესებს: ლამაზი ფონი, რომელიც საშუალო
ტელეფონზე გვერდს 30fps-მდე აგდებს, ბაგია.

---

### BG-01 · Slow mesh-gradient background / ნელი mesh-გრადიენტის ფონი
`v0` `lovable` `bolt` `cursor` — background, gradient

**EN**
```
Build a full-viewport animated mesh-gradient background component in {{stack}}, to sit behind a
hero section. Pure CSS — no canvas, no WebGL, no libraries.

Look: {{colour_count}} soft colour blobs ({{colours}}) on a {{base_colour}} base. Each blob is a
radial-gradient circle 40–60vmax wide with blur(80px), blended with mix-blend-mode: {{blend_mode}}.
A fine film-grain overlay on top: an inline SVG feTurbulence noise at 6% opacity.

Motion: each blob drifts on its own closed path (translate + scale) with a period between 18s and 30s,
all periods different so the pattern never visibly repeats. ease-in-out, infinite, alternate.
Animate transform only — never width, height, top, left, or filter.

Reduced motion: freeze the blobs in their starting positions; keep the grain.

Expose props: colours, speed multiplier, grain on/off. The component fills its parent, has
aria-hidden="true", and pointer-events: none.

Done when: Chrome's performance panel shows no layout or paint on each frame after the first, and
text placed over it keeps 4.5:1 contrast at every moment of the loop with the given colours.
```

**KA**
```
ააწყვე სრულეკრანიანი, ანიმირებული mesh-გრადიენტის ფონის კომპონენტი, სტეკი: {{სტეკი}}; hero სექციის
უკან დასადგმელად. მხოლოდ CSS — canvas, WebGL და ბიბლიოთეკები არ გამოიყენო.

იერი: {{ფერების_რაოდენობა}} რბილი ფერადი ლაქა ({{ფერები}}) {{საბაზო_ფერი}} ფონზე. ყოველი ლაქა
radial-gradient წრეა, 40–60vmax სიგანის, blur(80px)-ით, mix-blend-mode: {{blend_mode}}. ზემოდან
ფირის წვრილი მარცვალი: ჩაშენებული SVG feTurbulence ხმაური 6% გამჭვირვალობით.

მოძრაობა: ყოველი ლაქა თავის დახურულ ტრაექტორიაზე მოძრაობს (translate + scale), 18-დან 30 წამამდე
პერიოდით; ყველა პერიოდი განსხვავებულია, რომ ნახატი თვალსაჩინოდ არ განმეორდეს. ease-in-out,
infinite, alternate. ანიმაცია მხოლოდ transform-ზე — width, height, top, left და filter არასოდეს.

შემცირებული მოძრაობისას ლაქები საწყის ადგილას გაჩერდეს; მარცვალი დარჩეს.

props: ფერები, სიჩქარის მამრავლი, მარცვალი ჩართული/გამორთული. კომპონენტი მშობელს ავსებს, აქვს
aria-hidden="true" და pointer-events: none.

მზადაა, როცა Chrome-ის performance პანელი პირველი კადრის შემდეგ layout-ს და paint-ს არ აჩვენებს, და
ზემოდან დადებული ტექსტი მოცემული ფერებით ციკლის ყოველ მომენტში 4.5:1 კონტრასტს ინარჩუნებს.
```

---

### BG-02 · Interactive dot-grid background / ინტერაქტიული წერტილოვანი ბადის ფონი
`v0` `lovable` `bolt` `cursor` — background, canvas, interactive

**EN**
```
Build an interactive dot-grid background in {{stack}} on a single <canvas>.

Grid: dots every {{spacing}}px, 1.5px radius, colour {{dot_colour}} at 25% opacity, covering the
parent element. Redraw the grid on resize (debounced 150ms) and scale for devicePixelRatio so dots
stay crisp on retina screens.

Interaction: dots within {{radius}}px of the pointer are pushed away from it, up to 10px, and brighten
to {{accent}} at full opacity; the push falls off smoothly with distance. When the pointer leaves,
dots spring back over about 400ms (critically damped, no wobble). On touch devices, react to touch
position while a finger is down, and do nothing otherwise.

Performance: one requestAnimationFrame loop that stops completely when nothing is moving and restarts
on pointer movement. Pause when the canvas is off-screen (IntersectionObserver) or the tab is hidden.
Must hold 60fps with 5,000 dots on a mid-range laptop.

Reduced motion: draw the static grid only; no pointer reaction.

Done when: with the pointer still for 2 seconds, the animation loop is not running.
```

**KA**
```
ააწყვე ინტერაქტიული წერტილოვანი ბადის ფონი ერთ <canvas>-ზე, სტეკი: {{სტეკი}}.

ბადე: წერტილები ყოველ {{დაშორება}}px-ზე, 1.5px რადიუსით, ფერი {{წერტილის_ფერი}} 25% გამჭვირვალობით,
მშობელ ელემენტს მთლიანად ფარავს. ზომის ცვლისას ბადე თავიდან დახატე (debounce 150ms) და
devicePixelRatio გაითვალისწინე, რომ retina-ეკრანზე წერტილები მკვეთრი დარჩეს.

ინტერაქცია: კურსორიდან {{რადიუსი}}px-ის ფარგლებში წერტილები კურსორს შორდება, მაქსიმუმ 10px-ით, და
სრული გამჭვირვალობით {{აქცენტი}}-ზე ნათდება; ბიძგი მანძილთან ერთად თანდათან სუსტდება. როცა კურსორი
გადის, წერტილები დაახლოებით 400ms-ში უკან ბრუნდება (critically damped, რხევის გარეშე). სენსორულ
მოწყობილობებზე მხოლოდ თითის დაჭერის დროს რეაგირებს, სხვა დროს — არა.

წარმადობა: ერთი requestAnimationFrame ციკლი, რომელიც მთლიანად ჩერდება, როცა არაფერი მოძრაობს, და
კურსორის მოძრაობისას თავიდან ირთვება. გაჩერდეს, როცა canvas ეკრანს გარეთაა (IntersectionObserver)
ან ტაბი დამალულია. საშუალო ლეპტოპზე 5 000 წერტილით 60fps უნდა შეინარჩუნოს.

შემცირებული მოძრაობისას მხოლოდ სტატიკური ბადე დახატე, კურსორზე რეაქციის გარეშე.

მზადაა, როცა კურსორის 2 წამით გაჩერებისას ანიმაციის ციკლი აღარ მუშაობს.
```

---

### BG-03 · WebGL shader background / WebGL შეიდერის ფონი
`v0` `cursor` `claude` — background, webgl, shader

**EN**
```
Build a full-screen WebGL background in {{stack}} using {{library}} (three.js with
@react-three/fiber, or raw WebGL2 if the stack has no React).

Shader: a fragment shader that renders {{effect}} — for example "slow flowing liquid with
domain-warped fbm noise". Palette: exactly these colours, mapped by noise value: {{palette}}. Time
moves at {{speed}}; pointer position bends the flow within a soft radius of about 20% of the screen.

Write the GLSL yourself, commented line by line where the maths is not obvious. Uniforms: uTime,
uResolution, uPointer, uColors[{{n}}]. Render at min(devicePixelRatio, 1.5) to cap GPU cost.

Fallback: if WebGL is unavailable or the device reports low memory (navigator.deviceMemory < 4),
render a static CSS gradient using the same palette instead. Reduced motion: render one still frame
and stop the loop.

Pause the loop when off-screen or when the tab is hidden. Dispose of the renderer, geometry and
material on unmount.

Done when: GPU usage on an integrated-graphics laptop stays under 30% at 1440p, and unmounting the
component leaves no WebGL context behind.
```

**KA**
```
ააწყვე სრულეკრანიანი WebGL ფონი, სტეკი: {{სტეკი}}, ბიბლიოთეკა: {{ბიბლიოთეკა}} (three.js
@react-three/fiber-ით, ან სუფთა WebGL2, თუ სტეკში React არ არის).

შეიდერი: fragment shader, რომელიც ხატავს {{ეფექტი}} — მაგალითად, „ნელა მდინარე სითხე, domain-warped
fbm ხმაურით“. პალიტრა: ზუსტად ეს ფერები, ხმაურის მნიშვნელობაზე მიბმული: {{პალიტრა}}. დრო მიდის
სიჩქარით {{სიჩქარე}}; კურსორის პოზიცია ნაკადს ეკრანის დაახლოებით 20%-იან რბილ რადიუსში ღუნავს.

GLSL თვითონ დაწერე და სადაც მათემატიკა აშკარა არ არის, ხაზ-ხაზ დააკომენტარე. uniform-ები: uTime,
uResolution, uPointer, uColors[{{n}}]. დარენდერე min(devicePixelRatio, 1.5)-ზე, რომ GPU-ს ხარჯი
შეიზღუდოს.

სათადარიგო ვარიანტი: თუ WebGL მიუწვდომელია ან მოწყობილობას ცოტა მეხსიერება აქვს
(navigator.deviceMemory < 4), იმავე პალიტრით სტატიკური CSS გრადიენტი აჩვენე. შემცირებული
მოძრაობისას ერთი უძრავი კადრი დახატე და ციკლი გააჩერე.

ციკლი გააჩერე, როცა ეკრანს გარეთაა ან ტაბი დამალულია. unmount-ისას renderer, geometry და material
გაასუფთავე (dispose).

მზადაა, როცა ინტეგრირებული გრაფიკის ლეპტოპზე 1440p-ზე GPU-ს დატვირთვა 30%-ს არ აღემატება და
კომპონენტის unmount-ის შემდეგ WebGL კონტექსტი აღარ რჩება.
```

---

### BG-04 · 3D coverflow carousel / 3D coverflow კარუსელი
`v0` `lovable` `bolt` `cursor` — carousel, gallery, 3d

**EN**
```
Build a 3D coverflow carousel in {{stack}} from {{items_json}} — each { image, title, subtitle }.

Layout: the active item in the centre, full size, facing the viewer. Up to 3 items on each side,
each step further out: rotateY ±45°, translateZ -120px per step, translateX so they overlap by about
35%, opacity 1 → 0.4. CSS perspective 1200px on the container. Reflections are off.

Navigation: arrow buttons, Left/Right keys when the carousel has focus, drag or swipe (a drag of more
than 60px or a fast flick moves one item), and clicking a side item makes it active. Moving one step
animates every item to its new position over 500ms with cubic-bezier(0.22, 1, 0.36, 1). The list
loops infinitely.

Under the carousel: the active item's title and subtitle, cross-fading over 200ms, and dot
indicators.

Accessibility: role="region" with aria-roledescription="carousel"; every item is a button with an
aria-label; the active item is announced through aria-live="polite". No autoplay.

Reduced motion: switch items with a 150ms cross-fade, no 3D movement.

Done when: dragging slowly and releasing early snaps back, and 20 rapid arrow presses end on the
correct item with no visual glitch.
```

**KA**
```
ააწყვე 3D coverflow კარუსელი {{ელემენტები_json}}-იდან — თითოეული { image, title, subtitle }; სტეკი:
{{სტეკი}}.

განლაგება: აქტიური ელემენტი ცენტრშია, სრული ზომით, მაყურებლისკენ მიბრუნებული. თითო მხარეს მაქსიმუმ
3 ელემენტი, ყოველი შემდეგი ნაბიჯი უფრო შორს: rotateY ±45°, translateZ -120px თითო ნაბიჯზე,
translateX ისე, რომ დაახლოებით 35%-ით გადაფარონ ერთმანეთი, გამჭვირვალობა 1 → 0.4. კონტეინერზე CSS
perspective 1200px. ანარეკლი გამორთულია.

ნავიგაცია: ისრიანი ღილაკები, Left/Right ღილაკები, როცა კარუსელს ფოკუსი აქვს, drag ან swipe (60px-ზე
მეტი გადათრევა ან სწრაფი მოსმა ერთი ელემენტით გადაწევს) და გვერდითა ელემენტზე დაჭერა მას აქტიურს
ხდის. ერთი ნაბიჯით გადაწევისას ყოველი ელემენტი ახალ ადგილას 500ms-ში მიდის,
cubic-bezier(0.22, 1, 0.36, 1)-ით. სია უსასრულოდ ბრუნავს.

კარუსელის ქვეშ: აქტიური ელემენტის სათაური და ქვესათაური, 200ms-იანი cross-fade-ით, და
წერტილოვანი ინდიკატორები.

ხელმისაწვდომობა: role="region" და aria-roledescription="carousel"; ყოველი ელემენტი ღილაკია
aria-label-ით; აქტიური ელემენტი aria-live="polite"-ით ცხადდება. ავტომატური გადართვა არ არის.

შემცირებული მოძრაობისას ელემენტები 150ms-იანი cross-fade-ით იცვლება, 3D მოძრაობის გარეშე.

მზადაა, როცა ნელა გადათრევა და ადრე ხელის აშვება ადგილზე აბრუნებს, ხოლო ისარზე 20 სწრაფი დაჭერა
სწორ ელემენტზე ჩერდება ვიზუალური ხარვეზის გარეშე.
```

---

### BG-05 · Scroll-driven sticky storytelling / სქროლზე მიბმული sticky სთორითელინგი
`v0` `lovable` `cursor` — scroll, storytelling

**EN**
```
Build a scroll-driven storytelling section in {{stack}}.

Structure: a section {{step_count}} × 100vh tall. Inside it, a sticky panel (top: 0, height: 100vh)
with two halves. Left half: the step texts from {{steps_json}} (title, body, visual). Right half: one
visual area that changes with the step.

Behaviour: as the user scrolls through the section, the progress (0 → 1) decides the active step.
- The active step's text is fully opaque; the others are at 20% opacity and shifted 8px down.
- The visual area cross-fades and scales from 0.96 to 1 into the active step's visual over 400ms.
- A thin progress bar on the left edge fills with the scroll progress continuously (not per step).
Use CSS scroll-driven animations (animation-timeline: view()) where the browser supports them, and an
IntersectionObserver fallback where it does not. No scroll event listeners.

Mobile (<768px): no sticky panel. Each step becomes a normal block, visual above text, appearing
with a simple fade as it enters.

Reduced motion: no scaling or shifting; the active step simply changes opacity.

Done when: scrolling back up reverses every state exactly, and fast scrolling never leaves two steps
fully opaque at once.
```

**KA**
```
ააწყვე სქროლზე მიბმული სთორითელინგის სექცია, სტეკი: {{სტეკი}}.

აგებულება: სექცია, რომლის სიმაღლეა {{ეტაპების_რაოდენობა}} × 100vh. შიგნით sticky პანელია
(top: 0, height: 100vh), ორი ნახევრით. მარცხნივ ეტაპების ტექსტები {{ეტაპები_json}}-იდან (title,
body, visual). მარჯვნივ ერთი ვიზუალური არე, რომელიც ეტაპის მიხედვით იცვლება.

ქცევა: სექციაში სქროლისას პროგრესი (0 → 1) განსაზღვრავს აქტიურ ეტაპს.
- აქტიური ეტაპის ტექსტი სრულად გაუმჭვირვალეა; დანარჩენები 20% გამჭვირვალობითაა და 8px-ით ქვემოთ.
- ვიზუალური არე აქტიური ეტაპის ვიზუალზე 400ms-ში გადადის cross-fade-ით და 0.96-დან 1-მდე
  გადიდებით.
- მარცხენა კიდეზე თხელი პროგრესის ზოლი სქროლის პროგრესთან ერთად უწყვეტად ივსება (არა ეტაპობრივად).
გამოიყენე CSS scroll-driven ანიმაციები (animation-timeline: view()), სადაც ბრაუზერი მხარს უჭერს, და
IntersectionObserver სათადარიგოდ, სადაც არა. scroll event listener-ები არ გამოიყენო.

მობილურზე (<768px) sticky პანელი არ არის. ყოველი ეტაპი ჩვეულებრივი ბლოკია — ვიზუალი ზემოთ, ტექსტი
ქვემოთ — და ხილვად არეში შესვლისას მარტივად იკვეთება.

შემცირებული მოძრაობისას არც გადიდება და არც გადაწევა; აქტიურ ეტაპს მხოლოდ გამჭვირვალობა ეცვლება.

მზადაა, როცა უკან, ზემოთ სქროლი ყოველ მდგომარეობას ზუსტად აბრუნებს, და სწრაფი სქროლის დროს
ორი ეტაპი ერთდროულად სრულად გაუმჭვირვალე არასოდეს რჩება.
```

---

### BG-06 · Button and card micro-interactions / ღილაკებისა და ბარათების მიკროინტერაქციები
`v0` `lovable` `bolt` `cursor` — micro-interactions, buttons

**EN**
```
Add micro-interactions to the existing buttons and cards in {{files}}. Change only interaction styles
and the small amount of JavaScript they need. Do not change layout, colours, copy or component APIs.

Primary button:
- hover: background fills from left to right with {{accent_dark}} over 300ms (a pseudo-element
  scaling from scaleX(0) to scaleX(1), transform-origin left); the arrow icon moves 4px right.
- press: scale 0.97 for 100ms.
- loading: label fades out, a spinner fades in, width does not change.
Magnetic effect on the hero CTA only: within 80px of the pointer, the button follows it by up to
6px, and springs back on leave over 300ms.

Cards:
- hover: lift 4px, shadow grows from {{shadow_rest}} to {{shadow_hover}} over 200ms; the image
  inside scales to 1.04 over 600ms.
- focus-visible: the same lift plus a 2px accent outline offset by 3px.

All hover effects apply under @media (hover: hover) only. All motion respects prefers-reduced-motion:
keep colour changes, remove movement and scaling.

Print the list of files you changed and one line per change.

Done when: keyboard-only navigation shows the same feedback as mouse hover, and nothing jumps on a
touch screen.
```

**KA**
```
ფაილებში {{ფაილები}} არსებულ ღილაკებსა და ბარათებს მიკროინტერაქციები დაამატე. შეცვალე მხოლოდ
ინტერაქციის სტილები და მათთვის საჭირო მცირე JavaScript. განლაგებას, ფერებს, ტექსტს და კომპონენტების
API-ს არ შეეხო.

მთავარი ღილაკი:
- hover: ფონი მარცხნიდან მარჯვნივ ივსება {{აქცენტი_მუქი}}-ით 300ms-ში (ფსევდოელემენტი scaleX(0)-დან
  scaleX(1)-მდე, transform-origin left); ისრის იკონი 4px-ით მარჯვნივ იწევს.
- დაჭერა: scale 0.97, 100ms.
- ჩატვირთვა: წარწერა ქრება, spinner ჩნდება, სიგანე არ იცვლება.
მაგნიტური ეფექტი მხოლოდ hero-ს CTA-ზე: კურსორიდან 80px-ის ფარგლებში ღილაკი კურსორს მაქსიმუმ 6px-ით
მიჰყვება, გასვლისას კი 300ms-ში ზამბარასავით ბრუნდება.

ბარათები:
- hover: 4px-ით აწევა, ჩრდილი {{ჩრდილი_მშვიდი}}-დან {{ჩრდილი_hover}}-მდე იზრდება 200ms-ში; შიგნით
  სურათი 1.04-მდე დიდდება 600ms-ში.
- focus-visible: იგივე აწევა და 2px აქცენტის outline, 3px დაშორებით.

ყველა hover-ეფექტი მხოლოდ @media (hover: hover)-ში მუშაობს. ყველა მოძრაობა prefers-reduced-motion-ს
ითვალისწინებს: ფერის ცვლილება დარჩეს, მოძრაობა და გადიდება მოიხსნას.

ბოლოს ჩამოწერე შეცვლილი ფაილები და თითო ცვლილებაზე ერთი ხაზი.

მზადაა, როცა მხოლოდ კლავიატურით ნავიგაციისას იგივე უკუკავშირი ჩანს, რაც მაუსის hover-ზე, და
სენსორულ ეკრანზე არაფერი ხტება.
```

---

### BG-07 · Page transitions with the View Transitions API / გვერდებს შორის გადასვლები View Transitions API-ით
`cursor` `claude` `v0` — page-transitions, navigation

**EN**
```
Add page transitions to this {{framework}} site using the View Transitions API. Scope: {{files}}.

Transitions:
- Default navigation: the old page fades out and moves 12px up over 180ms; the new page fades in
  from 12px below over 240ms, starting 60ms after the old one begins.
- List → detail: the clicked card's image morphs into the detail page's hero image
  (view-transition-name set per item from its id: "media-{{id}}"); the title morphs the same way.
  Everything else uses the default.
- Back navigation plays the morph in reverse.

Use the framework's supported integration ({{integration_hint}}, for example the cross-document
@view-transition rule for MPAs, or document.startViewTransition around the router update for SPAs).
Feature-detect: browsers without support navigate normally with no errors.

Reduced motion: disable all view transitions.

NEVER give two elements on the same page the same view-transition-name. Print the files you changed.

Done when: list → detail → back shows the image morphing both ways, and Firefox (no support)
navigates without errors in the console.
```

**KA**
```
ამ {{ფრეიმვორკი}} საიტს View Transitions API-ით გვერდებს შორის გადასვლები დაამატე. ფარგლები:
{{ფაილები}}.

გადასვლები:
- ჩვეულებრივი ნავიგაცია: ძველი გვერდი 180ms-ში ქრება და 12px-ით ზემოთ მიდის; ახალი გვერდი 240ms-ში
  ჩნდება 12px-ით ქვემოდან და ძველის დაწყებიდან 60ms-ის შემდეგ იწყება.
- სია → დეტალური გვერდი: დაჭერილი ბარათის სურათი დეტალური გვერდის მთავარ სურათად გარდაიქმნება
  (view-transition-name თითოეულს მისი id-დან: „media-{{id}}“); სათაურიც ასევე გარდაიქმნება. დანარჩენი
  ყველაფერი ჩვეულებრივ გადასვლას იყენებს.
- უკან დაბრუნებისას გარდაქმნა საპირისპიროდ მიდის.

გამოიყენე ფრეიმვორკის მხარდაჭერილი ინტეგრაცია ({{მინიშნება}}, მაგალითად cross-document
@view-transition წესი MPA-სთვის ან document.startViewTransition როუტერის განახლების გარშემო SPA-სთვის).
შეამოწმე მხარდაჭერა: მხარდაჭერის გარეშე ბრაუზერში ნავიგაცია ჩვეულებრივად, შეცდომების გარეშე მუშაობს.

შემცირებული მოძრაობისას ყველა view transition გამორთე.

ერთ გვერდზე ორ ელემენტს ერთი და იგივე view-transition-name არასოდეს მისცე. ბოლოს ჩამოწერე
შეცვლილი ფაილები.

მზადაა, როცა სია → დეტალური → უკან ორივე მიმართულებით სურათის გარდაქმნას აჩვენებს, ხოლო Firefox-ში
(მხარდაჭერის გარეშე) ნავიგაცია კონსოლში შეცდომის გარეშე მუშაობს.
```

---

### BG-08 · Turn a reference animation into a motion spec / რეფერენს-ანიმაციიდან მოძრაობის სპეციფიკაცია
`claude` `gpt` — motion-spec, references

**EN**
```
You are a motion designer writing a spec a developer can implement without seeing the reference.
Do not write code.

<reference>
{{video_or_gif_or_description}}
</reference>
<target>
Where this will be used: {{where}}
Stack: {{stack}}
</target>

Write the spec as a table with one row per moving element, in the order they start:
element · property (transform/opacity/clip-path/…) · from → to (with units) · start time (ms) ·
duration (ms) · easing (as a cubic-bezier or a spring with stiffness/damping) · trigger.

Then:
- TOTAL DURATION and what the user can do while it plays (can they click? scroll?).
- REDUCED MOTION — the version that keeps the meaning without the movement.
- PERFORMANCE — properties that would cause layout or paint, and what to animate instead.
- WHAT I GUESSED — every value you estimated rather than read from the reference, so it can be
  checked frame by frame.

Estimate timings from the reference where you can see them; where you cannot, mark the value as a
guess. NEVER describe motion with words like "smooth", "snappy" or "elegant" — give numbers.
```

**KA**
```
შენ ხარ მოუშენ-დიზაინერი და წერ სპეციფიკაციას, რომელსაც დეველოპერი რეფერენსის ნახვის გარეშე
ააწყობს. კოდი არ დაწერო.

<reference>
{{ვიდეო_gif_ან_აღწერა}}
</reference>
<target>
სად გამოიყენება: {{სად}}
სტეკი: {{სტეკი}}
</target>

სპეციფიკაცია დაწერე ცხრილად, თითო მოძრავ ელემენტზე ერთი სტრიქონი, დაწყების თანმიმდევრობით:
ელემენტი · თვისება (transform/opacity/clip-path/…) · საიდან → სადამდე (ერთეულებით) · დაწყების დრო
(ms) · ხანგრძლივობა (ms) · easing (cubic-bezier ან spring, stiffness/damping-ით) · რა იწვევს.

შემდეგ:
- სრული ხანგრძლივობა და რისი გაკეთება შეუძლია მომხმარებელს ანიმაციის დროს (შეუძლია დაჭერა?
  სქროლი?).
- შემცირებული მოძრაობა — ვერსია, რომელიც აზრს ინარჩუნებს მოძრაობის გარეშე.
- წარმადობა — თვისებები, რომლებიც layout-ს ან paint-ს გამოიწვევდა, და რა უნდა ანიმირდეს მათ
  ნაცვლად.
- რაც გამოვიცანი — ყოველი მნიშვნელობა, რომელიც შეაფასე და რეფერენსიდან არ წაიკითხე, რომ კადრ-კადრ
  შემოწმდეს.

დრო შეაფასე რეფერენსიდან, სადაც ჩანს; სადაც არ ჩანს, მნიშვნელობა მონიშნე, როგორც ვარაუდი. მოძრაობას
სიტყვებით „გლუვი“, „სწრაფი“ ან „ელეგანტური“ არასოდეს აღწერ — მხოლოდ რიცხვებით. დაწერე ბუნებრივ
ქართულად, სიტყვასიტყვითი თარგმანის ინტონაციის გარეშე.
```
