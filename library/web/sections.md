# Web sections / ვებსაიტის სექციები

Every prompt in this file builds one section of a page, not a whole site. One section per prompt is
what keeps v0, Lovable, Bolt and Cursor on target: ask for a full landing page in one breath and you
get the average of every landing page the model has seen. Each entry fixes five things: the layout
on desktop and on mobile, the real copy (or a variable for it), the visual tokens, the motion, and a
done line you can check in the browser.
Never write "make it modern" or "make it pop". Name the alignment, the sizes, the colours, the timing.

ამ ფაილში ყოველი პრომპტი გვერდის ერთ სექციას აწყობს და არა მთელ საიტს. ერთი სექცია ერთ პრომპტში —
ასე რჩება v0, Lovable, Bolt და Cursor მიზანზე: მთელ ლენდინგს ერთბაშად თუ სთხოვ, მიიღებ ყველა იმ
ლენდინგის საშუალოს, რაც მოდელს უნახავს. ყოველი ჩანაწერი ხუთ რამეს აფიქსირებს: განლაგებას
დესკტოპზე და მობილურზე, რეალურ ტექსტს (ან ცვლადს მისთვის), ვიზუალურ პარამეტრებს, მოძრაობას და
ბოლო ხაზს, რომელსაც ბრაუზერში შეამოწმებ.
არასოდეს დაწერო „გახადე თანამედროვე“ ან „გახადე ეფექტური“. დაასახელე სწორება, ზომები, ფერები, დრო.

---

### UI-01 · Split hero with product screenshot / ორსვეტიანი hero პროდუქტის სქრინშოტით
`v0` `lovable` `bolt` `cursor` — hero, saas

**EN**
```
Build one hero section in {{stack}}. Only this section — no navbar, no footer, no other sections.

Layout, desktop (≥1024px): two columns, 55/45. Left column, vertically centred:
- a small pill label above the headline: "{{eyebrow}}"
- headline, 56px, weight 700, line-height 1.05, max 2 lines: "{{headline}}"
- subheadline, 18px, muted colour, max-width 46ch: "{{subheadline}}"
- two buttons side by side: primary "{{primary_cta}}", secondary ghost button "{{secondary_cta}}"
- under the buttons, one line of social proof in 14px: "{{proof_line}}"
Right column: a product screenshot ({{screenshot_url}}) in a browser-window frame with 12px radius,
tilted 4° on the Y axis with CSS perspective, casting a soft large shadow.

Mobile (<768px): one column, text first, screenshot below at full width with no tilt. Headline 36px.
Buttons stack full-width.

Tokens: background {{background}}, text {{text_colour}}, accent {{accent}} on the primary button
and the pill. One font: {{font}}.

Motion: on load, left column fades up 16px over 500ms; the screenshot follows 150ms later. Nothing
loops. Wrap all motion in prefers-reduced-motion: no-preference.

Accessibility: headline is the page's only <h1>. Buttons are real <a> or <button> elements with
visible focus rings. Screenshot has alt text describing the product view.

Done when: at 1440px the headline and the screenshot share a vertical centre line; at 375px nothing
scrolls horizontally.
```

