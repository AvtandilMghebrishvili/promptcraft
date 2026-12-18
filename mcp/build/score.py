#!/usr/bin/env python3
"""PromptCraft quality scorer + duplicate finder (stdlib only).

  python score.py DB [--apply-quality] [--report report.json] [--export scores.js]

Adds/refreshes table `scores(id, score, tier, sub, labels, why, dup_of, dup_sim, family)`:
  score  1.0-10.0  (one decimal)
  tier   A (>=8.5) B (>=7) C (>=5.5) D (>=4) E (<4)
  sub    json of sub-scores 0-1: complete, structure, specific, clarity, provenance, media, novelty
  labels space separated labels (domain-specific coverage + traits)
  why    short human reason (Georgian + English keys)
  dup_of id of the kept copy when this item is a duplicate (exact or near), else NULL
Nothing is deleted here. dedupe.py removes rows with dup_of after a backup.
"""
import argparse, hashlib, json, math, re, sqlite3, sys, time, zlib
from collections import defaultdict, Counter


def unz(b):
    return zlib.decompress(b).decode("utf-8", "replace") if b else ""


# ---------- domain checklists: what an ideal item of this domain covers ----------
ASPECTS = {
    "image": {
        "subject": r"\b(a|an|the)\s+\w+|portrait|product|character|scene|subject",
        "style": r"style|photoreal|illustration|anime|watercolor|oil paint|3d render|cinematic|editorial|minimalist|flat design|vector|pixel art|isometric",
        "lighting": r"light|lit\b|shadow|glow|golden hour|backlit|rim|softbox|neon|sunset|overcast",
        "camera": r"lens|\d+\s?mm|f/\d|aperture|close-up|wide shot|macro|angle|bokeh|depth of field|shot on|camera",
        "composition": r"composition|centered|centred|foreground|background|rule of thirds|framing|frame|layout|symmetr|negative space",
        "color": r"colou?r|palette|#[0-9a-f]{6}|hue|tone|pastel|monochrom|teal|amber|crimson",
        "format": r"\b\d+:\d+\b|aspect|resolution|\b[48]k\b|square|vertical|horizontal|portrait orientation",
        "mood": r"mood|atmospher|feel|vibe|serene|dramatic|moody|cozy|cosy|whimsical|tense",
        "text_rules": r"text in the image|spelled|typography|font|lettering|no text|caption",
    },
    "video": {
        "shot": r"shot|scene|close-up|wide|medium|establishing|pov|over-the-shoulder",
        "camera_move": r"dolly|pan|tilt|tracking|crane|orbit|zoom|push[- ]in|pull[- ]back|handheld|steadicam|drone|fpv|whip",
        "timing": r"\d+\s?(s|sec|second)|0:\d\d|duration|beat|timeline|frame",
        "subject_action": r"walk|run|turn|look|move|jump|reveal|transform|fight|dance|drive|fly",
        "lighting": r"light|lit\b|shadow|glow|golden hour|backlit|neon|sunset",
        "style": r"cinematic|anime|live action|realistic|stylized|film|35mm|documentary|commercial|3d",
        "audio": r"sound|music|sfx|audio|voice|dialogue|ambien|score",
        "continuity": r"consistent|same (character|face|outfit)|reference|image \d|continuity|strict",
        "format": r"\b\d+:\d+\b|aspect|vertical|1080|4k|fps",
    },
    "web": {
        "sections": r"hero|section|header|footer|nav|faq|pricing|testimonial|cta|feature",
        "typography": r"font|typograph|serif|sans|mono|heading",
        "palette": r"palette|#[0-9a-f]{6}|colou?r",
        "layout": r"grid|layout|column|responsive|breakpoint|mobile|flex|bento",
        "motion": r"animat|motion|transition|hover|scroll|parallax|reveal",
        "a11y": r"accessib|aria|contrast|keyboard|alt text|reduced[- ]motion|wcag|semantic",
        "content": r"copy|headline|audience|goal|brand|content",
        "tech": r"html|css|react|tailwind|vite|next\.js|javascript|typescript|svelte|vue",
        "states": r"state|empty|loading|error|success|disabled|focus",
    },
    "game": {
        "core_loop": r"core loop|loop|goal|objective|win|lose|score",
        "controls": r"control|keyboard|wasd|touch|gamepad|mouse|arrow",
        "mechanics": r"mechanic|physics|jump|spawn|level|wave|upgrade|power-?up|collision",
        "art": r"art|sprite|pixel|palette|style|particle|shader|visual",
        "audio": r"audio|sound|sfx|music|webaudio",
        "ui": r"ui|hud|menu|title screen|pause|game over|score",
        "tech": r"canvas|three\.js|phaser|godot|unity|html|typescript|vite|webgl|pygame",
        "difficulty": r"difficult|balanc|progress|curve|level",
    },
    "app": None, "engineering": {
        "requirements": r"requirement|load|safety factor|spec|tolerance|standard|iso|din|astm",
        "dimensions": r"\d+(\.\d+)?\s?mm|ø|diameter|thickness|radius|width|depth",
        "params": r"parameter|parametric|range|default",
        "material": r"steel|alumin|abs|pla|petg|nylon|brass|material|sheet metal|cnc|inject",
        "cad": r"cadquery|build123d|fusion|onshape|freecad|openscad|step|stl|cad",
        "manufacture": r"manufactur|print|machin|mold|mould|bend|weld|assembly|fastener|bolt|screw",
        "verify": r"fea|stress|test|verify|check|simulat|calculat|bom",
    },
    "model3d": {
        "shape": r"model|mesh|piece|part|asset",
        "style": r"low-poly|stylized|realistic|toy|flat|pbr|cartoon",
        "tech": r"glb|gltf|fbx|obj|quad|tris|uv|pivot|y-up|scale",
        "material": r"material|texture|palette|colou?r",
        "output": r"output|export|turntable|preview",
    },
    "skill": {
        "frontmatter": r"^---\s*\n(.|\n)*?name:(.|\n)*?description:",
        "when": r"when to (use|trigger)|use (this|when)|triggers?|activate",
        "steps": r"^\s*(\d+\.|- \[ \]|step \d)|workflow|procedure|instructions",
        "examples": r"example|e\.g\.|```|sample",
        "constraints": r"do not|don't|never|must|avoid|always|rule",
        "output": r"output|deliverable|return|format|report",
        "resources": r"scripts?/|references?/|templates?/|assets/|\.py\b|\.sh\b|\.md\b",
        "sections": r"^#{1,3} ",
    },
}
ASPECTS["app"] = dict(ASPECTS["web"], screens=r"screen|tab bar|onboarding|settings|detail|list|modal|sheet")
ASPECTS["animation"] = dict(ASPECTS["video"], palette=ASPECTS["image"]["color"], render=r"render|shader|c\+\+|opengl|raymarch|sdf|frame")
ASPECTS["explainer"] = dict(ASPECTS["video"], narrative=r"hook|intro|outro|narrat|script|scene \d|step|chapter|data|chart")
for d in ("agents", "code", "text", "audio"):
    ASPECTS[d] = {"role": r"you are|act as|role", "task": r"task|goal|objective|write|create|build|analy",
                  "context": r"context|background|audience|input", "format": r"format|output|return|json|markdown|table|list",
                  "constraints": r"do not|don't|never|must|avoid|limit|only", "examples": r"example|e\.g\.|for instance|```",
                  "steps": r"^\s*\d+\.|step"}

