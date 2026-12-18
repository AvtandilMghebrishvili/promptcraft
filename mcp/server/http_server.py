#!/usr/bin/env python3
"""PromptCraft MCP over HTTP (MCP "Streamable HTTP" transport, JSON responses). Stdlib only.

This is the internet version of promptcraft_mcp.py, for clients that need a remote server
(ChatGPT developer-mode connectors, Claude.ai custom connectors, any Streamable-HTTP client).

    python http_server.py --db public.db --port 8080            # token read from PROMPTCRAFT_TOKEN
    python http_server.py --db public.db --port 8080 --token XXXXX

Endpoint:  POST /mcp            with header  Authorization: Bearer <token>
           POST /mcp/<token>    for clients that cannot send a header (the URL itself is the secret)
           GET  /health         -> {"ok": true}  (no auth, no data)

Safety defaults for a public server:
  * Serve a db made by build/make_public_db.py (open-licence items only). The server refuses a db
    that still has closed items unless --allow-closed is given.
  * Read-only: pc_save and pc_feedback are hidden unless --allow-writes.
  * A token is required (at least 24 characters) unless --no-auth, which is only for localhost tests.
  * Per-person links: --keys-file FILE with lines "name token" (manage with manage_keys.py). The file is
    re-read when it changes, so adding or switching off a person needs no restart. Logs show the name only.
  * Requests over 1 MB are refused; each client IP gets --rate requests per minute.
  * Run it behind an HTTPS proxy or tunnel (Caddy, Cloudflare Tunnel, nginx): it speaks plain HTTP.
"""
import argparse, hmac, json, os, sqlite3, sys, threading, time, traceback, uuid
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import promptcraft_mcp as core  # noqa: E402

WRITE_TOOLS = {"pc_save", "pc_feedback"}
MAX_BODY = 1_000_000

# ChatGPT's connector conventions: a plain `search` and `fetch` pair (used by deep research and
# company knowledge). They map onto pc_search and pc_get.
EXTRA_TOOLS = [
    dict(name="search", title="Search the PromptCraft base",
         description="Search ~70k openly licensed prompts, skills, video tips, web/app/game briefs, CAD and 3D items. "
                     "Returns ids; read one with fetch. English keywords work best.",
         inputSchema=core.S({"query": core.STR("What to look for.")}, ["query"]), annotations=core.RO),
    dict(name="fetch", title="Read one PromptCraft item",
         description="Full text of one item by the id that search returned.",
         inputSchema=core.S({"id": core.STR("Item id from search.")}, ["id"]), annotations=core.RO),
]


class HttpServerCore(core.Server):
    def __init__(self, db, allow_writes=False, site_url=""):
        super().__init__(db)
        self.lock = threading.Lock()
        self.site_url = site_url.rstrip("/")
        self.tools = [t for t in core.TOOLS if allow_writes or t["name"] not in WRITE_TOOLS] + EXTRA_TOOLS
        self.names = {t["name"] for t in self.tools}

    def _link(self, item_id):
        return f"{self.site_url}?item={item_id}" if self.site_url else f"promptcraft://item/{item_id}"

    def call(self, name, a):
        if name == "search":
            rows = self.engine.search(a["query"], limit=10)
            return {"results": [{"id": r["id"], "title": r.get("title", ""), "url": r.get("url") or self._link(r["id"])} for r in rows]}
        if name == "fetch":
            it = self.engine.get(a["id"], 20000)
            if not it:
                return {"error": f"no item {a['id']}"}
            return {"id": it["id"], "title": it.get("title", ""), "text": it.get("body") or it.get("summary") or "",
                    "url": it.get("url") or self._link(it["id"]),
                    "metadata": {k: it[k] for k in ("domain", "kind", "category", "license", "author", "source") if it.get(k)}}
        return super().call(name, a)

    def handle(self, msg):
        method, p = msg.get("method"), msg.get("params") or {}
        with self.lock:  # one sqlite connection: serialise calls
            if method == "tools/list":
                return {"tools": self.tools}
            if method == "tools/call" and p.get("name") not in self.names:
                raise LookupError(f"Unknown tool: {p.get('name')}")
            res = super().handle(msg)
        if method == "initialize":
            res["serverInfo"]["version"] = core.VERSION + "-http"
            res["capabilities"]["prompts"] = {"listChanged": False}
        return res


