# Landing pages / ლენდინგები

A whole landing page is the one place where a single prompt has to carry several sections, so every
entry here is a page brief, not a wish: who the page is for, the one action it pushes, the section
order with a job for each section, the visual system, and what to leave out. The section order is
the argument of the page. If you cannot say what a section proves, cut it.
For a page that has to be exactly right, build it section by section with `sections.md` instead and
use these briefs to fix the order and the visual system first.

მთლიანი ლენდინგი ერთადერთი შემთხვევაა, როცა ერთ პრომპტს რამდენიმე სექციის ტარება უწევს, ამიტომ
ყოველი ჩანაწერი აქ გვერდის ბრიფია და არა სურვილი: ვისთვისაა გვერდი, რა ერთ მოქმედებას უბიძგებს,
სექციების თანმიმდევრობა თითოეულის ფუნქციით, ვიზუალური სისტემა და რა არ უნდა იყოს გვერდზე.
სექციების თანმიმდევრობა გვერდის არგუმენტია. თუ ვერ ამბობ, რას ამტკიცებს სექცია, ამოიღე.
გვერდისთვის, რომელიც ზუსტად უნდა გამოვიდეს, ჯერ ამ ბრიფებით დააფიქსირე თანმიმდევრობა და ვიზუალური
სისტემა, შემდეგ კი სექცია-სექცია ააწყვე `sections.md`-ით.

---

### LP-01 · SaaS product landing page / SaaS პროდუქტის ლენდინგი
`v0` `lovable` `bolt` — saas, b2b

**EN**
```
Build a one-page landing site for {{product}} in {{stack}}.

Who it is for: {{audience}}. The one action: "{{primary_cta}}". Every section ends by making that
action easier, not by introducing a second one.

Sections, in this order, each with its job:
1. Header — logo, 4 anchor links, the CTA. Condenses on scroll.
2. Hero — states the outcome in under 10 words: "{{headline}}". Product screenshot on the right.
3. Logo strip — "{{logo_strip_label}}" and 6 greyscale customer logos. Proves others trust it.
4. Problem — three short cards, each one pain the audience has today: {{pains}}.
5. How it works — 3 numbered steps with a small visual each. Proves it is simple.
6. Features — bento grid of 4. Proves it is complete.
7. Testimonials — 3 quotes with names and roles. Proves it works for people like them.
8. Pricing — 3 plans, monthly/yearly toggle, middle plan highlighted.
9. FAQ — 6 questions, the objections that stop a purchase: {{objections}}.
10. Final CTA — one sentence and the button, on an accent-coloured band.
11. Footer.

Visual system: background {{background}}, text {{text_colour}}, one accent {{accent}}, font {{font}}.
Section padding 120px desktop / 72px mobile. Max content width 1200px. Radius 16px everywhere.
Motion: each section fades up 16px once when it enters the viewport; nothing else animates by default.

Write all copy from: {{product_context}}. Short sentences. Name outcomes with numbers where the
context gives them; NEVER invent statistics, customer names or logos — use clearly marked
placeholders instead.

Done when: every section has a single h2, the page has a single h1, and Lighthouse accessibility
is 95 or higher.
```

