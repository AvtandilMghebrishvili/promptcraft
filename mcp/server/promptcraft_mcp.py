#!/usr/bin/env python3
"""PromptCraft MCP server (stdio, JSON-RPC 2.0, stdlib only).

Run:  python promptcraft_mcp.py --db path/to/promptcraft.db
Env:  PROMPTCRAFT_DB can replace --db.
"""
import argparse, json, os, sys, traceback

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from engine import Engine  # noqa: E402
from domains import DOMAINS  # noqa: E402
import toolbox  # noqa: E402

VERSION = "1.1.0"
PROTOCOLS = ["2025-06-18", "2025-03-26", "2024-11-05"]
DOMAIN_ENUM = list(DOMAINS)

S = lambda props, req=(): {"type": "object", "properties": props, "required": list(req), "additionalProperties": False}
STR = lambda d: {"type": "string", "description": d}
INT = lambda d, lo=1, hi=50: {"type": "integer", "description": d, "minimum": lo, "maximum": hi}
BOOL = lambda d: {"type": "boolean", "description": d}
DOM = {"type": "string", "enum": DOMAIN_ENUM, "description": "Domain. Omit to auto-detect."}
RO = {"readOnlyHint": True, "openWorldHint": False}

TOOLS = [
    dict(name="pc_overview", title="PromptCraft: what is in the base",
         description="Counts per domain (image, video, web, app, game, engineering, model3d, animation, explainer, skill, ...) with top categories, plus how many own prompts and ratings exist. Call once at the start of a session.",
         inputSchema=S({}), annotations=RO),
    dict(name="pc_domain_guide", title="Ideal structure of a domain",
         description="The ideal prompt structure for a domain: ordered sections (required/optional, what to write), vocabulary, output format, pitfalls, typical length in the base. Omit domain to list all domains.",
         inputSchema=S({"domain": DOM}), annotations=RO),
    dict(name="pc_blueprint", title="Blueprint for a concrete task",
         description="MAIN TOOL. For a concrete task (write it in English for best recall) it detects the domain, retrieves the closest high-quality examples from ~77k items, measures which sections and terms those examples use, and returns: ordered structure with coverage %, suggested vocabulary, target length, pitfalls, expert tips, 5 exemplar excerpts and a fill-in template. Then write the prompt and check it with pc_analyze.",
         inputSchema=S({"task": STR("What we are making, concretely (subject, medium, tool, format)."), "domain": DOM,
                        "n_examples": INT("How many exemplars to include (default 5).", 1, 12), "open_only": BOOL("Only openly licensed examples.")}, ["task"]),
         annotations=RO),
    dict(name="pc_search", title="Search the base",
         description="Full-text search (BM25 + quality + user ratings). Filters: domain, category (substring), kind (prompt|skill|agent|command|tip|model), open_only, has_media. Queries work best in English keywords.",
         inputSchema=S({"query": STR("Keywords."), "domain": DOM, "category": STR("Category substring."), "kind": STR("prompt, skill, agent, command, tip or model."),
                        "open_only": BOOL("Only open licences."), "has_media": BOOL("Only items with image/video/demo/3D."),
                        "limit": INT("Results (default 10).", 1, 50), "offset": INT("Skip N results.", 0, 1000)}, ["query"]), annotations=RO),
    dict(name="pc_get", title="Get one item in full",
         description="Full text of one item by id (with Georgian version if it exists, media links, extra params, licence, rating). Closed-licence items return only metadata.",
         inputSchema=S({"id": STR("Item id, e.g. UI-01, SDV-..., SK-01234."), "max_chars": INT("Body limit (default 12000).", 500, 60000)}, ["id"]), annotations=RO),
    dict(name="pc_similar", title="More like this",
         description="Items similar to a given id, in the same domain.", inputSchema=S({"id": STR("Item id."), "limit": INT("Results (default 8).", 1, 30)}, ["id"]), annotations=RO),
    dict(name="pc_categories", title="Categories of a domain",
         description="All categories of one domain with counts and average quality.", inputSchema=S({"domain": DOM}, ["domain"]), annotations=RO),
    dict(name="pc_analyze", title="Score a prompt draft",
         description="Lints a prompt against its domain's ideal structure: score 0-100, grade, missing required/optional sections with what to add, vague words, unfilled placeholders, conflicting ratios, length vs the base, 3 comparable items.",
         inputSchema=S({"prompt": STR("The draft prompt."), "domain": DOM}, ["prompt"]), annotations=RO),
    dict(name="pc_find_skills", title="Find Claude skills / agents",
         description="Finds SKILL.md files, subagents and commands (53k from public GitHub repos) for a task, ranked by relevance and repo stars. Use when building a workflow, agent or Claude Code setup.",
         inputSchema=S({"task": STR("What the skill should help with."), "category": STR("Skill category key, e.g. video, blender, 3d, game, code, agents, design."),
                        "open_only": BOOL("Only open licences (default true)."), "limit": INT("Results (default 10).", 1, 30)}, ["task"]), annotations=RO),
    dict(name="pc_brainstorm", title="Turn a vague idea into directions",
         description="For a fuzzy idea: which kinds of deliverables fit (domains), what to decide first for each, closest items in the base, discovery questions (EN/KA) and helpful skills.",
         inputSchema=S({"idea": STR("The idea in a few words.")}, ["idea"]), annotations=RO),
    dict(name="pc_save", title="Save a prompt to My prompts",
         description="Saves a finished prompt into the base (source 'mine', id MY-...). Saved prompts rank high in future searches and blueprints. Only call when the user wants it saved.",
         inputSchema=S({"title": STR("Short title."), "prompt": STR("Final prompt text (English or original)."), "domain": DOM, "category": STR("Category."),
                        "tags": STR("Space-separated tags."), "notes": STR("Why it works / what it is for."), "title_ka": STR("Georgian title."),
                        "prompt_ka": STR("Georgian version."), "based_on": STR("Ids of examples it was built from.")}, ["title", "prompt"]),
         annotations={"readOnlyHint": False, "destructiveHint": False, "idempotentHint": False, "openWorldHint": False}),
    dict(name="pc_feedback", title="Rate an item (teaches the ranking)",
         description="Rate an item 1-5 after using it. Ratings above 3 push it up in later searches and blueprints, below 3 push it down. This is how the base learns the user's taste.",
         inputSchema=S({"id": STR("Item id."), "rating": INT("1-5.", 1, 5), "note": STR("What was good or bad.")}, ["id", "rating"]),
         annotations={"readOnlyHint": False, "destructiveHint": False, "idempotentHint": False, "openWorldHint": False}),
    dict(name="pc_tools", title="Find a PromptCraft tool",
         description="Searches the ~200 PromptCraft browser tools (text, Georgian language, calculators, Georgian finance and tax, health, dates and Georgian holidays, unit converters, data JSON/CSV/YAML, developer, security, design and colour, social media, QR/barcode, misc). Query in English or Georgian (Latin transliteration works). Each result says whether it runs here (pc_tool_run, with its args) or only in the local site (link).",
         inputSchema=S({"query": STR("What the tool should do, e.g. 'vat', 'salary net', 'number to words', 'qr wifi', 'json to csv'. Empty lists everything."),
                        "category": STR("Optional category id: studio, text, georgian, calc, finance, health, date, convert, data, dev, security, design, social, qr, misc."),
                        "limit": INT("Results (default 30).", 1, 250)}), annotations=RO),
    dict(name="pc_tool_run", title="Run a PromptCraft tool",
         description="Runs one PromptCraft tool by id with arguments (see 'args' in pc_tools) and returns the result as JSON/text. Pure tools run here (Georgian number-to-words, Latin-typed to Georgian, Mtavruli, VAT 18%, salary gross/net, loan schedule, deposit, IBAN check, Georgian holidays and Orthodox Easter, unit conversions, JSON/CSV/SQL, hashes, passwords, PII masking, colours...). Tools that need files, camera, canvas or audio return a link to open them in the local site.",
         inputSchema={"type": "object", "properties": {"id": STR("Tool id from pc_tools, e.g. num-words-ka, vat, salary, lat-to-ka, unit-length."),
                                                        "args": {"type": "object", "description": "Tool arguments, e.g. {\"number\": 1250.5, \"form\": \"gel\"}.", "additionalProperties": True}},
                      "required": ["id"], "additionalProperties": False},
         annotations={"readOnlyHint": True, "openWorldHint": False}),
]

