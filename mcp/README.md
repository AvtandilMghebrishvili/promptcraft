# PromptCraft MCP · აგენტი · სქილი

PromptCraft-ის მთელი ბაზა ერთ ადგილას, Claude-ისთვის ხელსაწყოებად. როცა რამე კონკრეტულს ვაკეთებთ, Claude ბაზაში პოულობს ყველაზე ახლო და ძლიერ მაგალითებს, ითვლის რა სტრუქტურას იყენებენ საუკეთესოები და გვაძლევს იდეალურ სტრუქტურას + მზა პრომპტს.

## რა არის შიგნით

| ნაწილი | ფაილი | რას აკეთებს |
|---|---|---|
| ბაზა | `data/promptcraft.db` | SQLite + სრულტექსტური ძებნა. ~77 ათასი ჩანაწერი (PC-ზე სურათებით ~86 ათასი) |
| MCP სერვერი | `server/promptcraft_mcp.py` | 12 ხელსაწყო, მხოლოდ Python (არაფრის დაყენება არ სჭირდება) |
| დომენების სქემები | `server/domains.py` | 14 მიმართულების „იდეალური სტრუქტურა" (სექციები, ლექსიკა, შეცდომები) |
| სქილი | `skill/promptcraft-studio/SKILL.md` | Claude-ს ასწავლის სამუშაო პროცესს: იდეა → სტრუქტურა → პრომპტი → შემოწმება → შენახვა |
| აგენტი | `agents/promptcraft-architect.md` | Claude Code-ის subagent იგივე ხელსაწყოებით |
| ამწყობი | `build/build_db.py`, `build/sources.py` | ბაზას აწყობს ლოკალური საიტის ფაილებიდან, ინახავს შენს პრომპტებს და შეფასებებს |
| ტესტი | `tests/test_mcp.py` | 25 შემოწმება, ყველა ხელსაწყო stdio-ზე |

### ბაზის შემადგენლობა (ღრუბელში აწყობილი ვერსია)

| დომენი | რაოდენობა | წყარო |
|---|---|---|
| skill (Claude სქილები, აგენტები, ბრძანებები) | 53,593 | 1,001 GitHub რეპო, 90% ღია ლიცენზია |
| video (Seedance პრომპტები + 2,802 რჩევა) | 8,775 | renoise-ai/awesome-seedance-prompts (CC BY 4.0) |
| model3d | 5,008 | Kenney, kit-cidade, Khronos (CC0) |
| web / app | 2,149 / 2,034 | Superdesign, VibeFather, Lucian და სხვ. + ჩვენი |
| game | 2,129 | ღია თამაშების პრომპტები + ჩვენი ჟანრები და დემოები |
| engineering | 2,085 | mechanical-engineering-skills, CadQuarry, NopSCADlib, monoscad |
| animation | 630 | petergpt/cpp-3d-styles (MIT) |
| image | 297 (+~8,400 PC-ზე) | PromptCraft ბიბლიოთეკა, ZeroLu, YouMind; PC-ზე db_v4.js |
| explainer | 138 | doorlessai/explainer-video (MIT) |
| code / text / agents / audio | 141 | PromptCraft ბიბლიოთეკა (ორენოვანი) |

## ხელსაწყოები