**KA**
```
ააწყვე ერთგვერდიანი ლენდინგი პროდუქტისთვის {{პროდუქტი}}, სტეკი: {{სტეკი}}.

ვისთვისაა: {{აუდიტორია}}. ერთადერთი მოქმედება: „{{მთავარი_ღილაკი}}“. ყოველი სექცია ამ მოქმედებას
აადვილებს და მეორე მოქმედებას არ ამატებს.

სექციები ამ თანმიმდევრობით, თითოეული თავისი ფუნქციით:
1. Header — ლოგო, 4 შიდა ბმული, ღილაკი. სქროლისას იკუმშება.
2. Hero — შედეგს 10 სიტყვაზე ნაკლებით ამბობს: „{{სათაური}}“. მარჯვნივ პროდუქტის სქრინშოტი.
3. ლოგოების ზოლი — „{{ლოგოების_წარწერა}}“ და კლიენტის 6 ნაცრისფერი ლოგო. ამტკიცებს, რომ სხვებიც ენდობიან.
4. პრობლემა — სამი მოკლე ბარათი, თითოეულში აუდიტორიის ერთი დღევანდელი პრობლემა: {{პრობლემები}}.
5. როგორ მუშაობს — 3 დანომრილი ეტაპი, თითოეულს პატარა ვიზუალით. ამტკიცებს, რომ მარტივია.
6. ფიჩერები — 4-ელემენტიანი bento-ბადე. ამტკიცებს, რომ სრულყოფილია.
7. შეფასებები — 3 ციტატა სახელით და თანამდებობით. ამტკიცებს, რომ მათნაირებს უმუშავებს.
8. ფასები — 3 გეგმა, თვიური/წლიური გადამრთველი, შუა გეგმა გამოყოფილი.
9. FAQ — 6 კითხვა, ის წინააღმდეგობები, რაც ყიდვას აჩერებს: {{წინააღმდეგობები}}.
10. ბოლო CTA — ერთი წინადადება და ღილაკი, აქცენტის ფერის ზოლზე.
11. Footer.

ვიზუალური სისტემა: ფონი {{ფონი}}, ტექსტი {{ტექსტის_ფერი}}, ერთი აქცენტი {{აქცენტი}}, შრიფტი {{შრიფტი}}.
სექციის padding 120px დესკტოპზე / 72px მობილურზე. შიგთავსის მაქსიმალური სიგანე 1200px. მომრგვალება
ყველგან 16px. მოძრაობა: ყოველი სექცია ერთხელ, ხილვადობის არეში შესვლისას, 16px-ით ამოდის და
იკვეთება; ნაგულისხმევად სხვა არაფერი მოძრაობს.

მთელი ტექსტი დაწერე ამ კონტექსტიდან: {{პროდუქტის_კონტექსტი}}. მოკლე წინადადებები. შედეგები
რიცხვებით დაასახელე, სადაც კონტექსტი ამას იძლევა; სტატისტიკას, კლიენტის სახელებს და ლოგოებს არასოდეს
მოიგონებ — მათ ნაცვლად აშკარად მონიშნული placeholder-ები ჩასვი. ტექსტი დაწერე ბუნებრივ ქართულად,
სიტყვასიტყვითი თარგმანის ინტონაციის გარეშე.

მზადაა, როცა ყოველ სექციას ერთი h2 აქვს, გვერდს — ერთი h1, და Lighthouse-ის accessibility
ქულა 95 ან მეტია.
```

---

### LP-02 · Restaurant or café page / რესტორნის ან კაფეს გვერდი
`v0` `lovable` `bolt` — restaurant, local-business

**EN**
```
Build a one-page site for {{venue_name}}, a {{venue_type}} in {{city}}, in {{stack}}.

The one action: book a table (or call). The phone number {{phone}} is a tap-to-call link everywhere it
appears, and a "Book a table" button stays fixed at the bottom of the screen on mobile.

Sections:
1. Hero — full-bleed photo {{hero_photo}} with a dark gradient from the bottom; venue name in a large
   serif, one line on what the place is, opening hours today (computed from the hours data).
2. Menu highlights — 6 dishes from {{dishes_json}} (name, short description, price in {{currency}}),
   as a two-column list with dotted leaders between name and price. Not cards.
3. The place — two photos and three short paragraphs about the room, the kitchen, the people.
4. Hours and location — the week's hours from {{hours_json}} with today highlighted; the address
   {{address}}; an embedded map; a "Get directions" link.
5. Booking — a form: name, phone, date, time, number of guests (1–12). Submit to {{booking_endpoint}}
   or render a confirmation screen if none is given.
6. Footer — Instagram, Facebook, address, phone.

Visual system: warm off-white background {{background}}, near-black text, one accent {{accent}};
a serif for headings ({{heading_font}}) and a plain sans for body. Photos carry the mood: no
illustrations, no icons larger than 20px.

Mark the page up with Restaurant JSON-LD (name, address, phone, hours, servesCuisine, priceRange).

Done when: on a phone, the booking button is reachable with one thumb from any scroll position and
the phone number dials when tapped.
```

