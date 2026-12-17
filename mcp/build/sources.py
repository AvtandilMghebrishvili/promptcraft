"""Readers for every PromptCraft data source (stdlib only, no Node needed).

Each reader yields normalized item dicts for store.add_item().
Data files are the local site's `window.X = {...}` JS files; they are parsed as JSON, never executed.
"""
import glob, json, math, os, re

DEC = json.JSONDecoder()


def js_obj(path, marker=None):
    """Return the first JSON value after `marker` (or after the first '=')."""
    s = open(path, encoding="utf-8-sig").read()
    i = s.index(marker) + len(marker) if marker else s.index("=") + 1
    while s[i] not in "{[":
        i += 1
    return DEC.raw_decode(s, i)[0]


def js_all(path, marker):
    s = open(path, encoding="utf-8-sig").read()
    out, i = [], 0
    while True:
        i = s.find(marker, i)
        if i < 0:
            return out
        j = i + len(marker)
        while s[j] not in "{[":
            j += 1
        v, i = DEC.raw_decode(s, j)
        out.append(v)


def lab(cats, k):
    c = (cats or {}).get(k)
    if not c:
        return ""
    if isinstance(c, list):
        return " / ".join(c)
    return " / ".join(x for x in (c.get("en"), c.get("ka")) if x)


def clean(d):
    return {k: v for k, v in d.items() if v not in (None, "", [], {})}


def library(site):
    L = js_obj(os.path.join(site, "library.js"))
    for p in L["prompts"]:
        yield dict(id=p["id"], domain=p["category"], kind="prompt", category=p.get("collection", ""), title=p["title"]["en"], title_ka=p["title"].get("ka", ""),
                   summary=p["title"].get("ka", ""), body=p["prompt"]["en"], body_ka=p["prompt"].get("ka", ""), source="promptcraft-library",
                   license="MIT (PromptCraft)", author="PromptCraft", url="https://github.com/AvtandilMghebrishvili/promptcraft/blob/main/" + p.get("file", ""),
                   tags=(p.get("tags") or []) + (p.get("tools") or []), extra=clean(dict(vars=p.get("vars"))), quality=0.9)


def web(site):
    W = js_obj(os.path.join(site, "web-prompts.js"))
    p2 = os.path.join(site, "web-prompts2.js")
    if os.path.exists(p2):
        W["sources"].update(js_obj(p2, "Object.assign(W.sources,"))
        W["cats"].update(js_obj(p2, "Object.assign(W.cats,"))
        W["rows"] += js_obj(p2, "W.rows.push(...")
    pb = os.path.join(site, "web-prompts2-body.js")
    body = js_obj(pb) if os.path.exists(pb) else {}
    for r in W["rows"]:
        orig = r["id"].startswith("PC-") or "promptcraft" in r.get("src", "")
        shots = r.get("shots") or []
        yield dict(id=r["id"], domain="app" if r.get("app") else "web", kind="prompt", category=r.get("cat", ""), category_label=lab(W["cats"], r.get("cat")),
                   title=r.get("t", ""), summary=r.get("d", ""), body=(body.get(r["id"]) or {}).get("p") or r.get("p", ""), source=r.get("src", ""),
                   source_name=(W["sources"].get(r.get("src")) or {}).get("name", ""), license=r.get("lic", ""), author=r.get("au", ""), url=r.get("url", ""),
                   tags=r.get("tags") or [], media=clean(dict(thumb=r.get("img") or (shots[0] if shots else ""), video=r.get("vid"), demo=r.get("demo") or r.get("live"))),
                   extra=clean(dict(stack=r.get("stack") or r.get("tk"), screen=r.get("scr"), palette=r.get("sw"))), quality=0.55 if orig else 0.65)


def simple(site, fname, domain, q):
    fp = os.path.join(site, fname)
    if not os.path.exists(fp):
        return
    D = js_obj(fp)
    for r in D["rows"]:
        code = r.get("code")
        yield dict(id=r["id"], domain=domain, kind="prompt" if r.get("p") else "model", category=r.get("cat", ""), category_label=lab(D.get("cats"), r.get("cat")),
                   title=r.get("t", ""), summary=r.get("d") or r.get("famka") or "", body=r.get("p", ""), source=r.get("src", ""),
                   source_name=((D.get("sources") or {}).get(r.get("src")) or {}).get("name", ""), license=r.get("lic", ""), author=r.get("au", ""), url=r.get("url", ""),
                   tags=r.get("tags") or [x for x in (r.get("fam"), r.get("pack"), r.get("dom")) if x],
                   media=clean(dict(thumb=r.get("th"), model=r.get("m"), demo=r.get("demo") or r.get("live"))),
                   extra=clean(dict(params=r.get("params"), opts=r.get("opts"), dims=r.get("dims"), code=str(code)[:4000] if code else None, stack=r.get("stack"),
                                    tech=r.get("tech"), palette=r.get("sw"), best_for=r.get("bf"), channel=r.get("ch"), duration=r.get("dur") or r.get("du"),
                                    aspect=r.get("asp"), note=r.get("pnote"))),
                   quality=0.55 if str(r.get("src", "")).startswith("promptcraft") else q)