**KA**
```
ააწყვე ერთი hero სექცია, სტეკი: {{სტეკი}}. მხოლოდ ეს სექცია — navbar, footer და სხვა სექციები არ დაამატო.

დესკტოპზე (≥1024px) ორი სვეტია, 55/45. მარცხენა სვეტი ვერტიკალურად ცენტრშია:
- სათაურის ზემოთ პატარა pill-ლეიბლი: „{{ლეიბლი}}“
- სათაური, 56px, weight 700, line-height 1.05, მაქსიმუმ 2 ხაზი: „{{სათაური}}“
- ქვესათაური, 18px, მკრთალი ფერით, max-width 46ch: „{{ქვესათაური}}“
- ორი ღილაკი გვერდიგვერდ: მთავარი „{{მთავარი_ღილაკი}}“ და მეორადი ghost ღილაკი „{{მეორადი_ღილაკი}}“
- ღილაკების ქვეშ ერთი ხაზი სანდოობისთვის, 14px: „{{სანდოობის_ხაზი}}“
მარჯვენა სვეტში პროდუქტის სქრინშოტი ({{სქრინშოტის_ბმული}}) ბრაუზერის ფანჯრის ჩარჩოში, 12px
მომრგვალებით, CSS perspective-ით Y ღერძზე 4°-ით მობრუნებული, დიდი რბილი ჩრდილით.

მობილურზე (<768px) ერთი სვეტია: ჯერ ტექსტი, ქვემოთ სქრინშოტი მთელ სიგანეზე, მობრუნების გარეშე.
სათაური 36px. ღილაკები ერთმანეთის ქვეშ, მთელ სიგანეზე.

ფერები: ფონი {{ფონი}}, ტექსტი {{ტექსტის_ფერი}}, აქცენტი {{აქცენტი}} — მთავარ ღილაკსა და pill-ზე.
ერთი შრიფტი: {{შრიფტი}}.

მოძრაობა: ჩატვირთვისას მარცხენა სვეტი 16px-ით ზემოთ ამოდის და ჩნდება 500ms-ში; სქრინშოტი 150ms-ით
გვიან მოჰყვება. არაფერი მეორდება. მთელი ანიმაცია prefers-reduced-motion: no-preference-ში მოაქციე.

ხელმისაწვდომობა: სათაური გვერდის ერთადერთი <h1>-ია. ღილაკები ნამდვილი <a> ან <button> ელემენტებია,
ხილული focus-ჩარჩოთი. სქრინშოტს აქვს alt-ტექსტი, რომელიც პროდუქტის ხედს აღწერს.

მზადაა, როცა 1440px-ზე სათაური და სქრინშოტი ერთ ვერტიკალურ ცენტრზე დგას, ხოლო 375px-ზე
ჰორიზონტალური სქროლი არ ჩნდება.
```

---

### UI-02 · Centred hero with oversized type / ცენტრირებული hero დიდი ტიპოგრაფიით
`v0` `lovable` `bolt` `cursor` — hero, typography

**EN**
```
Build one hero section in {{stack}}. Typography carries this section; there is no image.

Content, centred, max-width 960px:
- headline in {{display_font}}, fluid size clamp(48px, 9vw, 128px), weight 800, letter-spacing -0.03em,
  line-height 0.95: "{{headline}}". Wrap the word "{{highlight_word}}" in a span with the accent colour.
- one sentence below, 20px, muted: "{{subheadline}}"
- one primary button: "{{cta}}"

The section is 100svh tall on desktop and at least 80svh on mobile. Background {{background}}, a
single radial glow of {{accent}} at 15% opacity behind the headline, 600px wide, centred.

Motion: the headline reveals word by word, each word rising 24px and fading in, 60ms stagger, 600ms
each, ease-out. The button appears after the last word. Respect prefers-reduced-motion: show
everything at once with no movement.

NEVER let the headline overflow its container at any width from 320px to 1920px. NEVER use a
gradient on the headline text itself.

Done when: resizing from 320px to 1920px never clips or breaks a word mid-letter, and the button
stays fully visible on a 667px-tall phone screen.
```

**KA**
```
ააწყვე ერთი hero სექცია, სტეკი: {{სტეკი}}. ამ სექციას ტიპოგრაფია ატარებს — სურათი არ არის.

შიგთავსი ცენტრშია, max-width 960px:
- სათაური შრიფტით {{სათაურის_შრიფტი}}, ზომა clamp(48px, 9vw, 128px), weight 800,
  letter-spacing -0.03em, line-height 0.95: „{{სათაური}}“. სიტყვა „{{გამოსაყოფი_სიტყვა}}“
  ცალკე span-ში ჩასვი აქცენტის ფერით.
- ქვემოთ ერთი წინადადება, 20px, მკრთალი ფერით: „{{ქვესათაური}}“
- ერთი მთავარი ღილაკი: „{{ღილაკი}}“

სექციის სიმაღლე დესკტოპზე 100svh-ია, მობილურზე — მინიმუმ 80svh. ფონი {{ფონი}}; სათაურის უკან
{{აქცენტი}}-ის ერთი რადიალური ნათება, 15% გამჭვირვალობით, 600px სიგანის, ცენტრში.

მოძრაობა: სათაური სიტყვა-სიტყვით ჩნდება — ყოველი სიტყვა 24px-ით ამოდის და იკვეთება, 60ms
დაყოვნებით, თითოეული 600ms, ease-out. ღილაკი ბოლო სიტყვის შემდეგ ჩნდება. prefers-reduced-motion-ის
დროს ყველაფერი ერთბაშად გამოჩნდეს, მოძრაობის გარეშე.

არასოდეს გადავიდეს სათაური კონტეინერის გარეთ 320px-დან 1920px-მდე არცერთ სიგანეზე. თვითონ
სათაურის ტექსტზე გრადიენტი არ გამოიყენო.

მზადაა, როცა 320px-დან 1920px-მდე ზომის ცვლისას სიტყვა არასოდეს იჭრება შუაზე, და 667px სიმაღლის
ტელეფონზე ღილაკი მთლიანად ჩანს.
```