**KA**
```
ააწყვე ერთგვერდიანი საიტი დაწესებულებისთვის {{დაწესებულება}} — {{დაწესებულების_ტიპი}} ქალაქში
{{ქალაქი}}, სტეკი: {{სტეკი}}.

ერთადერთი მოქმედება: მაგიდის დაჯავშნა (ან დარეკვა). ტელეფონის ნომერი {{ტელეფონი}} ყველგან, სადაც
ჩანს, tap-to-call ბმულია, ხოლო მობილურზე „მაგიდის დაჯავშნა“ ღილაკი ეკრანის ბოლოში ფიქსირებულად დგას.

სექციები:
1. Hero — მთელ ეკრანზე ფოტო {{მთავარი_ფოტო}}, ქვემოდან მუქი გრადიენტით; დაწესებულების სახელი დიდი
   serif-შრიფტით, ერთი ხაზი იმაზე, რა ადგილია, და დღევანდელი სამუშაო საათები (საათების
   მონაცემებიდან გამოთვლილი).
2. მენიუს გამორჩეული კერძები — 6 კერძი {{კერძები_json}}-იდან (სახელი, მოკლე აღწერა, ფასი —
   {{ვალუტა}}), ორსვეტიან სიად, სახელსა და ფასს შორის წერტილოვანი ხაზით. ბარათები არა.
3. ადგილი — ორი ფოტო და სამი მოკლე აბზაცი დარბაზზე, სამზარეულოზე და ადამიანებზე.
4. საათები და მისამართი — კვირის საათები {{საათები_json}}-იდან, დღევანდელი დღე გამოყოფილია;
   მისამართი {{მისამართი}}; ჩაშენებული რუკა; ბმული „მარშრუტი“.
5. ჯავშანი — ფორმა: სახელი, ტელეფონი, თარიღი, დრო, სტუმრების რაოდენობა (1–12). გაგზავნე
   {{ჯავშნის_endpoint}}-ზე, ან, თუ არ არის მითითებული, დადასტურების ეკრანი აჩვენე.
6. Footer — Instagram, Facebook, მისამართი, ტელეფონი.

ვიზუალური სისტემა: თბილი, მოთეთრო ფონი {{ფონი}}, თითქმის შავი ტექსტი, ერთი აქცენტი {{აქცენტი}};
სათაურებისთვის serif ({{სათაურის_შრიფტი}}), ტექსტისთვის მარტივი sans. განწყობას ფოტოები ქმნის:
ილუსტრაციები არ გამოიყენო, იკონები არაუმეტეს 20px-ისა.

დაამატე Restaurant JSON-LD (სახელი, მისამართი, ტელეფონი, საათები, servesCuisine, priceRange).
ტექსტები დაწერე ბუნებრივ ქართულად, სიტყვასიტყვითი თარგმანის ინტონაციის გარეშე.

მზადაა, როცა ტელეფონზე ჯავშნის ღილაკი ერთი ცერით მიწვდომადია სქროლის ნებისმიერ ადგილას, ნომერზე
შეხება კი ზარს რთავს.
```

---

### LP-03 · Real estate development page / საცხოვრებელი კომპლექსის გვერდი
`v0` `lovable` `bolt` — real-estate, lead-gen

