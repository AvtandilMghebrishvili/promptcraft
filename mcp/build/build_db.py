#!/usr/bin/env python3
"""Build or extend the PromptCraft SQLite database (stdlib only).

  python build_db.py build --site <local-all or promptcraft dir> --skills <skills dir> --seedance <awesome-seedance-prompts clone>
                           --nbdb <NanoBanana-Prompt-DB dir> --out promptcraft.db [--mine old.db]
  python build_db.py ingest promptcraft.db FILE --domain image --source mydb --license "CC BY 4.0" [--replace-source]
        FILE may be .json, .jsonl or a .js file of the form `window.X = {...};`
"""
import argparse, json, os, re, sqlite3, statistics, sys, time, zlib

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, "..", "server")]
from store import SCHEMA, add_item  # noqa: E402


def build(a):
    from sources import all_items
    tmp = a.out + ".tmp"
    if os.path.exists(tmp):
        os.remove(tmp)
    con = sqlite3.connect(tmp)
    con.executescript(SCHEMA)
    n = 0
    for o in all_items(a.site, a.skills, a.seedance, a.nbdb, a.skill_body_cap):
        if con.execute("select 1 from items where id=?", (o["id"],)).fetchone():
            continue  # same item in two tabs (e.g. CadQuarry parts in Engineering and 3D)
        add_item(con, o)
        n += 1
        if n % 5000 == 0:
            con.commit()
            print(n, file=sys.stderr)
    con.commit()
    if a.mine and os.path.exists(a.mine):  # keep the user's own prompts and ratings across rebuilds
        con.execute("attach ? as old", (a.mine,))
        cols = [r[1] for r in con.execute("pragma table_info(items)")][1:]
        for row in con.execute("select %s from old.items where source='mine'" % ",".join(cols)).fetchall():
            o = dict(zip(cols, row))
            from store import unz
            o["body"], o["body_ka"] = unz(o.pop("body_z")), unz(o.pop("body_ka_z"))
            o["media"] = json.loads(o["media"]) if o["media"] else None
            o["extra"] = json.loads(o["extra"]) if o["extra"] else None
            add_item(con, o, replace=True)
        con.execute("insert into feedback(item_id,rating,note,ts) select item_id,rating,note,ts from old.feedback")
        con.commit()
        con.execute("detach old")
    finish(con)
    if os.path.exists(a.out):
        os.replace(a.out, a.out + ".bak")
    os.replace(tmp, a.out)
    print("built", n, "items ->", a.out)


