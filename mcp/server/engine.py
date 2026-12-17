"""PromptCraft engine: search, blueprints, analysis, saving and feedback over promptcraft.db."""
import collections, json, math, os, re, sqlite3, statistics, time

from domains import DOMAINS, VAGUE, norm_domain
from store import add_item, unz

STOP = set("""a an the and or of to in on for with by from at as is are be this that it its into your you my our we i me make create build
write generate design need want please about like some any using use can should would will just also very more most new one two
შექმენი დამიწერე გამიკეთე მინდა უნდა და ან რომ ეს ის თუ არის იყოს""".split())
TOKEN = re.compile(r"[\w\u10a0-\u10ff][\w\u10a0-\u10ff'+#.-]*", re.U)
HEADING = re.compile(r"^\s{0,3}(#{1,4})\s+(.{2,60}?)\s*#*\s*$|^\s{0,3}\**([A-Z][A-Za-z0-9 /&()'-]{2,32}?)\**\s*:\s*(?:\S|$)", re.M)
OPEN_LABEL = {1: "open", 2: "open, non-commercial", 0: "closed: reference only, do not copy text"}


def tokens(text):
    out = []
    for t in TOKEN.findall((text or "").lower()):
        t = t.strip(".-'")
        if len(t) > 1 and t not in STOP and not t.isdigit():
            out.append(t)
    return out


def fts_query(text, prefix=True):
    toks = list(dict.fromkeys(tokens(text)))[:24]
    if not toks:
        return None
    return " OR ".join('"%s"%s' % (t.replace('"', ""), "*" if prefix and len(t) > 3 else "") for t in toks)