**EN**
```
Build a landing page for {{project_name}}, a residential development in {{district}}, {{city}}, in
{{stack}}.

The one action: request a viewing or a callback. The lead form appears twice — in the hero and at
the end — and both submit to {{lead_endpoint}} with a hidden field saying which one was used.

Sections:
1. Hero — full-bleed render {{hero_render}}; project name, one line on the location advantage,
   "from {{price_from}} {{currency}}/m²", and the short lead form (name, phone, consent checkbox).
2. Key facts — 4 numbers in a row: floors, apartments, completion date {{completion}}, distance to
   {{landmark}}.
3. Apartments — a filterable grid from {{units_json}} (type, rooms, area_m2, floor, price, status,
   plan_image). Filters: rooms (1/2/3/4+), area range, status (available/reserved/sold). Sold units
   stay visible but greyed out. Clicking a unit opens its floor plan in a modal.
4. Location — map with nearby points from {{points_json}} (school, metro, park, shopping) and walking
   minutes for each.
5. Construction progress — a horizontal timeline of dated photos.
6. Developer — logo, years on the market, 3 completed projects with photos.
7. Final form — the full form: name, phone, email, preferred apartment type, message.
8. Footer.

Visual system: calm and expensive. Background {{background}}, text {{text_colour}}, accent {{accent}}
used only on buttons and the active filter. Large photography, generous whitespace, thin dividers.

NEVER show a price, a date or a unit status that is not in the data. Render a "price on request" label
where price is null.

Done when: filtering to "2 rooms, available" shows only those units, and both forms send a request
with the correct source field.
```

**KA**
```
ააწყვე ლენდინგი პროექტისთვის {{პროექტის_სახელი}} — საცხოვრებელი კომპლექსი, {{უბანი}}, {{ქალაქი}};
სტეკი: {{სტეკი}}.

ერთადერთი მოქმედება: დათვალიერებაზე ან უკუზარზე მოთხოვნა. ფორმა ორჯერ ჩანს — hero-ში და ბოლოში — და
ორივე {{endpoint}}-ზე იგზავნება დამალული ველით, რომელიც მიუთითებს, რომელი ფორმა გამოიყენეს.

სექციები:
1. Hero — მთელ ეკრანზე რენდერი {{მთავარი_რენდერი}}; პროექტის სახელი, ერთი ხაზი მდებარეობის
   უპირატესობაზე, „{{ფასი_დან}} {{ვალუტა}}/მ²-დან“ და მოკლე ფორმა (სახელი, ტელეფონი, თანხმობის ველი).
2. მთავარი ფაქტები — 4 რიცხვი ერთ რიგში: სართულები, ბინები, დასრულების თარიღი {{დასრულება}},
   მანძილი {{ორიენტირი}}-მდე.
3. ბინები — ფილტრებიანი ბადე {{ბინები_json}}-იდან (type, rooms, area_m2, floor, price, status,
   plan_image). ფილტრები: ოთახები (1/2/3/4+), ფართის დიაპაზონი, სტატუსი (თავისუფალი / დაჯავშნილი /
   გაყიდული). გაყიდული ბინები ჩანს, მაგრამ ნაცრისფერია. ბინაზე დაჭერა მის გეგმას modal-ში ხსნის.
4. მდებარეობა — რუკა ახლომდებარე ობიექტებით {{ობიექტები_json}}-იდან (სკოლა, მეტრო, პარკი, მაღაზიები)
   და ფეხით სავალი წუთები თითოეულამდე.
5. მშენებლობის პროგრესი — თარიღიანი ფოტოების ჰორიზონტალური ტაიმლაინი.
6. დეველოპერი — ლოგო, ბაზარზე ყოფნის წლები, 3 დასრულებული პროექტი ფოტოებით.
7. ბოლო ფორმა — სრული ფორმა: სახელი, ტელეფონი, email, სასურველი ბინის ტიპი, შეტყობინება.
8. Footer.

ვიზუალური სისტემა: მშვიდი და ძვირადღირებული. ფონი {{ფონი}}, ტექსტი {{ტექსტის_ფერი}}, აქცენტი
{{აქცენტი}} მხოლოდ ღილაკებზე და აქტიურ ფილტრზე. დიდი ფოტოები, ბევრი თავისუფალი სივრცე, თხელი
გამყოფები.

ფასს, თარიღს ან ბინის სტატუსს, რომელიც მონაცემებში არ არის, არასოდეს აჩვენებ. სადაც price null-ია,
დაწერე „ფასი მოთხოვნით“. ტექსტები დაწერე ბუნებრივ ქართულად, სიტყვასიტყვითი თარგმანის ინტონაციის
გარეშე.

მზადაა, როცა „2 ოთახი, თავისუფალი“ ფილტრი მხოლოდ ასეთ ბინებს აჩვენებს და ორივე ფორმა მოთხოვნას
სწორი წყაროს ველით აგზავნის.
```