---

### UI-03 · Bento feature grid / ფიჩერების bento-ბადე
`v0` `lovable` `bolt` `cursor` — features, bento

**EN**
```
Build one features section in {{stack}} as a bento grid.

Above the grid, left-aligned: a section label "{{label}}", an h2 "{{section_title}}", and one line of
muted text "{{section_intro}}".

Grid, desktop: 4 columns, 2 rows, 16px gap, cards with 20px radius and a 1px border at 8% opacity.
Cards and spans:
1. "{{feature_1}}" — spans 2 columns and 2 rows, contains a large visual: {{visual_1}}
2. "{{feature_2}}" — 2 columns, 1 row
3. "{{feature_3}}" — 1 column, 1 row
4. "{{feature_4}}" — 1 column, 1 row
Every card: an icon (lucide, 20px), a 20px title, max two lines of 15px description. Text sits at the
bottom-left of each card; the visual or icon sits at the top.

Tablet: 2 columns, card 1 spans both. Mobile: one column, cards in the order above.

Hover (pointer devices only): the card border brightens to the accent {{accent}} at 40% and the
card lifts 2px over 200ms. No hover effects on touch.

Write the four descriptions yourself from this product context: {{product_context}}. Each one names a
concrete outcome, not an adjective. Banned words: "seamless", "powerful", "revolutionary",
"cutting-edge".

Done when: at 1280px the four cards form a clean rectangle with no empty cell.
```

**KA**
```
ააწყვე ერთი ფიჩერების სექცია bento-ბადის სახით, სტეკი: {{სტეკი}}.

ბადის ზემოთ, მარცხნივ სწორებული: სექციის ლეიბლი „{{ლეიბლი}}“, h2 „{{სექციის_სათაური}}“ და მკრთალი
ტექსტის ერთი ხაზი „{{სექციის_შესავალი}}“.

ბადე დესკტოპზე: 4 სვეტი, 2 რიგი, 16px დაშორება; ბარათებს აქვს 20px მომრგვალება და 1px ჩარჩო 8%
გამჭვირვალობით. ბარათები და მათი ზომა:
1. „{{ფიჩერი_1}}“ — 2 სვეტი და 2 რიგი, შიგნით დიდი ვიზუალი: {{ვიზუალი_1}}
2. „{{ფიჩერი_2}}“ — 2 სვეტი, 1 რიგი
3. „{{ფიჩერი_3}}“ — 1 სვეტი, 1 რიგი
4. „{{ფიჩერი_4}}“ — 1 სვეტი, 1 რიგი
ყოველ ბარათზე: იკონი (lucide, 20px), 20px სათაური და მაქსიმუმ ორხაზიანი აღწერა 15px-ით. ტექსტი
ბარათის ქვედა მარცხენა ნაწილშია, ვიზუალი ან იკონი — ზემოთ.

ტაბლეტზე 2 სვეტია და პირველი ბარათი ორივეს იკავებს. მობილურზე ერთი სვეტია, ზემოთ მოცემული
თანმიმდევრობით.

Hover (მხოლოდ მაუსიან მოწყობილობებზე): ბარათის ჩარჩო აქცენტის ფერზე {{აქცენტი}} 40%-ით ნათდება და
ბარათი 2px-ით მაღლა იწევს 200ms-ში. სენსორულ ეკრანზე hover-ეფექტი არ არის.

ოთხივე აღწერა თვითონ დაწერე ამ კონტექსტიდან: {{პროდუქტის_კონტექსტი}}. თითოეული კონკრეტულ
შედეგს ასახელებს და არა ზედსართავს. აკრძალული სიტყვები: „უნიკალური“, „რევოლუციური“,
„ინოვაციური“, „მძლავრი“. ტექსტი დაწერე ბუნებრივ ქართულად, სიტყვასიტყვითი თარგმანის ინტონაციის გარეშე.

მზადაა, როცა 1280px-ზე ოთხი ბარათი სუფთა მართკუთხედს ქმნის, ცარიელი უჯრის გარეშე.
```