def finish(con):
    # per-domain length medians, used by the analyzer
    meds = {}
    for (d,) in con.execute("select distinct domain from items"):
        ls = [r[0] for r in con.execute("select blen from items where domain=? and blen>40 and kind!='tip'", (d,))]
        if ls:
            ws = sorted(ls)
            meds[d] = dict(p25=ws[len(ws) // 4], median=int(statistics.median(ws)), p75=ws[3 * len(ws) // 4])
    con.execute("insert or replace into meta values('lengths', ?)", (json.dumps(meds),))
    con.execute("insert or replace into meta values('built', ?)", (time.strftime("%Y-%m-%d %H:%M"),))
    con.commit()
    con.execute("insert into fts(fts) values('optimize')")
    con.commit()
    con.execute("vacuum")
    con.close()


FIELDS = dict(
    id=["id", "uid", "key"], title=["title", "t", "name", "n"], body=["prompt", "p", "prompt_original", "content", "text", "body", "prompt_en"],
    summary=["summary", "d", "description", "note", "desc", "task"], category=["category", "cat", "c", "group"], author=["author", "au", "credit", "by", "repository"],
    url=["url", "source_url", "link", "sourceLink", "src_url"], license=["license", "lic"], tags=["tags", "labels", "keywords"],
    thumb=["thumb", "th", "image", "img", "images", "thumbnail", "cover"], video=["video", "videoUrl", "vid", "mp4"])


def pick(r, keys):
    for k in keys:
        v = r.get(k)
        if v not in (None, "", []):
            if isinstance(v, dict):
                v = v.get("en") or v.get("name") or next(iter(v.values()), "")
            if isinstance(v, list) and k not in ("tags", "labels", "keywords"):
                v = v[0] if v else ""
            return v
    return ""


def load_any(path):
    raw = open(path, encoding="utf-8-sig").read()
    if path.endswith(".jsonl"):
        return [json.loads(l) for l in raw.splitlines() if l.strip()]
    if path.endswith(".js"):
        m = re.search(r"=\s*([\[{])", raw)
        start = m.start(1)
        end = max(raw.rfind("}"), raw.rfind("]")) + 1
        raw = raw[start:end]
    data = json.loads(raw)
    if isinstance(data, dict):  # find the biggest list of dicts
        lists = [v for v in data.values() if isinstance(v, list) and v and isinstance(v[0], dict)]
        data = max(lists, key=len) if lists else list(data.values())
    return data


def ingest(db, path, domain, source, license_, prefix, quality, replace_source=False):
    rows = load_any(path)
    con = sqlite3.connect(db)
    if replace_source:  # drop what an earlier ingest of this source put in
        from store import FTS_BODY_CHARS, unz
        old = con.execute("select rowid, title, title_ka, summary, tags, category, category_label, body_z from items where source=?", (source,)).fetchall()
        for rid_, t, tk, sm, tg, c, cl, bz in old:
            con.execute("insert into fts(fts, rowid, title, summary, tags, category, body) values('delete',?,?,?,?,?,?)",
                        (rid_, (t or "") + " " + (tk or ""), sm or "", tg or "", " ".join(x for x in (c or "", cl or "") if x), unz(bz)[:FTS_BODY_CHARS]))
            con.execute("delete from items where rowid=?", (rid_,))
        print("removed", len(old), "old rows of", source)
    n = 0
    for i, r in enumerate(rows):
        if not isinstance(r, dict):
            continue
        rid = str(pick(r, FIELDS["id"]) or i)
        bodies = [(f"{prefix}{rid}", "", pick(r, FIELDS["body"]))]
        nested = r.get("prompts")
        if isinstance(nested, list) and nested and isinstance(nested[0], dict):  # e.g. db_v4.js: prompts: [{name, text}]
            bodies = [(f"{prefix}{rid}" + (f"-{k + 1}" if len(nested) > 1 else ""), str(x.get("name") or ""), x.get("text") or x.get("prompt") or "")
                      for k, x in enumerate(nested)]
        for iid, sub, body in bodies:
            if body:
                n += _ingest_one(con, r, iid, sub, str(body), domain, source, license_, quality)
    con.commit()
    finish(con)
    print("ingested", n, "rows from", path)


def _ingest_one(con, r, iid, sub, body, domain, source, license_, quality):
        tags = pick(r, FIELDS["tags"])
        title = str(pick(r, FIELDS["title"]) or body[:80])
        if sub and sub.lower() not in title.lower():
            title = f"{title} · {sub}"
        add_item(con, dict(
            id=iid, domain=domain, kind="prompt", category=str(pick(r, FIELDS["category"])), title=title,
            summary=str(pick(r, FIELDS["summary"])), body=str(body), source=source, license=str(r.get("license") or r.get("lic") or r.get("rights") or license_),
            author=str(pick(r, FIELDS["author"])), url=str(pick(r, FIELDS["url"])), tags=tags if isinstance(tags, list) else str(tags),
            media={"thumb": str(pick(r, FIELDS["thumb"])), "video": str(pick(r, FIELDS["video"]))}, quality=quality), replace=True)
        return 1


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    sub = ap.add_subparsers(dest="cmd", required=True)
    b = sub.add_parser("build"); b.add_argument("--site", required=True); b.add_argument("--skills"); b.add_argument("--seedance"); b.add_argument("--nbdb", nargs="*", default=[])
    b.add_argument("--out", required=True); b.add_argument("--mine", help="previous db: copy its own prompts and ratings"); b.add_argument("--skill-body-cap", type=int, default=20000)
    g = sub.add_parser("ingest"); g.add_argument("db"); g.add_argument("file")
    g.add_argument("--domain", required=True); g.add_argument("--source", required=True)
    g.add_argument("--license", default=""); g.add_argument("--prefix", default=""); g.add_argument("--quality", type=float, default=0.55)
    g.add_argument("--replace-source", action="store_true", help="first remove items an earlier ingest of --source added")
    a = ap.parse_args()
    if a.cmd == "build":
        build(a)
    else:
        ingest(a.db, a.file, a.domain, a.source, a.license, a.prefix or (a.source.upper()[:6] + "-"), a.quality, a.replace_source)