def anim(site):
    fp = os.path.join(site, "anim-cpp3d.js")
    if not os.path.exists(fp):
        return
    A = js_obj(fp)
    m = A["meta"]
    for r in A["rows"]:
        yield dict(id=r["id"], domain="animation", kind="prompt", category=" / ".join(x for x in (r.get("col"), r.get("fam")) if x), title=f'{r["t"]} · {r.get("st", "")}',
                   summary=r.get("d", ""), body=r.get("p", ""), source="cpp3dstyles", source_name="petergpt/cpp-3d-styles", license=m["lic"], author=m["author"], url=m["repo"],
                   tags=(r.get("tags") or []) + [x for x in (r.get("mood"), r.get("sc"), r.get("cam"), r.get("mov"), r.get("li")) if x],
                   extra=clean(dict(palette=r.get("pal"), mood=r.get("mood"), camera=r.get("cam"), move=r.get("mov"), light=r.get("li"))), quality=0.75)


def seedance(repo):
    for sub in ("prompts", "tips"):
        for f in sorted(glob.glob(os.path.join(repo, "data", sub, "*.json"))):
            d = json.load(open(f, encoding="utf-8"))
            body = d.get("content", "")
            if d.get("language") != "en" and ((d.get("translations") or {}).get("en") or {}).get("content"):
                body = d["translations"]["en"]["content"]
            tags = d.get("tags") or []
            yield dict(id=("SDT-" if sub == "tips" else "SDV-") + d["id"], domain="video", kind="tip" if sub == "tips" else "prompt", category=tags[0] if tags else "",
                       title=d.get("title", ""), summary=d.get("tips", "") if sub == "tips" else "", body=body, source="seedance",
                       source_name="renoise-ai/awesome-seedance-prompts (Seedance 2.0)", license="CC BY 4.0", author=(d.get("author") or {}).get("name", ""),
                       url=d.get("sourceLink", ""), tags=tags + ["seedance"], lang=d.get("language", "en"),
                       media=clean(dict(thumb=d.get("thumbnail"), video=d.get("videoUrl"))), quality=0.7 if sub == "tips" else 0.6)


def nanobanana(path, prefix_lic):
    if not os.path.exists(path):
        return
    for r in json.load(open(path, encoding="utf-8")):
        if r.get("status") == "skipped":
            continue
        ym = r["id"].startswith("YM")
        yield dict(id=r["id"], domain="image", kind="prompt", category=r.get("category", ""), category_label=" / ".join(x for x in (r.get("category"), r.get("category_ka")) if x),
                   title=r.get("title", ""), summary=r.get("note", ""), body=r.get("prompt_original") or r.get("prompt") or "", source="youmind" if ym else "zerolu",
                   license="CC BY 4.0" if ym else "MIT / CC BY", author=r.get("author") or r.get("credit") or "", url=r.get("source_url") or r.get("url") or "",
                   tags=(r.get("labels") or []) + ["nano-banana-pro"], quality=0.7)


def skills(sdir, body_cap=20000):
    S = js_obj(os.path.join(sdir, "index.js"))
    bodies = {}
    for f in sorted(glob.glob(os.path.join(sdir, "b", "*.js"))):
        s = open(f, encoding="utf-8").read()
        i = s.index("PC_SKB(") + 7
        i = s.index(",", i) + 1
        bodies.update(DEC.raw_decode(s, i)[0])
    for r in S["rows"]:
        src = S["src"][r["r"]] if r["r"] < len(S["src"]) else []
        repo, stars, lic = (src + [None, 0, ""])[:3]
        body = bodies.get(r["id"], "") if r.get("o") else ""
        if len(body) > body_cap:
            body = body[:body_cap] + "\n\n[... truncated, see url]"
        yield dict(id=r["id"], domain="skill", kind=r.get("k", "skill"), category=r.get("c", ""), category_label=lab(S["cats"], r.get("c")), title=r.get("n", ""),
                   summary=r.get("d", ""), body=body, source=repo or "", source_name=repo or "", license=lic or "", open=1 if r.get("o") else 0,
                   author=(repo or "").split("/")[0], url=f"https://github.com/{repo}/blob/HEAD/{r.get('p', '')}" if repo else "",
                   tags=[r.get("k", "")] + (r.get("s") or [])[:8], extra=clean(dict(files=r.get("s"), stars=stars, path=r.get("p"))),
                   quality=0.45 + min(0.4, math.log10((stars or 0) + 1) / 12.5))


def finalize(o):
    """Quality adjustments shared by all sources."""
    q = o.get("quality", 0.5)
    if o.get("media"):
        q += 0.05
    lic = (o.get("license") or "").lower()
    if o.get("open") == 0 or (not o.get("open") and (not lic or any(w in lic for w in ("none", "noassertion", "unlicensed")))):
        q -= 0.15
    if len(o.get("body") or "") < 60:
        q -= 0.15
    o["quality"] = round(max(0.0, min(1.0, q)), 2)
    return o


def all_items(site, skills_dir=None, seedance_dir=None, nbdb_dirs=(), skill_body_cap=20000):
    gens = [library(site), web(site), simple(site, "games-prompts.js", "game", 0.65), simple(site, "eng-prompts.js", "engineering", 0.7),
            simple(site, "explainer-prompts.js", "explainer", 0.8), simple(site, "models3d.js", "model3d", 0.6), anim(site)]
    if seedance_dir:
        gens.append(seedance(seedance_dir))
    for nd in nbdb_dirs or ():  # NanoBanana-Prompt-DB, YouMind-NanoBananaPro-DB (each has db.json; nested youmind/ too)
        gens += [nanobanana(os.path.join(nd, "db.json"), ""), nanobanana(os.path.join(nd, "youmind", "db.json"), "")]
    if skills_dir:
        gens.append(skills(skills_dir, skill_body_cap))
    for g in gens:
        for o in g:
            yield finalize(o)