---

### UI-04 · Pricing table with billing toggle / ფასების ცხრილი თვიური/წლიური გადამრთველით
`v0` `lovable` `bolt` `cursor` — pricing, conversion

**EN**
```
Build one pricing section in {{stack}}.

Top: h2 "{{section_title}}", one muted line "{{section_intro}}", and a Monthly / Yearly toggle with a
small badge "{{yearly_badge}}" next to Yearly. Default: Yearly.

Three plan cards side by side, equal height, from this data:
{{plans_json}}
Each plan object has: name, monthly_price, yearly_price_per_month, currency, description, features
(array), cta, highlighted (boolean).

Card layout: plan name, one-line description, price as a large number with "/{{per_month_label}}" in
small muted text, the CTA button, then the feature list with check icons. The highlighted plan has a
2px accent border ({{accent}}), a "{{popular_label}}" badge on its top edge, and a filled CTA; the
others have outline CTAs.

Toggle behaviour: switching animates each price number with a 250ms vertical roll, old number up and
out, new number up and in. Under the yearly price show "billed {{yearly_total}} yearly", computed
from the data — never hard-code it.

Mobile: cards stack, highlighted plan first.

The toggle is a real switch: role="switch", aria-checked, keyboard operable with Space.

Done when: toggling changes all three prices and the billed-yearly lines, and the numbers come from
plans_json only.
```

**KA**
```
ააწყვე ერთი ფასების სექცია, სტეკი: {{სტეკი}}.

ზემოთ: h2 „{{სექციის_სათაური}}“, ერთი მკრთალი ხაზი „{{სექციის_შესავალი}}“ და გადამრთველი
თვიური / წლიური, წლიურის გვერდით პატარა ბეჯით „{{წლიურის_ბეჯი}}“. ნაგულისხმევად წლიურია ჩართული.

სამი გეგმის ბარათი გვერდიგვერდ, თანაბარი სიმაღლით, ამ მონაცემებიდან:
{{გეგმები_json}}
თითო ობიექტს აქვს: name, monthly_price, yearly_price_per_month, currency, description, features
(მასივი), cta, highlighted (boolean).

ბარათის აგებულება: გეგმის სახელი, ერთხაზიანი აღწერა, ფასი დიდი ციფრით და პატარა მკრთალი
„/{{თვის_წარწერა}}“, CTA ღილაკი, შემდეგ ფიჩერების სია check-იკონებით. გამოყოფილ გეგმას აქვს 2px
აქცენტის ჩარჩო ({{აქცენტი}}), ზედა კიდეზე ბეჯი „{{პოპულარულის_წარწერა}}“ და შევსებული CTA; დანარჩენებს
— outline CTA.

გადამრთველის ქცევა: გადართვისას ყოველი ფასის ციფრი 250ms-ში ვერტიკალურად ტრიალდება — ძველი ზემოთ
გადის, ახალი ქვემოდან შემოდის. წლიური ფასის ქვეშ აჩვენე „წელიწადში {{წლიური_ჯამი}}“, მონაცემებიდან
გამოთვლილი — ხელით ჩაწერილი რიცხვი არ გამოიყენო.

მობილურზე ბარათები ერთმანეთის ქვეშაა, გამოყოფილი გეგმა პირველია.

გადამრთველი ნამდვილი switch-ია: role="switch", aria-checked, Space-ით მართვადი.

მზადაა, როცა გადართვა სამივე ფასს და წლიური ჯამის ხაზებს ცვლის და ყველა რიცხვი მხოლოდ
გეგმები_json-იდან მოდის.
```

---

### UI-05 · Testimonial marquee / შეფასებების marquee
`v0` `lovable` `bolt` `cursor` — testimonials, social-proof

**EN**
```
Build one testimonials section in {{stack}} as two infinite horizontal marquees.

Heading centred: h2 "{{section_title}}".

Data: {{testimonials_json}} — each item has quote, name, role, company, avatar_url.

Row 1 scrolls left, row 2 scrolls right, both at a constant {{speed_px_per_second}}px per second.
Split the items between the rows; duplicate each row's content once so the loop has no visible seam.
Each card: 360px wide, 16px radius, the quote in 16px (clamp to 5 lines with an ellipsis), then a
row with a 40px round avatar, name in bold and "role, company" muted.

Both edges of the section fade to the background with a 120px mask gradient.

Hovering a row pauses that row only. With prefers-reduced-motion, NEVER animate: show the cards
as a static, horizontally scrollable row with scroll-snap.

Use CSS animation (transform: translateX) — no JavaScript scroll loop, no setInterval.

Done when: watching one full loop, you cannot see where the content repeats, and the CPU stays idle
when the tab is in the background.
```

