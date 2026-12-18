#!/usr/bin/env python3
"""Make a PUBLIC copy of the PromptCraft db for a hosted (internet) MCP server.

Keeps only items with an open licence (open=1). Drops closed reference items (open=0),
non-commercial items (open=2, unless --keep-nc), your own saved prompts (source 'mine',
unless --keep-mine), every item whose source matches --deny (default: jermic), and all
ratings. The full-text index is rebuilt for the kept items. The source db is only read.

Usage: python make_public_db.py promptcraft.db public.db [--keep-nc] [--keep-mine] [--deny jermic,other]
"""
import argparse, os, sqlite3, sys, time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "server"))
from store import SCHEMA, FTS_BODY_CHARS, unz  # noqa: E402

COLS = "id,domain,kind,category,category_label,title,title_ka,summary,source,source_name,license,open,author,url,tags,lang,quality,media,extra,body_z,body_ka_z,blen,added"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("src"); ap.add_argument("dst")
    ap.add_argument("--keep-nc", action="store_true", help="also keep non-commercial (open=2) items")
    ap.add_argument("--keep-mine", action="store_true", help="also keep your own saved prompts (source 'mine')")
    ap.add_argument("--deny", default="jermic", help="comma list of source substrings to drop (case-insensitive)")
    a = ap.parse_args()
    if os.path.abspath(a.src) == os.path.abspath(a.dst):
        sys.exit("dst must be a different file")
    if os.path.exists(a.dst):
        os.remove(a.dst)
    src = sqlite3.connect(f"file:{os.path.abspath(a.src)}?mode=ro", uri=True)
    dst = sqlite3.connect(a.dst)
    dst.executescript(SCHEMA)
    opens = (1, 2) if a.keep_nc else (1,)
    deny = [d.strip().lower() for d in a.deny.split(",") if d.strip()]
    q = f"select {COLS} from items where open in ({','.join('?' * len(opens))})"
    kept = dropped = 0
    for row in src.execute(q, opens):
        r = dict(zip(COLS.split(","), row))
        s = f"{r['source']} {r['source_name']} {r['id']}".lower()
        if (not a.keep_mine and r["source"] == "mine") or any(d in s for d in deny):
            dropped += 1
            continue
        cur = dst.execute(f"insert into items({COLS}) values({','.join('?' * len(row))})", row)
        cat = " ".join(x for x in (r["category"] or "", r["category_label"] or "") if x)
        dst.execute("insert into fts(rowid,title,summary,tags,category,body) values(?,?,?,?,?,?)",
                    (cur.lastrowid, (r["title"] or "") + " " + (r["title_ka"] or ""), r["summary"] or "", r["tags"] or "", cat,
                     unz(r["body_z"])[:FTS_BODY_CHARS]))
        kept += 1
    for k, v in src.execute("select k, v from meta"):
        dst.execute("insert or replace into meta(k,v) values(?,?)", (k, v))
    dst.execute("insert or replace into meta(k,v) values('public', ?)", (time.strftime("%Y-%m-%d") + f" open-only copy of {os.path.basename(a.src)}",))
    # quality scores table (if the scorer ran) for kept items only
    has_scores = src.execute("select 1 from sqlite_master where name='scores'").fetchone()
    if has_scores:
        sql = src.execute("select sql from sqlite_master where name='scores'").fetchone()[0]
        dst.execute(sql)
        ids = {r[0] for r in dst.execute("select id from items")}
        cols = [c[1] for c in src.execute("pragma table_info(scores)")]
        idc = cols.index("id") if "id" in cols else 0
        dst.executemany(f"insert into scores values({','.join('?' * len(cols))})",
                        (r for r in src.execute("select * from scores") if r[idc] in ids))
    dst.commit()
    dst.execute("vacuum")
    dst.close()
    excl = src.execute("select count(*) from items").fetchone()[0] - kept
    print(f"public db {a.dst}: kept {kept} open items, left out {excl} (closed/NC/mine/denied {dropped} by rule), "
          f"{os.path.getsize(a.dst) / 1e6:.0f} MB")


if __name__ == "__main__":
    main()