# ideal body length (words) per domain: (min good, sweet spot low, sweet spot high, max before fatigue)
IDEAL = {"image": (25, 60, 220, 600), "video": (30, 80, 400, 1200), "web": (60, 150, 900, 3000), "app": (60, 150, 900, 3000),
         "game": (40, 100, 500, 2000), "engineering": (40, 100, 600, 3000), "model3d": (20, 50, 200, 800), "skill": (80, 250, 2500, 8000),
         "animation": (40, 100, 450, 1500), "explainer": (40, 100, 500, 2000)}
IDEAL_DEFAULT = (30, 80, 500, 2000)

# source reputation (0-1): curated, tested, credited sources higher; generated combinations lower novelty, not lower quality
SOURCE_REP = {"promptcraft-library": 0.95, "explainer-video": 0.9, "cpp3dstyles": 0.9, "zerolu": 0.85, "youmind": 0.8, "seedance": 0.75,
              "superdesign": 0.85, "lucian": 0.75, "vibefather": 0.85, "openlanding": 0.75, "stylekit": 0.75, "cadquarry": 0.8, "meskills": 0.8,
              "nopscadlib": 0.75, "monoscad": 0.75, "kenney": 0.8, "khronos": 0.85, "kitcidade": 0.7, "cursorrules": 0.7, "appideas": 0.6,
              "dexzane": 0.55, "promptcraft": 0.7, "promptcraft-app": 0.65, "promptcraft-game": 0.65, "promptcraft-eng": 0.7, "promptcraft-demo": 0.85}
