#!/usr/bin/env python3
"""End-to-end test: starts the MCP server over stdio and calls every tool.
Usage: python test_mcp.py path/to/promptcraft.db   (uses a temp copy, so the real db is untouched)
"""
import json, os, shutil, subprocess, sys, tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
SERVER = os.path.join(HERE, "..", "server", "promptcraft_mcp.py")
src = sys.argv[1]
tmp = os.path.join(tempfile.mkdtemp(), "t.db")
shutil.copy(src, tmp)
p = subprocess.Popen([sys.executable, SERVER, "--db", tmp], stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
nid = 0


def rpc(method, params=None, notify=False):
    global nid
    msg = {"jsonrpc": "2.0", "method": method}
    if params is not None:
        msg["params"] = params
    if not notify:
        nid += 1
        msg["id"] = nid
    p.stdin.write((json.dumps(msg) + "\n").encode()); p.stdin.flush()
    if notify:
        return None
    r = json.loads(p.stdout.readline())
    assert r["id"] == nid, r
    return r


def tool(name, **args):
    r = rpc("tools/call", {"name": name, "arguments": args})
    res = r["result"]
    assert not res["isError"], res["content"][0]["text"]
    return json.loads(res["content"][0]["text"])


ok = 0
def check(cond, label):
    global ok
    assert cond, label
    ok += 1
    print("  ok", label)


r = rpc("initialize", {"protocolVersion": "2025-06-18", "capabilities": {}, "clientInfo": {"name": "test", "version": "0"}})
check(r["result"]["serverInfo"]["name"] == "promptcraft", "initialize")
rpc("notifications/initialized", notify=True)
tools = rpc("tools/list")["result"]["tools"]
check(len(tools) == 14, f"tools/list ({len(tools)})")
check(len(rpc("prompts/list")["result"]["prompts"]) == 2, "prompts/list")
check("pc_blueprint" in rpc("prompts/get", {"name": "blueprint", "arguments": {"task": "x"}})["result"]["messages"][0]["content"]["text"], "prompts/get")
check(rpc("nope")["error"]["code"] == -32601, "unknown method")

ov = tool("pc_overview"); check(ov["total"] > 1000, f"overview total {ov['total']}")
check(len(tool("pc_domain_guide")) >= 14, "domain list")
g = tool("pc_domain_guide", domain="video"); check(g["sections"][0]["en"].startswith("Subject"), "domain guide video")
bp = tool("pc_blueprint", task="cinematic 10 second perfume ad with water splash, vertical 9:16")
check(bp["domain"] == "video" and len(bp["examples"]) == 5 and bp["fill_in_template"], "blueprint video")
bp = tool("pc_blueprint", task="landing page for a specialty coffee roastery with online orders")
check(bp["domain"] == "web", "blueprint web")
bp = tool("pc_blueprint", task="parametric spur gear for 3D printing, module 1.5, 24 teeth")
check(bp["domain"] == "engineering", f"blueprint engineering ({bp['domain']})")
s = tool("pc_search", query="tower defense", domain="game", limit=5); check(len(s) == 5 and all(x["domain"] == "game" for x in s), "search game")
s2 = tool("pc_search", query="tower defense", domain="game", limit=5, offset=5); check(s2[0]["id"] != s[0]["id"], "search offset")
check(all(x.get("media") for x in tool("pc_search", query="neon", has_media=True, limit=5)), "has_media filter")
it = tool("pc_get", id=s[0]["id"]); check(it["body"], "get")
check("error" in tool("pc_get", id="NOPE-1"), "get unknown")
check(len(tool("pc_similar", id=s[0]["id"], limit=4)) == 4, "similar")
check(len(tool("pc_categories", domain="web")) > 5, "categories")
bad = tool("pc_analyze", prompt="a beautiful amazing image of a cat", domain="image")
good = tool("pc_analyze", prompt=("Close-up portrait of a grey tabby cat sitting on a sunlit windowsill in an old Tbilisi apartment, wooden balcony in the background. "
                                 "85mm lens, shallow depth of field, eye-level shot. Soft golden hour light from the left, warm rim light. Photorealistic editorial style, "
                                 "muted palette of ochre, teal and cream. Aspect ratio 4:5, ultra-detailed fur. Avoid watermarks and text."), domain="image")
check(good["score"] > bad["score"] and bad["missing_required"], f"analyze good {good['score']} > bad {bad['score']}")
fs = tool("pc_find_skills", task="blender python scripting for product renders", limit=5); check(len(fs) == 5 and fs[0]["repo"], "find skills")
bs = tool("pc_brainstorm", idea="something for a Georgian wine brand launch"); check(bs["directions"] and bs["discovery_questions"], "brainstorm")
sv = tool("pc_save", title="Test prompt", prompt="Close-up of a qvevri wine vessel in a cellar, 50mm, candlelight, 4:5", domain="image", tags="test")
check(sv["saved"].startswith("MY-"), "save")
check(tool("pc_search", query="qvevri wine vessel cellar", domain="image", limit=3)[0]["id"] == sv["saved"], "saved prompt is searchable")
fb = tool("pc_feedback", id=sv["saved"], rating=5, note="test"); check(fb["votes"] == 1, "feedback")
r = rpc("tools/call", {"name": "pc_get", "arguments": {}}); check(r["result"]["isError"], "tool error is reported, not crash")
pt = tool("pc_tools", query="vat"); check(pt["total_tools"] >= 200 and pt["tools"][0]["id"] == "vat", f"pc_tools search ({pt['total_tools']} tools, {pt['runnable_in_mcp']} runnable)")
check(tool("pc_tools", query="dgg")["tools"][0]["id"] == "vat", "pc_tools transliterated Georgian query")
check(tool("pc_tool_run", id="num-words-ka", args={"number": 2026.5, "form": "gel"})["result"] == "ორი ათას ოცდაექვსი ლარი და ორმოცდაათი თეთრი", "tool: number to Georgian words")
check(tool("pc_tool_run", id="lat-to-ka", args={"text": "gamarjoba Tbilisi"})["result"] == "გამარჯობა თბილისი", "tool: Latin-typed to Georgian")
check(tool("pc_tool_run", id="salary", args={"amount": 3000})["result"]["net"] == 2352, "tool: salary net")
check(tool("pc_tool_run", id="ge-holidays", args={"year": 2026})["result"]["orthodox_easter"] == "2026-04-12", "tool: Georgian holidays / Easter")
check(tool("pc_tool_run", id="iban", args={"iban": "GE29NB0000000101904917"})["result"]["valid"], "tool: IBAN")
check(tool("pc_tool_run", id="qr", args={"text": "x"})["runs_in_mcp"] is False, "tool: browser-only returns site link")
r = rpc("tools/call", {"name": "pc_tool_run", "arguments": {"id": "vat", "args": {"amount": "abc"}}}); check(r["result"]["isError"], "tool: bad args reported as error")
p.stdin.close(); p.wait(timeout=10)
print(f"ALL {ok} CHECKS PASSED")