| ხელსაწყო | როდის |
|---|---|
| `pc_blueprint` | **მთავარი.** კონკრეტული ამოცანა → სექციები თანმიმდევრობით (რამდენ % საუკეთესო მაგალითშია), ლექსიკა, სიგრძე, შეცდომები, ექსპერტის რჩევები, 5 მაგალითი, შესავსები შაბლონი |
| `pc_brainstorm` | ბუნდოვანი იდეა → რა მიმართულებები ჯდება, რა უნდა გადაწყდეს ჯერ, ახლო მაგალითები |
| `pc_analyze` | პრომპტის შეფასება 0-100, რა აკლია და როგორ გასწორდეს |
| `pc_search`, `pc_get`, `pc_similar`, `pc_categories` | ბაზის დათვალიერება |
| `pc_find_skills` | Claude სქილების პოვნა ამოცანისთვის (ვარსკვლავებით) |
| `pc_domain_guide`, `pc_overview` | დომენის სტრუქტურა / ბაზის მიმოხილვა |
| `pc_tools`, `pc_tool_run` | საიტის ~200 ხელსაწყოს ძებნა და გაშვება: ქართული ტექსტი (ლათინურით აკრეფილი → ქართული, რიცხვი სიტყვებით, მთავრული), დღგ 18%, ხელფასი, სესხი, IBAN, უქმე დღეები, ერთეულები, JSON/CSV/SQL, ჰეში, პაროლი, ფერები. ~95 მუშაობს პირდაპირ MCP-ში, დანარჩენი (ფაილები, კამერა, ხმა) აბრუნებს საიტის ბმულს. `PROMPTCRAFT_SITE_URL` ცვლის საიტის მისამართს |
| `pc_save`, `pc_feedback` | შენი პრომპტის შენახვა / შეფასება 1-5. **ასე „სწავლობს" ბაზა** შენს გემოვნებას: მაღალი შეფასება მაღლა წევს ძებნაში და blueprint-ში |

„ტრენინგი" აქ ნიშნავს retrieval-ს (RAG): მოდელს არ ვაფაინთიუნებთ, Claude ყოველ ჯერზე ბაზიდან იღებს საუკეთესო მაგალითებს და მათ სტრუქტურას. ბაზა იზრდება შენი შენახული პრომპტებით და შეფასებებით.

## დაყენება PC-ზე (Windows)

```powershell
cd "C:\Users\User\Downloads\PROMT CRAFter\06_PROMPTCRAFT_MCP_src"
powershell -ExecutionPolicy Bypass -File install.ps1
```
სკრიპტი: იპოვის Python-ს, ააწყობს ბაზას ლოკალური საიტიდან (`01_IMAGE\GitHub-Prompt-DB\promptcraft`, skills, Seedance, NanoBanana, db_v4.js), გაუშვებს თვითშემოწმებას, დაამატებს `promptcraft` სერვერს Claude Desktop-ის კონფიგში (ძველის ასლით `.bak-promptcraft`), და სქილს + აგენტს ჩადებს `%USERPROFILE%\.claude\`-ში. შემდეგ Claude Desktop გადატვირთე.

ხელით: `config/claude_desktop_config.example.json`. Claude Code: `claude mcp add promptcraft -s user -- python <path>\server\promptcraft_mcp.py --db <path>\data\promptcraft.db`.

## ახალი წყაროს დამატება

```bash
python build/build_db.py ingest data/promptcraft.db my_prompts.json --domain video --source my-kling --license "Own"
```
`.json`, `.jsonl` ან `window.X = {...}` სახის `.js`. ველები ავტომატურად ამოიცნობა (title/prompt/category/author/url/license...).

## ლიცენზიები

ყოველ ჩანაწერს აქვს `license` და `rights`: `open`, `open, non-commercial` ან `closed: reference only`. დახურული ჩანაწერების ტექსტი ბაზაში არ ინახება (მხოლოდ აღწერა და ბმული). CC BY ავტორები უნდა მიეთითოს. ბაზა პირადია და არ ქვეყნდება.

## Other clients
- **OpenAI Codex (CLI / VS Code extension):** copy `config/codex_config.example.toml` into `~/.codex/config.toml` (Windows: `%USERPROFILE%\.codex\config.toml`), fix the two paths, then run `codex` and type `/mcp` to see the `promptcraft` tools. Or: `codex mcp add promptcraft -- python <path>\server\promptcraft_mcp.py --db <path>\data\promptcraft.db`.
- **Cursor / Windsurf / VS Code (Copilot):** same stdio command in their `mcp.json` (`{"mcpServers":{"promptcraft":{"command":"python","args":[...]}}}`).
- **ChatGPT (web / desktop), Claude.ai connectors, other remote clients:** they need a *remote* MCP server over HTTPS. Use `server/http_server.py` (Streamable HTTP, token auth, read-only) with an open-licence-only db made by `build/make_public_db.py`; it refuses a db with closed items. Setup, HTTPS (Cloudflare Tunnel / VPS + Caddy / Docker) and the ChatGPT steps: [`deploy/DEPLOY_HTTP.md`](deploy/DEPLOY_HTTP.md). Tests: `tests/test_http.py`.