**KA**
```
ააწყვე ერთი შეფასებების სექცია ორი უსასრულო ჰორიზონტალური marquee-ს სახით, სტეკი: {{სტეკი}}.

სათაური ცენტრში: h2 „{{სექციის_სათაური}}“.

მონაცემები: {{შეფასებები_json}} — თითოეულს აქვს quote, name, role, company, avatar_url.

პირველი რიგი მარცხნივ მოძრაობს, მეორე — მარჯვნივ, ორივე მუდმივი სიჩქარით, {{სიჩქარე}}px წამში.
ელემენტები რიგებს შორის გაანაწილე; თითოეული რიგის შიგთავსი ერთხელ გააორმაგე, რომ ციკლის გადაბმა
არ ჩანდეს. ყოველი ბარათი: 360px სიგანე, 16px მომრგვალება, ციტატა 16px-ით (მაქსიმუმ 5 ხაზი,
ბოლოში მრავალწერტილით), ქვემოთ რიგი — 40px მრგვალი ავატარი, სახელი მუქად და „თანამდებობა, კომპანია“
მკრთალად.

სექციის ორივე კიდე ფონში ქრება 120px-იანი mask-გრადიენტით.

რიგზე hover მხოლოდ ამ რიგს აჩერებს. prefers-reduced-motion-ის დროს არაფერი იმოძრაოს: აჩვენე
ბარათები სტატიკურ, ჰორიზონტალურად სქროლვად რიგად scroll-snap-ით.

გამოიყენე CSS ანიმაცია (transform: translateX) — JavaScript-ის სქროლის ციკლი და setInterval არ
გამოიყენო.

ციტატები ზუსტად ისე აჩვენე, როგორც მონაცემებშია — არ შეცვალო.

მზადაა, როცა სრული ციკლის ყურებისას ვერ ხედავ, სად მეორდება შიგთავსი, და ფონურ ტაბში პროცესორი
არ იტვირთება.
```

---

### UI-06 · FAQ accordion / FAQ აკორდეონი
`v0` `lovable` `bolt` `cursor` — faq, accordion

**EN**
```
Build one FAQ section in {{stack}}.

Layout, desktop: two columns, 1/3 and 2/3. Left column, sticky at top: 96px: h2 "{{section_title}}",
one muted line, and a text link "{{contact_link_text}}" to {{contact_url}}. Right column: the accordion.
Mobile: one column, heading on top, not sticky.

Data: {{faq_json}} — array of { question, answer }. Answers may contain links.

Accordion behaviour: one item open at a time; the first one is open on load. Opening animates height
from 0 to auto over 250ms with grid-template-rows 0fr → 1fr — no fixed max-height hack. A plus icon
rotates 45° into an ×.

Build it on <details>/<summary> or on buttons with aria-expanded and aria-controls — either way, it
must work with Tab, Enter and Space, and every answer must be in the HTML for search engines.

Add FAQPage JSON-LD generated from the same faq_json.

Done when: the answer text is present in view-source, and opening a long answer causes no layout
jump in the left column.
```

**KA**
```
ააწყვე ერთი FAQ სექცია, სტეკი: {{სტეკი}}.

დესკტოპზე ორი სვეტია, 1/3 და 2/3. მარცხენა სვეტი sticky-ა (top: 96px): h2 „{{სექციის_სათაური}}“,
ერთი მკრთალი ხაზი და ტექსტური ბმული „{{კონტაქტის_ბმულის_ტექსტი}}“, მისამართით {{კონტაქტის_ბმული}}.
მარჯვენა სვეტში აკორდეონია. მობილურზე ერთი სვეტია: სათაური ზემოთ, sticky-ს გარეშე.

მონაცემები: {{faq_json}} — მასივი { question, answer }. პასუხებში შეიძლება ბმულები იყოს.

აკორდეონის ქცევა: ერთდროულად მხოლოდ ერთი ელემენტია გახსნილი; ჩატვირთვისას პირველია ღია.
გახსნისას სიმაღლე 0-დან auto-მდე 250ms-ში იცვლება grid-template-rows 0fr → 1fr-ით — ფიქსირებული
max-height-ის ხრიკი არ გამოიყენო. პლიუსის იკონი 45°-ით ბრუნდება და ×-ად იქცევა.

ააგე <details>/<summary>-ზე ან ღილაკებზე aria-expanded-ით და aria-controls-ით — ორივე შემთხვევაში
Tab-ით, Enter-ით და Space-ით უნდა მუშაობდეს, და ყველა პასუხი HTML-ში უნდა იყოს საძიებო
სისტემებისთვის.

დაამატე FAQPage JSON-LD, იმავე faq_json-იდან აგებული.

მზადაა, როცა პასუხის ტექსტი view-source-ში ჩანს და გრძელი პასუხის გახსნა მარცხენა სვეტს არ
ახტუნებს.
```