TEMPLATE_SOURCES = {"promptcraft", "promptcraft-app", "promptcraft-game", "promptcraft-eng", "kenney", "cadquarry"}

PLACEHOLDER = re.compile(r"\{\{[^}]+\}\}|\[(?:[A-Z][A-Z_ ]{2,})\]|<insert[^>]*>|lorem ipsum|TODO|TBD|xxx", re.I)
NUM = re.compile(r"\b\d+(?:\.\d+)?\s?(?:mm|cm|px|%|s|ms|fps|k|°|:\d+)?\b")
WORD = re.compile(r"[^\W\d_]{2,}", re.U)
GENERIC = {"beautiful", "amazing", "stunning", "awesome", "high quality", "best", "masterpiece", "ultra", "perfect", "epic", "incredible", "trending"}


def clamp(x, a=0.0, b=1.0):
    return max(a, min(b, x))


def length_score(words, dom):
    lo, s1, s2, hi = IDEAL.get(dom, IDEAL_DEFAULT)
    if words <= 0:
        return 0.0
    if words < lo:
        return 0.15 + 0.35 * words / lo
    if words < s1:
        return 0.5 + 0.5 * (words - lo) / (s1 - lo)
    if words <= s2:
        return 1.0
    if words <= hi:
        return 1.0 - 0.2 * (words - s2) / (hi - s2)
    return 0.75


def structure_score(body):
    lines = [l for l in body.splitlines() if l.strip()]
    if not lines:
        return 0.0
    heads = sum(1 for l in lines if re.match(r"\s*(#{1,4} |[A-Z][A-Za-z /&-]{2,40}:\s*$|\*\*[^*]+\*\*:?$)", l))
    bullets = sum(1 for l in lines if re.match(r"\s*([-*•]|\d+[.)])\s", l))
    labeled = sum(1 for l in lines if re.match(r"\s*[A-Z][\w /&()-]{1,30}:\s+\S", l))
    s = 0.25 + min(0.3, heads * 0.06) + min(0.3, bullets * 0.03) + min(0.25, labeled * 0.04)
    if len(lines) == 1 and len(body) > 600:
        s -= 0.1  # wall of text
    return clamp(s)


def coverage(body, dom):
    asp = ASPECTS.get(dom) or ASPECTS["agents"]
    low = body.lower()
    hit = [k for k, rx in asp.items() if re.search(rx, low if k != "frontmatter" else body, re.M | re.I)]
    return len(hit) / max(1, len(asp)), hit, [k for k in asp if k not in hit]


def specificity(body):
    words = WORD.findall(body.lower())
    if not words:
        return 0.0, 0
    n = len(words)
    uniq = len(set(words)) / n if n < 400 else len(set(words[:400])) / 400
    nums = len(NUM.findall(body))
    generic = sum(body.lower().count(g) for g in GENERIC)
    s = 0.35 + 0.35 * clamp((uniq - 0.3) / 0.4) + min(0.3, nums / max(8, n / 25) * 0.3) - min(0.25, generic * 0.04)
    return clamp(s), generic


def clarity(body, title):
    s = 1.0
    ph = len(PLACEHOLDER.findall(body))
    if ph:
        s -= min(0.35, 0.04 * ph)
    if re.search(r"\[\.\.\. truncated", body):
        s -= 0.1
    if re.search(r"THREAD CONTINUATION|t\.co/|like, save|follow (me|for more)|link in bio|subscribe", body, re.I):
        s -= 0.3  # social-media cruft copied with the prompt
    if re.search(r"(.)\1{9,}", body):
        s -= 0.15
    if not title or len(title) < 4:
        s -= 0.15
    if re.search(r"https?://\S+", body) and len(re.findall(r"https?://\S+", body)) > 15:
        s -= 0.1
    return clamp(s), ph


def provenance(r):
    src, lic, op, extra = r["source"] or "", (r["license"] or "").lower(), r["open"], r["extra"]
    rep = SOURCE_REP.get(src)
    if rep is None:  # skills: by repo stars
        stars = (extra or {}).get("stars") or 0
        rep = 0.45 + min(0.5, math.log10(stars + 1) / 9) if r["domain"] == "skill" else 0.6
    if op == 0:
        rep -= 0.25
    elif op == 2:
        rep -= 0.05
    if r["author"]:
        rep += 0.03
    return clamp(rep)