PROMPTS = [
    dict(name="blueprint", title="PromptCraft blueprint", description="Build an ideal prompt for a concrete task from the base.",
         arguments=[dict(name="task", description="What we are making", required=True)]),
    dict(name="brainstorm", title="PromptCraft brainstorm", description="Explore a vague idea and pick a direction.",
         arguments=[dict(name="idea", description="The idea", required=True)]),
]


def prompt_text(name, args):
    if name == "blueprint":
        return (f"Task: {args.get('task', '')}\n\nUse PromptCraft: call pc_blueprint with the task in English, read 1-2 exemplars with pc_get, "
                "write the prompt following the structure and the user's specifics, check it with pc_analyze, fix what is missing, "
                "then give the final prompt (English + Georgian if asked) and offer pc_save.")
    return (f"Idea: {args.get('idea', '')}\n\nUse PromptCraft: call pc_brainstorm, then propose 2-3 concrete directions with what each delivers, "
            "ask the discovery questions that matter, and when one is chosen run pc_blueprint.")


class Server:
    def __init__(self, db):
        self.db = db
        self._engine = None

    @property
    def engine(self):
        if self._engine is None:
            self._engine = Engine(self.db)
        return self._engine

    def call(self, name, a):
        if name == "pc_tools":
            return toolbox.list_tools(a.get("query", ""), a.get("category", ""), a.get("limit", 30))
        if name == "pc_tool_run":
            return toolbox.run_tool(a["id"], a.get("args") or {})
        e = self.engine
        if name == "pc_overview":
            return e.overview()
        if name == "pc_domain_guide":
            return e.domain_guide(a.get("domain"))
        if name == "pc_blueprint":
            return e.blueprint(a["task"], a.get("domain"), a.get("n_examples", 5), a.get("open_only", False))
        if name == "pc_search":
            return e.search(a["query"], a.get("domain"), a.get("category"), a.get("kind"), a.get("open_only", False), a.get("has_media", False),
                            a.get("limit", 10), a.get("offset", 0))
        if name == "pc_get":
            return e.get(a["id"], a.get("max_chars", 12000)) or {"error": f"no item {a['id']}"}
        if name == "pc_similar":
            return e.similar(a["id"], a.get("limit", 8))
        if name == "pc_categories":
            return e.categories(a["domain"])
        if name == "pc_analyze":
            return e.analyze(a["prompt"], a.get("domain"))
        if name == "pc_find_skills":
            return e.find_skills(a["task"], a.get("category"), a.get("open_only", True), a.get("limit", 10))
        if name == "pc_brainstorm":
            return e.brainstorm(a["idea"])
        if name == "pc_save":
            return e.save(a["title"], a["prompt"], a.get("domain"), a.get("category", ""), a.get("tags", ""), a.get("notes", ""),
                          a.get("title_ka", ""), a.get("prompt_ka", ""), a.get("based_on", ""))
        if name == "pc_feedback":
            return e.feedback(a["id"], a["rating"], a.get("note", ""))
        raise KeyError(name)

    def handle(self, msg):
        mid, method, p = msg.get("id"), msg.get("method"), msg.get("params") or {}
        if method == "initialize":
            v = p.get("protocolVersion")
            return {"protocolVersion": v if v in PROTOCOLS else PROTOCOLS[0],
                    "capabilities": {"tools": {"listChanged": False}, "prompts": {"listChanged": False}},
                    "serverInfo": {"name": "promptcraft", "title": "PromptCraft", "version": VERSION},
                    "instructions": "PromptCraft prompt base (~77k prompts, skills, video tips, CAD, 3D). Start with pc_blueprint for a concrete task, "
                                    "pc_brainstorm for a vague idea, pc_analyze to score a draft. Search in English keywords. "
                                    "For calculations, Georgian text/number/date tasks, finance (VAT, salary), conversions, JSON/CSV, passwords or colours use pc_tools then pc_tool_run. "
                                    "Items marked closed are reference only: never copy their text."}
        if method == "ping":
            return {}
        if method == "tools/list":
            return {"tools": TOOLS}
        if method == "prompts/list":
            return {"prompts": PROMPTS}
        if method == "prompts/get":
            return {"messages": [{"role": "user", "content": {"type": "text", "text": prompt_text(p.get("name"), p.get("arguments") or {})}}]}
        if method == "resources/list":
            return {"resources": []}
        if method == "tools/call":
            name, args = p.get("name"), p.get("arguments") or {}
            if name not in (getattr(self, "names", None) or {t["name"] for t in TOOLS}):
                raise LookupError(f"Unknown tool: {name}")
            try:
                res = self.call(name, args)
                return {"content": [{"type": "text", "text": json.dumps(res, ensure_ascii=False, indent=1)}], "isError": False}
            except Exception as ex:  # tool errors go back to the model, not as protocol errors
                traceback.print_exc(file=sys.stderr)
                return {"content": [{"type": "text", "text": f"Error in {name}: {ex}"}], "isError": True}
        raise LookupError(f"Method not found: {method}")

    def serve(self):
        inp = sys.stdin.buffer
        out = sys.stdout.buffer
        for line in inp:
            line = line.strip()
            if not line:
                continue
            try:
                msg = json.loads(line.decode("utf-8"))
            except Exception:
                self._send(out, {"jsonrpc": "2.0", "id": None, "error": {"code": -32700, "message": "Parse error"}})
                continue
            batch = msg if isinstance(msg, list) else [msg]
            for m in batch:
                if "id" not in m:  # notification
                    continue
                try:
                    self._send(out, {"jsonrpc": "2.0", "id": m["id"], "result": self.handle(m)})
                except LookupError as ex:
                    self._send(out, {"jsonrpc": "2.0", "id": m["id"], "error": {"code": -32601, "message": str(ex)}})
                except Exception as ex:
                    traceback.print_exc(file=sys.stderr)
                    self._send(out, {"jsonrpc": "2.0", "id": m["id"], "error": {"code": -32603, "message": str(ex)}})

    @staticmethod
    def _send(out, obj):
        out.write((json.dumps(obj, ensure_ascii=False) + "\n").encode("utf-8"))
        out.flush()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--db", default=os.environ.get("PROMPTCRAFT_DB") or os.path.join(HERE, "..", "data", "promptcraft.db"))
    ap.add_argument("--selftest", action="store_true", help="run a quick check and exit")
    a = ap.parse_args()
    srv = Server(os.path.abspath(a.db))
    if a.selftest:
        ov = srv.engine.overview()
        print(f"OK: {ov['total']} items, built {ov['built']}, db {srv.db}")
        print(json.dumps(srv.engine.blueprint("landing page for a specialty coffee roastery")["structure"][:3], ensure_ascii=False, indent=1))
        return
    print(f"promptcraft MCP {VERSION} on {srv.db}", file=sys.stderr)
    srv.serve()


if __name__ == "__main__":
    main()