---

### LP-04 · Personal portfolio / პირადი პორტფოლიო
`v0` `lovable` `bolt` `cursor` — portfolio, personal

**EN**
```
Build a personal portfolio site for {{name}}, a {{profession}}, in {{stack}}.

The one action: get in touch about work. An email link {{email}} and a "{{cta}}" button.

Sections:
1. Intro — no hero image. Name small, then one large sentence (48–72px, fluid) that says what
   {{name}} does and for whom: write it from {{bio}}. Current status line: "{{availability}}".
2. Selected work — 4 to 6 projects from {{projects_json}} (title, year, role, one-line result,
   cover_image, url). Large cover images in a single column on mobile and an asymmetric two-column
   layout on desktop (alternate a wide and a narrow image per row). On hover, the cover scales to
   1.03 and the title underlines.
3. About — a portrait {{portrait}}, three short paragraphs, and a plain list of tools.
4. Experience — a list: years · company · role. No timeline graphics.
5. Contact — the large email address as a link, plus {{socials}}.

Visual system: {{mood}}. Background {{background}}, text {{text_colour}}, one accent {{accent}} used
only for links. One typeface family {{font}} in two weights.

Each project gets its own page at /work/{{slug}} built from the same data, with a cover, the brief,
3 to 6 images and the result.

Done when: the home page loads under 1MB on first view (lazy-load every image below the fold) and
each project page is reachable by URL.
```

**KA**
```
ააწყვე პირადი პორტფოლიოს საიტი — {{სახელი}}, {{პროფესია}}; სტეკი: {{სტეკი}}.

ერთადერთი მოქმედება: სამუშაოზე დაკავშირება. email-ის ბმული {{email}} და ღილაკი „{{ღილაკი}}“.

სექციები:
1. შესავალი — hero-სურათის გარეშე. სახელი პატარად, შემდეგ ერთი დიდი წინადადება (48–72px, fluid),
   რომელიც ამბობს, რას აკეთებს {{სახელი}} და ვისთვის: დაწერე {{ბიოგრაფია}}-დან. მიმდინარე
   სტატუსის ხაზი: „{{ხელმისაწვდომობა}}“.
2. შერჩეული ნამუშევრები — 4-დან 6-მდე პროექტი {{პროექტები_json}}-იდან (title, year, role,
   ერთხაზიანი შედეგი, cover_image, url). დიდი ყდის სურათები: მობილურზე ერთ სვეტად, დესკტოპზე
   ასიმეტრიულ ორ სვეტად (ყოველ რიგში მონაცვლეობით ფართო და ვიწრო). hover-ზე ყდა 1.03-მდე
   დიდდება და სათაური ხაზგასმული ხდება.
3. ჩემ შესახებ — პორტრეტი {{პორტრეტი}}, სამი მოკლე აბზაცი და ხელსაწყოების მარტივი სია.
4. გამოცდილება — სია: წლები · კომპანია · როლი. ტაიმლაინის გრაფიკის გარეშე.
5. კონტაქტი — დიდი email-მისამართი ბმულად და {{სოციალური_ქსელები}}.

ვიზუალური სისტემა: {{განწყობა}}. ფონი {{ფონი}}, ტექსტი {{ტექსტის_ფერი}}, ერთი აქცენტი {{აქცენტი}}
მხოლოდ ბმულებზე. ერთი შრიფტის ოჯახი {{შრიფტი}} ორ წონაში.

ყოველ პროექტს აქვს საკუთარი გვერდი /work/{{slug}}, იმავე მონაცემებიდან აგებული: ყდა, ბრიფი, 3-დან
6-მდე სურათი და შედეგი. ტექსტები დაწერე ბუნებრივ ქართულად, სიტყვასიტყვითი თარგმანის ინტონაციის
გარეშე.

მზადაა, როცა მთავარი გვერდი პირველ ჩატვირთვაზე 1MB-ზე ნაკლებს იწერს (ეკრანის ქვემოთ მდგარი ყველა
სურათი lazy-load-ით) და ყოველი პროექტის გვერდი URL-ით იხსნება.
```