def media_score(r):
    m = r["media"] or {}
    s = 0.0
    if m.get("thumb"):
        s += 0.5
    if m.get("video") or m.get("demo") or m.get("model"):
        s += 0.5
    return s


MAP_LO, MAP_HI = 0.38, 0.96
MAP = {"skill": (0.45, 1.0), "model3d": (0.4, 1.0), "web": (0.42, 0.98)}


def tier(x):
    return "A" if x >= 8.5 else "B" if x >= 7 else "C" if x >= 5.5 else "D" if x >= 4 else "E"


W = {  # weights per domain family
    "default": dict(complete=0.18, structure=0.14, cover=0.26, specific=0.14, clarity=0.1, provenance=0.12, media=0.06),
    "skill": dict(complete=0.18, structure=0.2, cover=0.26, specific=0.08, clarity=0.08, provenance=0.18, media=0.02),
    "visual": dict(complete=0.2, structure=0.05, cover=0.33, specific=0.16, clarity=0.1, provenance=0.1, media=0.06),
    "model3d": dict(complete=0.08, structure=0.06, cover=0.18, specific=0.08, clarity=0.1, provenance=0.2, media=0.3),
}

KA = {"subject": "საგანი", "style": "სტილი", "lighting": "განათება", "camera": "კამერა", "composition": "კომპოზიცია", "color": "ფერი",
      "format": "ფორმატი", "mood": "განწყობა", "text_rules": "ტექსტის წესები", "shot": "კადრი", "camera_move": "კამერის მოძრაობა",
      "timing": "ტაიმინგი", "subject_action": "მოქმედება", "audio": "ხმა", "continuity": "თანმიმდევრობა", "sections": "სექციები",
      "typography": "შრიფტი", "palette": "პალიტრა", "layout": "განლაგება", "motion": "ანიმაცია", "a11y": "ხელმისაწვდომობა",
      "content": "კონტენტი", "tech": "ტექნოლოგია", "states": "მდგომარეობები", "screens": "ეკრანები", "core_loop": "თამაშის ციკლი",
      "controls": "მართვა", "mechanics": "მექანიკა", "art": "არტი", "ui": "UI", "difficulty": "სირთულე", "requirements": "მოთხოვნები",
      "dimensions": "ზომები", "params": "პარამეტრები", "material": "მასალა", "cad": "CAD", "manufacture": "წარმოება", "verify": "შემოწმება",
      "shape": "ფორმა", "output": "შედეგი", "frontmatter": "frontmatter", "when": "როდის", "steps": "ნაბიჯები", "examples": "მაგალითები",
      "constraints": "შეზღუდვები", "resources": "რესურსები", "role": "როლი", "task": "ამოცანა", "context": "კონტექსტი", "render": "რენდერი",
      "narrative": "ნარატივი"}


def score_row(r):
    body, dom = r["body"], r["domain"]
    words = len(body.split())
    complete = length_score(words, dom)
    struct = structure_score(body)
    cov, hit, miss = coverage(body + "\n" + (r["summary"] or ""), dom)
    spec, generic = specificity(body)
    clar, ph = clarity(body, r["title"])
    prov = provenance(r)
    med = media_score(r)
    closed_ref = not body and r["open"] == 0  # closed reference: we only hold a description and the file list
    if closed_ref:
        complete, struct, spec = 0.5, 0.5, 0.5
        files = (r["extra"] or {}).get("files") or []
        cov = min(1.0, cov + 0.1 * len(files))
    w = W["visual"] if dom in ("image", "video", "animation", "explainer") else W.get(dom, W["default"])
    raw = (w["complete"] * complete + w["structure"] * struct + w["cover"] * cov + w["specific"] * spec +
           w["clarity"] * clar + w["provenance"] * prov + w["media"] * med)
    if r["source"] in TEMPLATE_SOURCES:
        raw -= 0.04  # combinatorial originals: complete but low novelty
    lo, hi = MAP.get(dom, (MAP_LO, MAP_HI))
    score = 1 + 9 * clamp((raw - lo) / (hi - lo))
    if closed_ref:
        score = max(3.0, min(5.0, score - 1.0))  # we can't judge text we don't hold
    core = re.sub(r"^---\n.*?\n---\n", "", body, flags=re.S)
    alias = dom == "skill" and len(core.split()) < 30 and re.search(r"skill|/\w+|command", core, re.I)
    if alias:  # a pointer to another skill: useful in its repo, thin on its own
        score = max(score, 3.0)
    labels = [f"has:{h}" for h in hit] + [f"miss:{m}" for m in miss]
    if med >= 1:
        labels.append("media:full")
    elif med:
        labels.append("media:thumb")
    labels.append("open" if r["open"] == 1 else "nc" if r["open"] == 2 else "closed-ref")
    labels.append("len:" + ("short" if words < (IDEAL.get(dom, IDEAL_DEFAULT)[0]) else "long" if words > IDEAL.get(dom, IDEAL_DEFAULT)[2] else "ok"))
    if ph:
        labels.append("placeholders")
    if generic >= 3:
        labels.append("buzzwords")
    if r["source"] in TEMPLATE_SOURCES:
        labels.append("template")
    if alias:
        labels.append("alias")
    why = []
    if hit:
        why.append("+ " + ", ".join(KA.get(h, h) for h in hit[:6]))
    if miss:
        why.append("− აკლია: " + ", ".join(KA.get(m, m) for m in miss[:4]))
    if complete < 0.6:
        why.append("− მოკლეა" if words < IDEAL.get(dom, IDEAL_DEFAULT)[1] else "− ზედმეტად გრძელია")
    if r["open"] == 0:
        why.append("− დახურული წყარო (მხოლოდ რეფერენსი)")
    sub = dict(raw=round(raw, 3), complete=round(complete, 2), structure=round(struct, 2), cover=round(cov, 2), specific=round(spec, 2),
               clarity=round(clar, 2), provenance=round(prov, 2), media=round(med, 2))
    return round(score, 1), sub, labels, " · ".join(why)