---

### UI-07 · Sticky navbar that condenses on scroll / სქროლზე შეკუმშვადი sticky navbar
`v0` `lovable` `bolt` `cursor` — navigation, header

**EN**
```
Build one site header in {{stack}}.

Content: logo {{logo}} on the left; links {{nav_links}} in the centre; on the right a text link
"{{login_text}}" and a primary button "{{cta}}".

States:
- At the top of the page: full width, 80px tall, transparent background, no border.
- After 24px of scroll: it condenses into a floating pill — max-width 960px, centred, 12px from the
  top, 56px tall, background {{background}} at 70% opacity with backdrop-blur 12px, 1px border at
  10% opacity, fully rounded. Transition 300ms ease.
Detect the scroll with an IntersectionObserver on a 1px sentinel, not a scroll listener.

Mobile (<768px): logo and a menu button only. The menu opens a full-screen sheet with the links in
32px type, staggered in at 40ms each. Lock body scroll while it is open; Escape closes it; focus
returns to the menu button.

The current page's link has aria-current="page" and a visible indicator.

Done when: scrolling 24px down and back up toggles the two states with no layout shift in the
content below.
```

**KA**
```
ააწყვე საიტის ერთი header, სტეკი: {{სტეკი}}.

შიგთავსი: მარცხნივ ლოგო {{ლოგო}}; ცენტრში ბმულები {{ნავიგაციის_ბმულები}}; მარჯვნივ ტექსტური ბმული
„{{შესვლის_ტექსტი}}“ და მთავარი ღილაკი „{{ღილაკი}}“.

მდგომარეობები:
- გვერდის თავში: მთელ სიგანეზე, 80px სიმაღლე, გამჭვირვალე ფონი, ჩარჩოს გარეშე.
- 24px სქროლის შემდეგ მცურავ pill-ად იკუმშება — max-width 960px, ცენტრში, ზემოდან 12px-ზე,
  56px სიმაღლე, ფონი {{ფონი}} 70% გამჭვირვალობით და backdrop-blur 12px, 1px ჩარჩო 10%
  გამჭვირვალობით, სრულად მომრგვალებული. გადასვლა 300ms ease.
სქროლი დაადგინე IntersectionObserver-ით 1px-იან sentinel-ზე და არა scroll listener-ით.

მობილურზე (<768px) მხოლოდ ლოგო და მენიუს ღილაკია. მენიუ სრულეკრანიან ფანჯარას ხსნის, ბმულები
32px-ით, თითოეული 40ms დაყოვნებით შემოდის. გახსნილ მდგომარეობაში body-ს სქროლი დაბლოკე; Escape
ხურავს; ფოკუსი მენიუს ღილაკს უბრუნდება.

მიმდინარე გვერდის ბმულს აქვს aria-current="page" და ხილული მაჩვენებელი.

მზადაა, როცა 24px-ით ქვემოთ და უკან სქროლი ორ მდგომარეობას შორის გადართავს და ქვემოთ მდგარი
შიგთავსი ადგილიდან არ იძვრის.
```

---

### UI-08 · Animated stats band / ანიმირებული სტატისტიკის ზოლი
`v0` `lovable` `bolt` `cursor` — stats, numbers

