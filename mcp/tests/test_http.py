#!/usr/bin/env python3
"""Checks for the HTTP (Streamable HTTP) PromptCraft MCP server.
Usage: python test_http.py path/to/public.db   (starts the server on a free local port)"""
import json, os, socket, subprocess, sys, time, urllib.request, urllib.error

HERE = os.path.dirname(os.path.abspath(__file__))
SERVER = os.path.join(HERE, "..", "server", "http_server.py")
TOKEN = "t" * 12 + "test-token-1234567890"
fails = 0


def check(name, cond):
    global fails
    print(("  ok " if cond else "  FAIL ") + name)
    fails += 0 if cond else 1


def free_port():
    s = socket.socket(); s.bind(("127.0.0.1", 0)); p = s.getsockname()[1]; s.close(); return p


def post(url, body, headers=None):
    data = json.dumps(body).encode()
    h = {"Content-Type": "application/json", "Accept": "application/json, text/event-stream"}
    h.update(headers or {})
    req = urllib.request.Request(url, data=data, headers=h, method="POST")
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            raw = r.read()
            return r.status, (json.loads(raw) if raw else None), dict(r.headers)
    except urllib.error.HTTPError as e:
        raw = e.read()
        return e.code, (json.loads(raw) if raw else None), dict(e.headers)


def main():
    db = sys.argv[1]
    port = free_port()
    base = f"http://127.0.0.1:{port}"
    import tempfile
    kf = os.path.join(tempfile.mkdtemp(), "keys.txt")
    MK = os.path.join(HERE, "..", "server", "manage_keys.py")
    nino = subprocess.run([sys.executable, MK, kf, "add", "nino", "--base", base], capture_output=True, text=True).stdout.strip()
    p = subprocess.Popen([sys.executable, SERVER, "--db", db, "--port", str(port), "--token", TOKEN, "--rate", "1000", "--keys-file", kf],
                         stderr=subprocess.PIPE)
    try:
        for _ in range(100):
            try:
                urllib.request.urlopen(base + "/health", timeout=1); break
            except Exception:
                time.sleep(0.1)
        auth = {"Authorization": "Bearer " + TOKEN}
        init = {"jsonrpc": "2.0", "id": 1, "method": "initialize",
                "params": {"protocolVersion": "2025-06-18", "capabilities": {}, "clientInfo": {"name": "t", "version": "1"}}}
        code, _, _ = post(base + "/mcp", init)
        check("no token -> 401", code == 401)
        code, _, _ = post(base + "/mcp", init, {"Authorization": "Bearer wrong"})
        check("wrong token -> 401", code == 401)
        code, _, _ = post(base + "/mcp/wrong-token", init)
        check("wrong token in path -> 404", code == 404)
        code, _, _ = post(base + "/mcp", init, dict(auth, Origin="https://evil.example"))
        check("foreign Origin -> 403", code == 403)
        code, r, h = post(base + "/mcp", init, auth)
        check("initialize ok", code == 200 and r["result"]["serverInfo"]["name"] == "promptcraft")
        check("session id header", bool(h.get("Mcp-Session-Id")))
        code, r, _ = post(base + "/mcp/" + TOKEN, init)
        check("token in path works", code == 200 and "result" in r)
        code, r, _ = post(base + "/mcp", {"jsonrpc": "2.0", "method": "notifications/initialized"}, auth)
        check("notification -> 202", code == 202 and r is None)
        code, r, _ = post(base + "/mcp", {"jsonrpc": "2.0", "id": 2, "method": "tools/list"}, auth)
        names = {t["name"] for t in r["result"]["tools"]}
        check("tools listed incl. search/fetch/pc_blueprint/pc_tool_run", {"search", "fetch", "pc_blueprint", "pc_tool_run"} <= names)
        check("write tools hidden", not names & {"pc_save", "pc_feedback"})
        call = lambda i, n, a: post(base + "/mcp", {"jsonrpc": "2.0", "id": i, "method": "tools/call", "params": {"name": n, "arguments": a}}, auth)
        code, r, _ = call(3, "pc_save", {"title": "x", "prompt": "y"})
        check("pc_save refused", "error" in r)
        code, r, _ = call(4, "search", {"query": "coffee landing page"})
        res = json.loads(r["result"]["content"][0]["text"])["results"]
        check("search returns results", len(res) > 0 and res[0]["id"])
        code, r, _ = call(5, "fetch", {"id": res[0]["id"]})
        it = json.loads(r["result"]["content"][0]["text"])
        check("fetch returns text", len(it.get("text", "")) > 50)
        code, r, _ = call(6, "pc_blueprint", {"task": "landing page for a specialty coffee roastery"})
        bp = json.loads(r["result"]["content"][0]["text"])
        check("blueprint has structure", bool(bp.get("structure")))
        code, r, _ = call(7, "pc_tool_run", {"id": "vat", "args": {"amount": 118, "mode": "incl"}})
        check("pc_tool_run vat", r["result"]["isError"] is False)
        code, r, _ = call(8, "pc_search", {"query": "skill", "limit": 30})
        rows = json.loads(r["result"]["content"][0]["text"])
        check("no closed items served", all(x.get("rights", "open") == "open" for x in rows))
        code, r, _ = post(base + "/mcp", [{"jsonrpc": "2.0", "id": 9, "method": "ping"}, {"jsonrpc": "2.0", "id": 10, "method": "ping"}], auth)
        check("batch", code == 200 and isinstance(r, list) and len(r) == 2)
        code, r, _ = post(nino, init)
        check("per-person link works", code == 200 and "result" in r)
        subprocess.run([sys.executable, MK, kf, "off", "nino"], capture_output=True)
        time.sleep(1.1)
        code, r, _ = post(nino, init)
        check("switched-off person refused (no restart)", code == 404)
        subprocess.run([sys.executable, MK, kf, "on", "nino"], capture_output=True)
        time.sleep(1.1)
        code, r, _ = post(nino, init)
        check("switched back on", code == 200)
        lst = subprocess.run([sys.executable, MK, kf, "list"], capture_output=True, text=True).stdout
        check("list hides tokens", "nino" in lst and nino.rsplit("/", 1)[1] not in lst)
        req = urllib.request.Request(base + "/mcp", headers=auth)
        try:
            urllib.request.urlopen(req, timeout=5); code = 200
        except urllib.error.HTTPError as e:
            code = e.code
        check("GET /mcp -> 405", code == 405)
    finally:
        p.terminate(); p.wait(5)
    # refuses a db with closed items
    full = os.environ.get("PROMPTCRAFT_FULL_DB")
    if full:
        r = subprocess.run([sys.executable, SERVER, "--db", full, "--port", str(free_port()), "--token", TOKEN], capture_output=True, text=True, timeout=60)
        check("refuses db with closed items", r.returncode != 0 and "closed-licence" in r.stderr)
    r = subprocess.run([sys.executable, SERVER, "--db", db, "--port", str(free_port()), "--token", "short"], capture_output=True, text=True, timeout=60)
    check("refuses short token", r.returncode != 0)
    print("ALL HTTP CHECKS PASSED" if not fails else f"{fails} FAILED")
    sys.exit(1 if fails else 0)


if __name__ == "__main__":
    main()