# ---------- duplicates ----------
def norm_text(s):
    s = s.lower()
    s = re.sub(r"https?://\S+", " ", s)
    s = re.sub(r"[^\w]+", " ", s, flags=re.U)
    return re.sub(r"\s+", " ", s).strip()


def shingles(t, k=5):
    w = t.split()
    if len(w) <= k:
        return {" ".join(w)} if w else set()
    return {" ".join(w[i:i + k]) for i in range(0, len(w) - k + 1)}


NPERM, BANDS = 64, 16
ROWS = NPERM // BANDS
MASK = (1 << 61) - 1
import random as _r
_r.seed(7)
PERMS = [(_r.randrange(1, MASK), _r.randrange(0, MASK)) for _ in range(NPERM)]


def minhash(sh):
    hs = [int.from_bytes(hashlib.blake2b(s.encode(), digest_size=8).digest(), "little") & MASK for s in sh]
    if not hs:
        return None
    return [min(((a * h + b) % MASK) for h in hs) for a, b in PERMS]


def find_dups(items, thr=0.9):
    """items: list of (id, domain, text, rank). Returns {id: (keep_id, sim)}."""
    dup = {}
    by_hash = defaultdict(list)
    for it in items:
        t = norm_text(it[2])
        if len(t) < 40:
            continue
        by_hash[hashlib.sha1(t.encode()).hexdigest()].append(it)
    for grp in by_hash.values():
        if len(grp) > 1:
            grp.sort(key=lambda x: -x[3])
            for o in grp[1:]:
                dup[o[0]] = (grp[0][0], 1.0)
    # near duplicates within domain (minhash LSH on 5-word shingles of the first 4000 chars)
    sigs, buckets, shs = {}, defaultdict(list), {}
    for it in items:
        if it[0] in dup:
            continue
        t = norm_text(it[2][:4000])
        if len(t.split()) < 25:
            continue
        sh = shingles(t)
        sig = minhash(sh)
        if sig is None:
            continue
        sigs[it[0]], shs[it[0]] = sig, sh
        for b in range(BANDS):
            buckets[(it[1], b, tuple(sig[b * ROWS:(b + 1) * ROWS]))].append(it)
    rank = {it[0]: it[3] for it in items}
    parent = {}

    def find(x):
        while parent.get(x, x) != x:
            x = parent[x]
        return x
    seen = set()
    for grp in buckets.values():
        if len(grp) < 2 or len(grp) > 400:
            continue
        for i in range(len(grp)):
            for j in range(i + 1, len(grp)):
                a, b = grp[i][0], grp[j][0]
                if grp[i][4] and grp[j][4] and grp[i][4] != grp[j][4] and grp[i][1] in ("model3d", "engineering"):
                    continue  # different 3D/CAD assets that share a templated description are not duplicates
                key = (a, b) if a < b else (b, a)
                if key in seen:
                    continue
                seen.add(key)
                A, B = shs[a], shs[b]
                sim = len(A & B) / len(A | B)
                if sim >= thr:
                    ra, rb = find(a), find(b)
                    if ra != rb:
                        keep, drop = (ra, rb) if rank[ra] >= rank[rb] else (rb, ra)
                        parent[drop] = keep
                        dup.setdefault(b if keep == find(a) else a, (keep, round(sim, 3)))
    # resolve chains to the final keeper
    out = {}
    for k, (v, s) in dup.items():
        out[k] = (find(v) if v in parent or v in shs else v, s)
    for k in list(out):
        if out[k][0] == k:
            del out[k]
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("db")
    ap.add_argument("--apply-quality", action="store_true", help="also write score/10 into items.quality (used by the MCP ranking)")
    ap.add_argument("--thr", type=float, default=0.92)
    ap.add_argument("--nodup", action="store_true")
    ap.add_argument("--report")
    ap.add_argument("--export", help="write window.PC_SCORES js for the site")
    a = ap.parse_args()
    con = sqlite3.connect(a.db)
    con.row_factory = sqlite3.Row
    con.execute("create table if not exists scores(id text primary key, score real, tier text, sub text, labels text, why text, dup_of text, dup_sim real, scored text)")
    t0 = time.time()
    res, dupin = {}, []
    for row in con.execute("select id,domain,kind,title,summary,source,license,open,author,media,extra,body_z from items"):
        r = dict(row)
        r["body"] = unz(r.pop("body_z"))
        r["media"] = json.loads(r["media"]) if r["media"] else {}
        r["extra"] = json.loads(r["extra"]) if r["extra"] else {}
        sc, sub, labels, why = score_row(r)
        res[r["id"]] = [sc, sub, labels, why, r["domain"]]
        text = r["body"] if len(r["body"]) > 80 else (r["title"] or "") + " " + (r["summary"] or "") + " " + r["body"]
        dkey = "skill" if r["domain"] == "skill" else r["domain"]
        mk = r["media"].get("model") or r["media"].get("video") or r["media"].get("thumb") or ""
        dupin.append((r["id"], dkey, text, sc + (0.5 if r["open"] == 1 else 0) + (0.3 if r["media"] else 0), mk if isinstance(mk, str) else json.dumps(mk)))
    print(f"scored {len(res)} in {time.time()-t0:.0f}s", file=sys.stderr)
    dups = {} if a.nodup else find_dups(dupin, a.thr)
    print(f"duplicates {len(dups)} in {time.time()-t0:.0f}s", file=sys.stderr)
    now = time.strftime("%Y-%m-%d")
    con.execute("delete from scores where id in (select id from items)")  # rows of removed duplicates stay (site hides them)
    con.executemany("insert into scores values(?,?,?,?,?,?,?,?,?)",
                    [(i, v[0], tier(v[0]), json.dumps(v[1]), " ".join(v[2]), v[3], (dups.get(i) or (None, None))[0], (dups.get(i) or (None, None))[1], now)
                     for i, v in res.items()])
    if a.apply_quality:
        con.execute("update items set quality=(select score/10.0 from scores s where s.id=items.id) where id in (select id from scores)")
    con.commit()
    rep = {"total": len(res), "dups": len(dups), "by_domain": {}}
    dd = defaultdict(list)
    for i, v in res.items():
        dd[v[4]].append(v[0])
    for d, xs in sorted(dd.items()):
        xs.sort()
        rep["by_domain"][d] = dict(n=len(xs), mean=round(sum(xs) / len(xs), 2), p10=xs[len(xs) // 10], median=xs[len(xs) // 2], p90=xs[9 * len(xs) // 10],
                                   tiers=dict(Counter(tier(x) for x in xs)), dups=sum(1 for i in dups if res[i][4] == d))
    if a.report:
        json.dump(rep, open(a.report, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(json.dumps(rep, ensure_ascii=False, indent=1))
    if a.export:
        rows = {i: [v[0], " ".join(l for l in v[2] if not l.startswith("miss:")), v[3]] + ([dups[i][0]] if i in dups else []) for i, v in res.items()}
        with open(a.export, "w", encoding="utf-8") as f:
            f.write("/* PromptCraft quality scores 1-10 + labels + duplicate map. Built " + now + " */\nwindow.PC_SCORES=")
            json.dump(rows, f, ensure_ascii=False, separators=(",", ":"))
            f.write(";\n")


if __name__ == "__main__":
    main()