class Engine:
    def __init__(self, db_path):
        if not os.path.exists(db_path):
            raise FileNotFoundError(f"PromptCraft database not found: {db_path}")
        self.db_path = db_path
        self.con = sqlite3.connect(db_path, check_same_thread=False)
        self.con.row_factory = sqlite3.Row
        m = dict(self.con.execute("select k, v from meta").fetchall())
        self.lengths = json.loads(m.get("lengths", "{}"))
        self.built = m.get("built", "")

    # ------------------------------------------------------------------ helpers
    def _fb(self, ids):
        if not ids:
            return {}
        q = "select item_id, avg(rating), count(*) from feedback where item_id in (%s) group by item_id" % ",".join("?" * len(ids))
        return {r[0]: (r[1], r[2]) for r in self.con.execute(q, list(ids))}

    def _row(self, r, body_chars=0):
        d = {k: r[k] for k in ("id", "domain", "kind", "category", "title", "summary", "source", "license", "author", "url", "quality") if r[k] not in (None, "")}
        if r["category_label"]:
            d["category"] = r["category_label"]
        if r["title_ka"]:
            d["title_ka"] = r["title_ka"]
        d["rights"] = OPEN_LABEL.get(r["open"], "")
        if r["media"]:
            d["media"] = json.loads(r["media"])
        if body_chars:
            body = unz(r["body_z"])
            if r["open"] == 0:
                d["body"] = "(closed licence: text not stored; open the url and write our own version)"
            else:
                d["body"] = body if len(body) <= body_chars else body[:body_chars] + f"\n... [{len(body) - body_chars} more chars, use pc_get]"
        return d

    def detect_domain(self, text):
        low = " " + (text or "").lower() + " "
        best, score = None, 0
        for key, d in DOMAINS.items():
            s = sum(1 for w in d["detect"].split() if (" " + w) in low)
            if s > score:
                best, score = key, s
        return best

    # ------------------------------------------------------------------ search
    def search(self, query, domain=None, category=None, kind=None, open_only=False, has_media=False, limit=10, offset=0, exclude=None, _raw=False):
        domain = norm_domain(domain) if domain else None
        q = fts_query(query)
        where, args = [], []
        if domain:
            where.append("i.domain=?"); args.append(domain)
        if kind:
            where.append("i.kind=?"); args.append(kind)
        if category:
            where.append("(i.category like ? or i.category_label like ?)"); args += [f"%{category}%"] * 2
        if open_only:
            where.append("i.open>=1")
        if has_media:
            where.append("i.media is not null")
        if exclude:
            where.append("i.id!=?"); args.append(exclude)
        w = (" and " + " and ".join(where)) if where else ""
        pool = max(120, (limit + offset) * 6)
        if q:
            sql = (f"select i.*, bm25(fts, 6.0, 2.5, 2.0, 1.5, 1.0) as rank from fts join items i on i.rowid=fts.rowid "
                   f"where fts match ?{w} order by rank limit ?")
            try:
                rows = self.con.execute(sql, [q] + args + [pool]).fetchall()
            except sqlite3.OperationalError:
                rows = []
        else:
            rows = self.con.execute(f"select i.*, 0 as rank from items i where 1=1{w} order by quality desc limit ?", args + [pool]).fetchall()
        fb = self._fb([r["id"] for r in rows])
        hint = None if domain else self.detect_domain(query)
        scored = []
        for r in rows:
            rel = -r["rank"] if q else 1.0
            avg, n = fb.get(r["id"], (None, 0))
            boost = ((avg - 3) * 0.12 * min(n, 5) / 5) if avg is not None else 0
            pen = 1.0
            if not domain:
                if r["domain"] == "skill":
                    pen = 0.75  # skills are 70% of the base; don't let them flood mixed searches
                if hint and r["domain"] == hint:
                    pen *= 1.35
            scored.append((rel * (0.55 + r["quality"]) * (1 + boost) * pen, r))
        scored.sort(key=lambda x: -x[0])
        ordered = [r for _, r in scored]
        if not domain:  # mixed search: keep variety across domains
            cap, seen, first, rest = max(2, (limit + offset) // 3), collections.Counter(), [], []
            for r in ordered:
                (first if seen[r["domain"]] < cap else rest).append(r)
                seen[r["domain"]] += 1
            ordered = first + rest
        rows = ordered[offset:offset + limit]
        if _raw:
            return rows
        return [self._row(r) for r in rows]

    def get(self, item_id, max_chars=12000, lang="en"):
        r = self.con.execute("select * from items where id=?", (item_id,)).fetchone()
        if not r:
            return None
        d = self._row(r, body_chars=max_chars)
        if r["body_ka_z"]:
            d["body_ka"] = unz(r["body_ka_z"])[:max_chars]
        if r["extra"]:
            d["extra"] = json.loads(r["extra"])
        d["tags"] = r["tags"]
        fb = self._fb([item_id]).get(item_id)
        if fb:
            d["rating"] = {"avg": round(fb[0], 2), "votes": fb[1]}
        return d

    def similar(self, item_id, limit=8):
        r = self.con.execute("select * from items where id=?", (item_id,)).fetchone()
        if not r:
            return []
        text = " ".join([r["title"], r["summary"] or "", r["tags"] or "", r["category"] or "", unz(r["body_z"])[:400]])
        return self.search(text, domain=r["domain"], limit=limit, exclude=item_id)

    # ------------------------------------------------------------------ overview
    def overview(self):
        dom = self.con.execute("select domain, count(*), sum(open>=1), sum(media is not null) from items group by domain order by 2 desc").fetchall()
        out = {"built": self.built, "total": sum(r[1] for r in dom), "domains": []}
        for d, n, op, med in dom:
            cats = self.con.execute("select coalesce(nullif(category_label,''),category) c, count(*) from items where domain=? group by c order by 2 desc limit 12", (d,)).fetchall()
            info = DOMAINS.get(d, {})
            out["domains"].append(dict(domain=d, ka=info.get("ka", ""), en=info.get("en", d), items=n, open=op, with_media=med,
                                       top_categories=[f"{c} ({k})" for c, k in cats if c]))
        out["mine"] = self.con.execute("select count(*) from items where source='mine'").fetchone()[0]
        out["ratings"] = self.con.execute("select count(*) from feedback").fetchone()[0]
        return out

    def categories(self, domain):
        domain = norm_domain(domain)
        rows = self.con.execute("select coalesce(nullif(category_label,''),category) c, count(*), round(avg(quality),2) from items where domain=? group by c order by 2 desc",
                                (domain,)).fetchall()
        return [dict(category=c, items=n, avg_quality=q) for c, n, q in rows if c]

    # ------------------------------------------------------------------ blueprint
    def blueprint(self, task, domain=None, n_examples=5, open_only=False):
        dom = norm_domain(domain) or self.detect_domain(task)
        prelim = self.search(task, domain=dom, limit=40, open_only=open_only, _raw=True) if dom else []
        if not dom or not prelim:
            prelim = self.search(task, limit=40, open_only=open_only, _raw=True)
            if prelim and not dom:
                dom = collections.Counter(r["domain"] for r in prelim[:15]).most_common(1)[0][0]
                prelim = [r for r in prelim if r["domain"] == dom] or prelim
        if not dom:
            dom = "text"
        spec = DOMAINS.get(dom, DOMAINS["text"])
        ex = [r for r in prelim if r["kind"] != "tip" and r["open"] != 0] or prelim
        bodies = [unz(r["body_z"]) for r in ex[:30]]
        bodies = [b for b in bodies if len(b) > 40]
        n = len(bodies) or 1

        # 1. section coverage in real examples
        sections = []
        for s in spec["sections"]:
            cov = sum(1 for b in bodies if s["cues"] and re.search(s["cues"], b, re.I | re.M)) / n
            sections.append(dict(s, coverage=round(cov * 100)))
        # 2. headings / labels the best examples use
        heads = collections.Counter()
        for b in bodies:
            seen = set()
            for m in HEADING.finditer(b[:6000]):
                h = (m.group(2) or m.group(3) or "").strip(" *:#").lower()
                if 2 < len(h) < 40 and not h.startswith("http"):
                    seen.add(h)
            heads.update(seen)
        patterns = [f"{h} ({round(c * 100 / n)}%)" for h, c in heads.most_common(14) if c >= max(2, n * 0.12)]
        # 3. vocabulary that shows up in matching examples
        vocab = {}
        joined = [b.lower() for b in bodies]
        for group, terms in spec.get("vocab", {}).items():
            cnt = [(t, sum(1 for b in joined if re.search(r"(?<![\w-])" + re.escape(t.lower()) + r"(?![\w-])", b))) for t in terms]
            cnt = [f"{t} ({c})" for t, c in sorted(cnt, key=lambda x: -x[1]) if c]
            vocab[group] = cnt[:6] or terms[:5]
        # 4. length target from examples (words)
        wl = sorted(len(b.split()) for b in bodies)
        length = dict(min=wl[len(wl) // 4], median=int(statistics.median(wl)), max=wl[3 * len(wl) // 4]) if wl else self.lengths.get(dom, {})
        # 5. tips from the knowledge base (video tips etc.)
        tips = []
        tq = self.search(task, domain=dom, kind="tip", limit=4, _raw=True)
        for r in tq:
            tips.append(dict(id=r["id"], tip=(r["summary"] or r["title"])[:220], author=r["author"]))
        # 6. best examples
        exemplars, per_src, pool = [], collections.Counter(), ex + [x for x in prelim if x not in ex]
        picked = [r for r in pool if (per_src.update([r["source"]]) or per_src[r["source"]] <= 2)][:n_examples]  # variety: max 2 per source
        picked += [r for r in pool if r not in picked][:n_examples - len(picked)]  # single-source domains: fill up
        exemplars = [self._row(r, body_chars=700) for r in picked]
        # 7. template
        tmpl = []
        for s in sections:
            mark = "" if s["required"] else " (optional)"
            tmpl.append(f"## {s['en']} / {s['ka']}{mark}\n[{s['guide']}]")
        return dict(task=task, domain=dom, domain_name=f"{spec['en']} / {spec['ka']}", based_on=len(bodies),
                    structure=[dict(order=i + 1, section=f"{s['en']} / {s['ka']}", required=s["required"], what_to_write=s["guide"],
                                    seen_in_top_examples=f"{s['coverage']}%") for i, s in enumerate(sections)],
                    patterns_in_top_examples=patterns, suggested_vocabulary=vocab, length_words=length,
                    output_format=spec["output"], pitfalls=spec["pitfalls"], tips=tips, examples=exemplars,
                    fill_in_template="\n\n".join(tmpl),
                    next_steps="Write the prompt from the template using the user's specifics, borrow techniques (not text) from the examples, then call pc_analyze on the draft.")

    # ------------------------------------------------------------------ analyze
    def analyze(self, prompt, domain=None):
        dom = norm_domain(domain) or self.detect_domain(prompt) or "text"
        spec = DOMAINS[dom]
        text = prompt or ""
        words = len(text.split())
        found, missing_req, missing_opt = [], [], []
        for s in spec["sections"]:
            ok = bool(s["cues"]) and re.search(s["cues"], text, re.I | re.M)
            (found if ok else (missing_req if s["required"] else missing_opt)).append(s)
        req = [s for s in spec["sections"] if s["required"]]
        opt = [s for s in spec["sections"] if not s["required"]]
        score = 100 * (0.7 * (1 - len(missing_req) / max(1, len(req))) + 0.3 * (1 - len(missing_opt) / max(1, len(opt))))
        issues = []
        low = text.lower()
        vague = [v for v in VAGUE if re.search(r"(?<!\w)" + re.escape(v) + r"(?!\w)", low)]
        if vague:
            score -= min(15, 4 * len(vague))
            issues.append(f"Vague words: {', '.join(vague)}. Replace each with a concrete visual or measurable fact.")
        ph = re.findall(r"\{\{[^}]+\}\}|\[[A-Z_][A-Z0-9_ ]{2,}\]", text)
        if ph:
            score -= 10
            issues.append(f"Unfilled placeholders: {', '.join(sorted(set(ph))[:8])}.")
        ratios = set(re.findall(r"\b(1:1|4:5|3:4|2:3|16:9|9:16|21:9|4:3|3:2)\b", text))
        if len(ratios) > 1:
            score -= 8
            issues.append(f"Several aspect ratios ({', '.join(sorted(ratios))}); pick one.")
        L = self.lengths.get(dom) or {}
        if L:
            if words < L.get("p25", 0) * 0.6:
                score -= 10
                issues.append(f"Short: {words} words; strong {dom} prompts in the base are usually {L['p25']}-{L['p75']} words (median {L['median']}).")
            elif words > L.get("p75", 10 ** 6) * 2.5:
                score -= 5
                issues.append(f"Very long: {words} words (base median {L['median']}). Cut repetition or move detail into a reference.")
        if dom in ("video",) and len(re.findall(r"dolly|orbit|pan|tilt|tracking|handheld|fpv|crane|zoom|push|pull", low)) > 4 and words < 80:
            issues.append("Many camera moves in a short prompt; use one move per shot or a timeline.")
        score = max(0, min(100, round(score)))
        grade = "A" if score >= 85 else "B" if score >= 70 else "C" if score >= 50 else "D"
        refs = self.search(text[:600], domain=dom, limit=3)
        return dict(domain=dom, score=score, grade=grade, words=words,
                    present=[f"{s['en']} / {s['ka']}" for s in found],
                    missing_required=[dict(section=f"{s['en']} / {s['ka']}", add=s["guide"]) for s in missing_req],
                    missing_optional=[dict(section=f"{s['en']} / {s['ka']}", add=s["guide"]) for s in missing_opt],
                    issues=issues, pitfalls_to_check=spec["pitfalls"],
                    compare_with=[dict(id=r["id"], title=r["title"], rights=r["rights"]) for r in refs])

    # ------------------------------------------------------------------ skills finder
    def find_skills(self, task, category=None, open_only=True, limit=10):
        rows = self.search(task, domain="skill", category=category, open_only=open_only, limit=limit, _raw=True)
        out = []
        for r in rows:
            ex = json.loads(r["extra"]) if r["extra"] else {}
            out.append(dict(id=r["id"], name=r["title"], kind=r["kind"], repo=r["source"], stars=ex.get("stars"), license=r["license"],
                            rights=OPEN_LABEL.get(r["open"]), what=(r["summary"] or "")[:300], url=r["url"], files=(ex.get("files") or [])[:8]))
        return out

    # ------------------------------------------------------------------ brainstorm
    def brainstorm(self, idea):
        hits = self.search(idea, limit=60, _raw=True)
        doms = collections.Counter(r["domain"] for r in hits)
        guess = self.detect_domain(idea)
        if guess:
            doms[guess] += 10
        directions = []
        for d, _ in doms.most_common(4):
            spec = DOMAINS.get(d)
            if not spec:
                continue
            ex = [dict(id=r["id"], title=r["title"]) for r in hits if r["domain"] == d][:3]
            req = [s["en"] for s in spec["sections"] if s["required"]]
            directions.append(dict(domain=d, name=f"{spec['en']} / {spec['ka']}", deliverable=spec["output"],
                                   decide_first=req[:4], closest_in_base=ex,
                                   in_base=self.con.execute("select count(*) from items where domain=?", (d,)).fetchone()[0]))
        skills = self.find_skills(idea, limit=5)
        return dict(idea=idea, directions=directions,
                    discovery_questions=[
                        "Who is it for, and what should they be able to do or feel at the end? / ვისთვისაა და რა უნდა შეძლოს ბოლოს?",
                        "What is the final artefact: image, video, website, app, game, CAD part, skill or text? / რა არის საბოლოო შედეგი?",
                        "Which tool or model will run the prompt (Nano Banana, Seedance, Kling, Claude Code, Cursor...)? / რომელ ხელსაწყოში გაეშვება?",
                        "Format limits: size, length, aspect ratio, stack, budget? / ფორმატი და შეზღუდვები?",
                        "Show 1-2 examples from the base you like (ids) and say what to keep. / რომელი მაგალითი მოგწონს?",
                    ],
                    helpful_skills=[dict(name=s["name"], repo=s["repo"], stars=s["stars"], id=s["id"]) for s in skills])

    # ------------------------------------------------------------------ write
    def save(self, title, prompt, domain, category="", tags="", notes="", title_ka="", prompt_ka="", based_on=""):
        dom = norm_domain(domain) or self.detect_domain(prompt) or "text"
        iid = "MY-" + time.strftime("%Y%m%d-%H%M%S")
        add_item(self.con, dict(id=iid, domain=dom, kind="prompt", category=category or "mine", title=title, title_ka=title_ka, summary=notes, body=prompt,
                                body_ka=prompt_ka, source="mine", source_name="My prompts", license="Own (PromptCraft)", open=1, author="PromptCraft",
                                tags=tags, extra={"based_on": based_on} if based_on else None, quality=0.85), replace=True)
        self.con.commit()
        return dict(saved=iid, domain=dom)

    def feedback(self, item_id, rating, note=""):
        if not self.con.execute("select 1 from items where id=?", (item_id,)).fetchone():
            return dict(error=f"unknown id {item_id}")
        rating = max(1, min(5, int(rating)))
        self.con.execute("insert into feedback(item_id, rating, note, ts) values(?,?,?,?)", (item_id, rating, note, time.strftime("%Y-%m-%d %H:%M")))
        self.con.commit()
        avg, n = self._fb([item_id])[item_id]
        return dict(item=item_id, avg=round(avg, 2), votes=n, effect="ranking boost" if avg > 3 else "ranking penalty" if avg < 3 else "neutral")

    def domain_guide(self, domain=None):
        if not domain:
            return [dict(domain=k, en=v["en"], ka=v["ka"], sections=len(v["sections"])) for k, v in DOMAINS.items()]
        d = norm_domain(domain)
        if not d:
            return dict(error=f"unknown domain {domain}; use one of {', '.join(DOMAINS)}")
        s = DOMAINS[d]
        return dict(domain=d, en=s["en"], ka=s["ka"], output_format=s["output"], pitfalls=s["pitfalls"], length_in_base=self.lengths.get(d),
                    sections=[dict(order=i + 1, en=x["en"], ka=x["ka"], required=x["required"], guide=x["guide"]) for i, x in enumerate(s["sections"])],
                    vocabulary=s.get("vocab", {}))