**EN**
```
Build one stats band in {{stack}}.

Four stats in a row from {{stats_json}} — each { value, prefix, suffix, label }. Example item:
{ "value": 12000, "prefix": "", "suffix": "+", "label": "{{example_label}}" }.

Each stat: the number in {{display_font}}, 64px, weight 700, tabular-nums; the label below in 14px,
muted, uppercase, letter-spacing 0.08em. Thin vertical dividers between stats on desktop. Mobile:
2×2 grid, no dividers.

Count-up: when the band is 40% in view (IntersectionObserver), each number counts from 0 to its value
over 1400ms with an ease-out curve, once only. Format with Intl.NumberFormat("{{locale}}"). Reserve
the final width from the start so the layout never shifts while counting. With prefers-reduced-motion,
show the final values immediately.

The real values must be in the HTML (screen readers and no-JS visitors see the final numbers).

Done when: scrolling the band into view twice runs the count only once, and nothing around the band
moves while it counts.
```

**KA**
```
ააწყვე ერთი სტატისტიკის ზოლი, სტეკი: {{სტეკი}}.

ოთხი მაჩვენებელი ერთ რიგში, {{სტატისტიკა_json}}-იდან — თითოეული { value, prefix, suffix, label }.
მაგალითი: { "value": 12000, "prefix": "", "suffix": "+", "label": "{{ლეიბლის_მაგალითი}}" }.

ყოველი მაჩვენებელი: რიცხვი შრიფტით {{სათაურის_შრიფტი}}, 64px, weight 700, tabular-nums; ქვემოთ
ლეიბლი 14px-ით, მკრთალად, დიდი ასოებით (ლათინურისთვის), letter-spacing 0.08em. დესკტოპზე
მაჩვენებლებს შორის თხელი ვერტიკალური გამყოფებია. მობილურზე 2×2 ბადეა, გამყოფების გარეშე.

ათვლა: როცა ზოლის 40% ხილვადია (IntersectionObserver), თითოეული რიცხვი 0-დან თავის მნიშვნელობამდე
1400ms-ში ითვლება, ease-out მრუდით, მხოლოდ ერთხელ. ფორმატი: Intl.NumberFormat("{{ლოკალი}}").
საბოლოო სიგანე თავიდანვე დაიტოვე, რომ ათვლისას განლაგება არ იძვროდეს. prefers-reduced-motion-ის
დროს საბოლოო მნიშვნელობები მაშინვე აჩვენე.

რეალური მნიშვნელობები HTML-ში უნდა იყოს — ეკრანის წამკითხველიც და JS-ის გარეშე შემოსულიც საბოლოო
რიცხვებს ხედავს.

მზადაა, როცა ზოლის ორჯერ ჩამოსქროლვისას ათვლა მხოლოდ ერთხელ ხდება და ზოლის გარშემო არაფერი
მოძრაობს.
```

---

### UI-09 · Footer with newsletter signup / Footer newsletter-ის ფორმით
`v0` `lovable` `bolt` `cursor` — footer, newsletter

**EN**
```
Build one site footer in {{stack}}.

Top row: on the left, the logo {{logo}} and one line "{{tagline}}"; on the right, a newsletter form —
an email input with placeholder "{{email_placeholder}}" and a button "{{subscribe_text}}" joined into
one pill-shaped control.

Middle: link columns from {{columns_json}} — each { title, links: [{ label, href }] }. Desktop: up to 4
columns. Mobile: each column becomes a collapsible group.

Bottom row, separated by a 1px line: "© {{year}} {{company}}" on the left; social icons
({{socials}}) on the right, 20px, each with an aria-label.

Form behaviour: validate the email with the browser's type="email" plus a check on submit. States:
idle, loading (spinner inside the button, button disabled), success (the form is replaced by
"{{success_text}}"), error (message under the input, announced with aria-live="polite"). POST to
{{endpoint}}; if no endpoint is given, simulate it with a 800ms delay and say so in a code comment.

Done when: submitting an invalid email shows an error without a network request, and a valid one
reaches the success state.
```