class Keys:
    """Main token plus optional per-person tokens from a file ("name token" per line, # comments)."""
    def __init__(self, token, path=None):
        self.token, self.path, self.mtime, self.people, self.lock = token, path, None, {}, threading.Lock()

    def _load(self):
        if not self.path:
            return
        try:
            m = os.stat(self.path).st_mtime
        except OSError:
            self.people = {}
            return
        if m == self.mtime:
            return
        people = {}
        with open(self.path, encoding="utf-8") as f:
            for line in f:
                parts = line.split("#", 1)[0].split()
                if len(parts) == 2 and len(parts[1]) >= 24:
                    people[parts[1]] = parts[0]
        self.people, self.mtime = people, m

    def who(self, got):
        """Name for a valid token, else None."""
        if got is None:
            return None
        if self.token and hmac.compare_digest(got.encode(), self.token.encode()):
            return "owner"
        with self.lock:
            self._load()
            for tok, name in self.people.items():
                if hmac.compare_digest(got.encode(), tok.encode()):
                    return name
        return None


class Limiter:
    def __init__(self, per_min):
        self.per_min, self.hits, self.lock = per_min, {}, threading.Lock()

    def ok(self, ip):
        now = time.time()
        with self.lock:
            h = [t for t in self.hits.get(ip, []) if now - t < 60]
            if len(h) >= self.per_min:
                self.hits[ip] = h
                return False
            h.append(now)
            self.hits[ip] = h
            if len(self.hits) > 5000:  # forget idle clients
                self.hits = {k: v for k, v in self.hits.items() if v and now - v[-1] < 60}
            return True