---

### LP-05 · Event or conference page / ღონისძიების ან კონფერენციის გვერდი
`v0` `lovable` `bolt` — event, tickets

**EN**
```
Build a landing page for {{event_name}}, {{event_dates}}, {{venue}}, {{city}}, in {{stack}}.

The one action: buy a ticket. The ticket button links to {{ticket_url}}.

Sections:
1. Hero — event name huge, dates and city on one line, a live countdown to {{start_datetime}}
   ({{timezone}}) showing days, hours, minutes. When the date has passed, the countdown is replaced
   by "{{live_text}}". The ticket button.
2. Speakers — grid from {{speakers_json}} (name, role, company, photo, talk_title). Photos
   greyscale, colour on hover. Clicking opens the talk title and a short bio in a modal.
3. Schedule — tabs per day from {{schedule_json}} (day, time, title, speaker, room). Times shown in
   the venue's timezone with the timezone label visible.
4. Tickets — tiers from {{tiers_json}} (name, price, currency, includes, sold_out, deadline). A tier
   past its deadline or sold out shows that state and disables its button.
5. Venue — address, map, how to get there.
6. Partners — logo grid.
7. Footer.

Visual system: {{mood}}; background {{background}}, accent {{accent}}; display font {{display_font}}.

Add Event JSON-LD with name, dates, location, offers and performer from the data.

Done when: setting the system clock past start_datetime switches the hero to the live text, and every
time in the schedule matches the data exactly.
```

**KA**
```
ააწყვე ლენდინგი ღონისძიებისთვის {{ღონისძიება}}, {{თარიღები}}, {{ადგილი}}, {{ქალაქი}}; სტეკი: {{სტეკი}}.

ერთადერთი მოქმედება: ბილეთის ყიდვა. ბილეთის ღილაკი მიდის {{ბილეთის_ბმული}}-ზე.

სექციები:
1. Hero — ღონისძიების სახელი ძალიან დიდად, თარიღები და ქალაქი ერთ ხაზზე, ცოცხალი უკუთვლა
   {{დაწყების_დრო}}-მდე ({{დროის_სარტყელი}}): დღე, საათი, წუთი. როცა თარიღი გავა, უკუთვლის
   ადგილას ჩნდება „{{პირდაპირ_ეთერის_ტექსტი}}“. ბილეთის ღილაკი.
2. სპიკერები — ბადე {{სპიკერები_json}}-იდან (name, role, company, photo, talk_title). ფოტოები
   შავ-თეთრია, hover-ზე ფერადდება. დაჭერისას modal-ში ჩანს მოხსენების სათაური და მოკლე ბიოგრაფია.
3. პროგრამა — ტაბები დღეების მიხედვით {{პროგრამა_json}}-იდან (day, time, title, speaker, room).
   დრო ნაჩვენებია ადგილის დროის სარტყელში, სარტყლის წარწერით.
4. ბილეთები — კატეგორიები {{ბილეთები_json}}-იდან (name, price, currency, includes, sold_out,
   deadline). ვადაგასული ან გაყიდული კატეგორია ამ მდგომარეობას აჩვენებს და ღილაკი გამორთულია.
5. ადგილი — მისამართი, რუკა, როგორ მიხვიდე.
6. პარტნიორები — ლოგოების ბადე.
7. Footer.

ვიზუალური სისტემა: {{განწყობა}}; ფონი {{ფონი}}, აქცენტი {{აქცენტი}}; სათაურის შრიფტი
{{სათაურის_შრიფტი}}.

დაამატე Event JSON-LD — name, თარიღები, location, offers და performer მონაცემებიდან. ტექსტები
დაწერე ბუნებრივ ქართულად, სიტყვასიტყვითი თარგმანის ინტონაციის გარეშე.

მზადაა, როცა სისტემის საათის დაწყების დროზე გადაწევა hero-ს პირდაპირი ეთერის ტექსტზე გადართავს და
პროგრამის ყოველი დრო ზუსტად ემთხვევა მონაცემებს.
```