**KA**
```
ააწყვე საიტის ერთი footer, სტეკი: {{სტეკი}}.

ზედა რიგი: მარცხნივ ლოგო {{ლოგო}} და ერთი ხაზი „{{სლოგანი}}“; მარჯვნივ newsletter-ის ფორმა —
email-ის ველი placeholder-ით „{{email_placeholder}}“ და ღილაკი „{{გამოწერის_ტექსტი}}“, ერთ
pill-ფორმის ელემენტად გაერთიანებული.

შუაში ბმულების სვეტები {{სვეტები_json}}-იდან — თითოეული { title, links: [{ label, href }] }.
დესკტოპზე მაქსიმუმ 4 სვეტი. მობილურზე ყოველი სვეტი ჩაკეცვად ჯგუფად იქცევა.

ქვედა რიგი, 1px ხაზით გამოყოფილი: მარცხნივ „© {{წელი}} {{კომპანია}}“; მარჯვნივ სოციალური
იკონები ({{სოციალური_ქსელები}}), 20px, თითოეულს aria-label-ით.

ფორმის ქცევა: email შეამოწმე ბრაუზერის type="email"-ით და დამატებით გაგზავნისას. მდგომარეობები:
საწყისი, იტვირთება (spinner ღილაკში, ღილაკი გამორთულია), წარმატება (ფორმის ადგილას ჩნდება
„{{წარმატების_ტექსტი}}“), შეცდომა (შეტყობინება ველის ქვეშ, aria-live="polite"-ით). POST გააგზავნე
{{endpoint}}-ზე; თუ endpoint მითითებული არ არის, 800ms დაყოვნებით მოახდინე სიმულაცია და კოდის
კომენტარში ეს დაწერე.

მზადაა, როცა არასწორი email-ის გაგზავნა შეცდომას აჩვენებს ქსელური მოთხოვნის გარეშე, სწორი კი
წარმატების მდგომარეობამდე მიდის.
```

---

### UI-10 · Remix two references into one section / ორი რეფერენსის შერწყმა ერთ სექციაში
`v0` `lovable` `bolt` `cursor` `claude` — references, remix

**EN**
```
I am building a {{section_type}} section for {{project}}. I will show you two references. Do not copy
either of them. Take one named principle from each and apply both to my content.

Reference A: {{reference_a}} (screenshot or URL)
From A, take ONLY: {{principle_from_a}}
— for example "the headline sits bottom-left and the image bleeds off the right edge".

Reference B: {{reference_b}}
From B, take ONLY: {{principle_from_b}}
— for example "the button fills from left to right on hover in 300ms".

Everything else — colours, fonts, copy, imagery, icons — comes from my brand, not from the references:
colours {{brand_colours}}, font {{brand_font}}, copy {{copy}}.

Before writing code, write 3 lines:
1. the principle from A, in your own words, as a layout rule with numbers
2. the principle from B, in your own words, as a behaviour rule with numbers
3. one place where the two could conflict and how you resolve it

Then build the section in {{stack}}. NEVER reuse text, logos, illustrations or photos from the
references.

Done when: someone who knows reference A would recognise the layout idea but not the page.
```

**KA**
```
ვაწყობ {{სექციის_ტიპი}} სექციას პროექტისთვის: {{პროექტი}}. გაჩვენებ ორ რეფერენსს. არცერთი არ
გადააკოპირო. თითოეულიდან აიღე ერთი დასახელებული პრინციპი და ორივე ჩემს შიგთავსს მოარგე.

რეფერენსი A: {{რეფერენსი_a}} (სქრინშოტი ან ბმული)
A-დან აიღე მხოლოდ: {{პრინციპი_a}}
— მაგალითად: „სათაური ქვედა მარცხენა კუთხეშია, სურათი კი მარჯვენა კიდეს სცდება“.

რეფერენსი B: {{რეფერენსი_b}}
B-დან აიღე მხოლოდ: {{პრინციპი_b}}
— მაგალითად: „hover-ზე ღილაკი მარცხნიდან მარჯვნივ ივსება 300ms-ში“.

დანარჩენი ყველაფერი — ფერები, შრიფტები, ტექსტი, სურათები, იკონები — ჩემი ბრენდიდან მოდის და არა
რეფერენსებიდან: ფერები {{ბრენდის_ფერები}}, შრიფტი {{ბრენდის_შრიფტი}}, ტექსტი {{ტექსტი}}.

კოდის დაწერამდე დაწერე 3 ხაზი:
1. A-ს პრინციპი შენი სიტყვებით, განლაგების წესად, რიცხვებით
2. B-ს პრინციპი შენი სიტყვებით, ქცევის წესად, რიცხვებით
3. ერთი ადგილი, სადაც ეს ორი შეიძლება ერთმანეთს დაეჯახოს, და როგორ გადაწყვეტ

შემდეგ ააწყვე სექცია, სტეკი: {{სტეკი}}. რეფერენსებიდან ტექსტი, ლოგო, ილუსტრაცია და ფოტო არასოდეს
გამოიყენო.

მზადაა, როცა A რეფერენსის მცოდნე განლაგების იდეას იცნობს, გვერდს კი — ვერა.
```