def make_handler(srv, keys, origins, limiter, path="/mcp"):
    class H(BaseHTTPRequestHandler):
        server_version = "PromptCraftMCP"
        sys_version = ""

        def log_message(self, fmt, *args):  # no tokens or bodies in logs
            p = self.path.split("?", 1)[0]
            if p.startswith(path + "/"):
                args = tuple(str(x).replace(p, path + "/<key>") for x in args)
            sys.stderr.write("%s %s %s %s\n" % (self.client_address[0], getattr(self, "who", "-"), self.command, fmt % args if "%" in fmt else fmt))

        def _ip(self):
            return (self.headers.get("X-Forwarded-For") or self.client_address[0]).split(",")[0].strip()

        def _send(self, code, obj=None, extra=None):
            body = b"" if obj is None else json.dumps(obj, ensure_ascii=False).encode("utf-8")
            self.send_response(code)
            if obj is not None:
                self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Cache-Control", "no-store")
            for k, v in (extra or {}).items():
                self.send_header(k, v)
            self.end_headers()
            if body:
                self.wfile.write(body)

        def _authed(self):
            p = self.path.split("?", 1)[0].rstrip("/")
            if keys is None:
                self.who = "local"
                return p == path
            got = None
            if p == path:
                h = self.headers.get("Authorization", "")
                got = h[7:].strip() if h.lower().startswith("bearer ") else None
            elif p.startswith(path + "/"):
                got = p[len(path) + 1:]
            self.who = keys.who(got) or "-"
            return self.who != "-"

        def _origin_ok(self):
            o = self.headers.get("Origin")
            return not o or not origins or o in origins

        def do_GET(self):
            if self.path.split("?", 1)[0] == "/health":
                return self._send(200, {"ok": True, "server": "promptcraft", "version": core.VERSION})
            if not self._authed():
                return self._send(404, {"error": "not found"})
            self._send(405, {"error": "this server does not open an SSE stream; use POST"}, {"Allow": "POST"})

        def do_DELETE(self):
            self._send(405 if self._authed() else 404, None, {"Allow": "POST"})

        def do_POST(self):
            if not self._origin_ok():
                return self._send(403, {"error": "origin not allowed"})
            if not self._authed():
                return self._send(401 if self.path.split("?", 1)[0].rstrip("/") == path else 404, {"error": "unauthorized"},
                                  {"WWW-Authenticate": "Bearer"} if self.path.rstrip("/") == path else None)
            if not limiter.ok(self._ip()):
                return self._send(429, {"error": "too many requests"}, {"Retry-After": "60"})
            n = int(self.headers.get("Content-Length") or 0)
            if n <= 0 or n > MAX_BODY:
                return self._send(413 if n > MAX_BODY else 400, {"error": "bad body size"})
            try:
                msg = json.loads(self.rfile.read(n).decode("utf-8"))
            except Exception:
                return self._send(400, {"jsonrpc": "2.0", "id": None, "error": {"code": -32700, "message": "Parse error"}})
            batch = msg if isinstance(msg, list) else [msg]
            out, sid = [], None
            for m in batch:
                if not isinstance(m, dict) or "method" not in m or "id" not in m:
                    continue  # notifications and client responses: accepted, no reply
                try:
                    res = srv.handle(m)
                    if m["method"] == "initialize":
                        sid = uuid.uuid4().hex
                    out.append({"jsonrpc": "2.0", "id": m["id"], "result": res})
                except LookupError as ex:
                    out.append({"jsonrpc": "2.0", "id": m["id"], "error": {"code": -32601, "message": str(ex)}})
                except Exception as ex:
                    traceback.print_exc(file=sys.stderr)
                    out.append({"jsonrpc": "2.0", "id": m["id"], "error": {"code": -32603, "message": type(ex).__name__}})
            if not out:
                return self._send(202)
            self._send(200, out if isinstance(msg, list) else out[0], {"Mcp-Session-Id": sid} if sid else None)

    return H


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--db", default=os.environ.get("PROMPTCRAFT_DB") or os.path.join(HERE, "..", "data", "public.db"))
    ap.add_argument("--host", default=os.environ.get("HOST", "127.0.0.1"))
    ap.add_argument("--port", type=int, default=int(os.environ.get("PORT", "8080")))
    ap.add_argument("--token", default=os.environ.get("PROMPTCRAFT_TOKEN"))
    ap.add_argument("--keys-file", default=os.environ.get("PROMPTCRAFT_KEYS_FILE"), help="per-person tokens, lines 'name token'")
    ap.add_argument("--no-auth", action="store_true", help="no token (only for tests on 127.0.0.1)")
    ap.add_argument("--allow-writes", action="store_true", help="expose pc_save and pc_feedback")
    ap.add_argument("--allow-closed", action="store_true", help="serve a db that still has closed-licence items")
    ap.add_argument("--origins", default=os.environ.get("PROMPTCRAFT_ORIGINS", "https://chatgpt.com,https://chat.openai.com,https://claude.ai"),
                    help="comma list of allowed browser Origin headers (requests without Origin are allowed)")
    ap.add_argument("--rate", type=int, default=int(os.environ.get("PROMPTCRAFT_RATE", "120")), help="requests per minute per IP")
    ap.add_argument("--site-url", default=os.environ.get("PROMPTCRAFT_PUBLIC_SITE", ""), help="public site link for items without a url")
    a = ap.parse_args()

    db = os.path.abspath(a.db)
    if not os.path.exists(db):
        sys.exit(f"db not found: {db}  (make it with build/make_public_db.py)")
    con = sqlite3.connect(f"file:{db}?mode=ro", uri=True)
    closed = con.execute("select count(*) from items where open=0").fetchone()[0]
    con.close()
    if closed and not a.allow_closed:
        sys.exit(f"refusing to serve {db}: it has {closed} closed-licence items. Build a public copy with "
                 f"build/make_public_db.py, or pass --allow-closed for a private server.")
    if a.no_auth:
        if a.host not in ("127.0.0.1", "localhost", "::1"):
            sys.exit("--no-auth is only allowed on 127.0.0.1")
        keys = None
    else:
        if not a.token or len(a.token) < 24:
            sys.exit("set a token of 24+ characters: --token or env PROMPTCRAFT_TOKEN "
                     "(e.g. python -c \"import secrets;print(secrets.token_urlsafe(32))\")")
        keys = Keys(a.token, a.keys_file)
    srv = HttpServerCore(db, allow_writes=a.allow_writes, site_url=a.site_url)
    origins = {o.strip() for o in a.origins.split(",") if o.strip()}
    httpd = ThreadingHTTPServer((a.host, a.port), make_handler(srv, keys, origins, Limiter(a.rate)))
    print(f"promptcraft MCP {core.VERSION} (HTTP) on http://{a.host}:{a.port}/mcp  db={db}  "
          f"auth={('token' + (' + keys file' if a.keys_file else '')) if keys else 'none'}  writes={'on' if a.allow_writes else 'off'}", file=sys.stderr)
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