---

### LP-06 · Audit an existing landing page before rebuilding it / არსებული ლენდინგის აუდიტი თავიდან აწყობამდე
`claude` `gpt` — audit, conversion

**EN**
```
You are a conversion-focused web designer. Audit the landing page below before anyone rebuilds it.
Do not write code.

<page>
{{page_screenshot_or_html}}
</page>
<context>
Audience: {{audience}}
The one action the page should drive: {{primary_action}}
</context>

Output exactly these sections:

1. FIRST SCREEN — what a visitor sees without scrolling at 1440×900 and at 390×844: the headline,
   whether the action is visible, and what competes with it. Quote the actual text.
2. THE ARGUMENT — list the sections in order, and for each one write what it proves in one line, or
   "proves nothing" if it does not. Name sections to cut or move.
3. FIVE FIXES, ranked by expected effect on {{primary_action}} — for each: what to change, where,
   and why. A fix names an element, not a principle. "Improve trust" is not a fix.
4. REBUILD ORDER — the section order you would build, ready to paste into a build prompt.

Base every point on what is in the page. Where you cannot see something (load speed, analytics),
say so instead of guessing.
```

**KA**
```
შენ ხარ კონვერსიაზე ორიენტირებული ვებდიზაინერი. ქვემოთ მოცემული ლენდინგი გადახედე, სანამ ვინმე
თავიდან ააწყობს. კოდი არ დაწერო.

<page>
{{გვერდის_სქრინშოტი_ან_html}}
</page>
<context>
აუდიტორია: {{აუდიტორია}}
ერთადერთი მოქმედება, რომელსაც გვერდი უნდა უბიძგებდეს: {{მთავარი_მოქმედება}}
</context>

დააბრუნე ზუსტად ეს სექციები:

1. პირველი ეკრანი — რას ხედავს სტუმარი სქროლის გარეშე 1440×900-ზე და 390×844-ზე: სათაური, ჩანს თუ
   არა მოქმედება და რა ეჯიბრება მას. მოიყვანე რეალური ტექსტი.
2. არგუმენტი — ჩამოწერე სექციები თანმიმდევრობით და თითოეულზე ერთ ხაზში დაწერე, რას ამტკიცებს, ან
   „არაფერს ამტკიცებს“. დაასახელე, რომელი ამოიღო ან გადაიტანო.
3. ხუთი შესწორება, დალაგებული {{მთავარი_მოქმედება}}-ზე მოსალოდნელი გავლენის მიხედვით — თითოეულზე:
   რა შეიცვალოს, სად და რატომ. შესწორება ელემენტს ასახელებს და არა პრინციპს. „სანდოობის
   გაზრდა“ შესწორება არ არის.
4. აწყობის თანმიმდევრობა — სექციების რიგი, რომლითაც ააწყობდი, მზა აწყობის პრომპტში ჩასასმელად.

ყოველი პუნქტი გვერდზე ნაჩვენებს დააფუძნე. სადაც რაღაცას ვერ ხედავ (ჩატვირთვის სიჩქარე,
ანალიტიკა), პირდაპირ დაწერე და არ გამოიცნო. დაწერე ბუნებრივ ქართულად, სიტყვასიტყვითი თარგმანის
ინტონაციის გარეშე.
```
